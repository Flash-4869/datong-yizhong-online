"""Measure the glazed bridge below the crest, on a frontal photograph.

Detector anchors on the red crest, fits the bright rectangular band beneath it
and independently tests competing mullion spacings. It never parses notes,
uses GPS, or infers physical depth from the photograph.
"""
from io import BytesIO
import json
from pathlib import Path
import subprocess
import cv2 as cv
import numpy as np
from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
cv.setNumThreads(1)


class Uncertain(ValueError):
    """Insufficient evidence for a geometry edit."""


def decode(data, max_side=2400):
    if len(data) > 32 * 1024 * 1024:
        raise Uncertain("原图超过 32 MiB")
    with Image.open(BytesIO(data)) as image:
        if image.format not in ('JPEG','PNG','WEBP') or image.width*image.height > 40_000_000:
            raise Uncertain("需要普通 JPG、PNG 或 WebP 静态照片")
        image = ImageOps.exif_transpose(image)
        image.thumbnail((max_side,max_side))
        return np.asarray(image.convert("RGB"))


def score_view(gray):
    small = cv.resize(gray,(128,80),interpolation=cv.INTER_AREA)
    out = subprocess.run(['node',str(HERE/'panel.mjs'),'classify'],input=small.tobytes(),
                         capture_output=True,timeout=20,check=True)
    return json.loads(out.stdout)


def band(gray, cx, cy, d):
    # Reject truncated facades. Distances are relative to the crest in pixels.
    h,w = gray.shape
    if min(cx,w-cx) < 4.85*d or cy+2.85*d > h:
        raise Uncertain("请保留校徽和完整横窗")
    gy = np.gradient(cv.GaussianBlur(gray,(1,0),0,sigmaY=max(.95,d*.042)),axis=0)
    def edge(line, base, lo, hi, sign):
        i,j = int(base+lo*d),int(base+hi*d)
        y = int(i + np.argmax(sign*line[i:j]))
        if sign*line[y] < 4:
            raise Uncertain("玻璃带外缘不清晰")
        return y
    vertical = np.mean(gy[:,int(cx-2.7*d):int(cx+2.7*d)],axis=1)
    top = edge(vertical,cy,.42,1.22,1)
    bottom = edge(vertical,cy,1.35,2.55,-1)
    if bottom-top<24 or not .65<(bottom-top)/d<1.48:
        raise Uncertain("横窗像素不足，请靠近拍摄")
    line = np.median(gray[top+2:bottom-2,:],axis=0)
    # A trim edge can be stronger than the right jamb. Search for both ends
    # using a paired width constraint and a small penalty for asymmetry.
    def sides(sign):
        x = np.arange(max(3,int(cx-4.7*d)),min(w-3,int(cx+4.7*d)))
        x = x[((x-cx)*sign>2.85*d)&((x-cx)*sign<4.7*d)]
        step = max(1,int(d*.05))
        return x,sign*(line[x-step]-line[x+step])
    left,lv = sides(-1)
    right,rv = sides(1)
    merit = lv[:,None]+rv[None,:]-2.6*np.abs(left[:,None]+right[None,:]-2*cx)
    i,j = np.unravel_index(np.argmax(merit),merit.shape)
    l,r = int(left[i]),int(right[j])
    if min(lv[i],rv[j]) < 12 or not 5.4 < (r-l)/(bottom-top)<9.9:
        raise Uncertain("请正对主楼拍摄，避开遮挡")
    # Fit subranges separately to screen out sloping or occluded facades.
    ends=[]
    for a,b in ((l,l+(r-l)//3),(r-(r-l)//3,r)):
        gy1=gy[:,a:b].mean(1)
        ends.append([edge(gy1,top,-.17,.20,1),edge(gy1,bottom,-.18,.19,-1)])
    if max(abs(np.subtract(*ends))) > (bottom-top)*.14:
        raise Uncertain("左右两端高度差过大，请使用正面照片")
    return l,top,r,bottom


def columns(g):
    # Fit a lattice to dark vertical lines relative to both adjacent panes.
    h,w = g.shape
    line = np.median(g[int(.12*h):int(.78*h)],axis=0)
    proposals=[]
    for n in range(10,27):
        pitch=w/n
        if pitch<10: continue
        centers=np.arange(1,n)*pitch
        response=[]
        for x in centers:
            lo,hi=int(x-.21*pitch),int(x+.21*pitch)+1
            sides=np.interp([x-.43*pitch,x+.43*pitch],np.arange(w),line)
            response.append(min(sides)-float(np.min(line[lo:hi])))
        marks=np.asarray(response)
        value=float(np.mean(np.clip(marks,-12,39))) - 28*float(np.mean(marks<10))
        proposals.append((value,n,float(np.mean(marks>=10))))
    proposals.sort(reverse=True)
    if (len(proposals)<2 or proposals[0][0]<13 or proposals[0][2]<.78
            or proposals[0][0]-proposals[1][0]<3):
        raise Uncertain("无法可靠区分重复竖框，请补拍清晰的正面照片")
    return proposals[0][1],round(proposals[0][2],3)


def measure_grid(rgb):
    g=cv.cvtColor(rgb,cv.COLOR_RGB2GRAY).astype(np.float32)
    h,w=g.shape
    n,support=columns(g)
    # An internal rail must be dark against the bands on both sides.
    row=np.median(g,axis=1)
    k=max(2,round(h*.085))
    peaks=[]
    for y in range(k+1,h-k-1):
        contrast=min(row[y-k],row[y+k])-row[y]
        if .105<y/h<.895 and contrast>=18 and np.mean(np.minimum(g[y-k],g[y+k])-g[y]>10)>.56 and row[y]==min(row[y-1:y+2]):
            peaks.append((contrast,y))
    strong=[]
    for _,y in sorted(peaks,reverse=True):
        if all(abs(y-a)>h*.095 for a in strong):strong.append(y)
    cuts=sorted(round(y/h,3) for y in strong)
    if not 1<=len(cuts)<=4 or cuts[0]>.38 or cuts[-1]<.62:
        raise Uncertain("横框遮挡或反光明显，请调整拍摄角度")
    start,end=round(h*cuts[-1]),h
    if end-start<5: raise Uncertain("下沿窗格像素不足")
    lower=[]
    for i in range(n):
        sample=g[start+2:end-1,round((i+.19)*w/n):round((i+.81)*w/n)]
        lower.append(int(np.median(sample)))
    normal=float(np.median(lower))
    dark=[i+1 for i,v in enumerate(lower) if v<normal*.69 and normal-v>24]
    if normal<48 or len(dark)>n//2:
        raise Uncertain("玻璃带下沿太暗或遮挡过多")
    return dict(columns=n,cuts=cuts,dark=dark,support=support,levels=lower)


def measure(data):
    rgb=decode(data)
    g=cv.cvtColor(rgb,cv.COLOR_RGB2GRAY)
    rank=score_view(g)
    if rank[0]['id'] not in ('plaza','front') or rank[0]['score']<.32 or rank[0]['score']-rank[1]['score']<.09:
        raise Uncertain("无法确认主教学楼正面，请保留屋顶、校徽和门厅")
    hsv=cv.cvtColor(rgb,cv.COLOR_RGB2HSV)
    mask=(((hsv[:,:,0]<10)|(hsv[:,:,0]>165)) & (hsv[:,:,1]>85) & (hsv[:,:,2]>42)).astype(np.uint8)
    stats=cv.connectedComponentsWithStats(cv.morphologyEx(mask,cv.MORPH_CLOSE,np.ones((5,5),np.uint8)))[2][1:]
    W,H=g.shape[1],g.shape[0]
    error="未找到足够清晰的校徽，请从主楼正前方补拍"
    found=[]
    for x,y,w,h,area in sorted(stats.tolist(),key=lambda item:-item[4])[:10]:
        cx,cy=x+w/2,y+h/2
        if not (.28*W<cx<.72*W and .05*H<cy<.58*H and .72<w/h<1.35 and
                .33<area/(w*h)<.95 and max(22,W*.014)<w<W*.114):
            continue
        try:
            l,t,r,b=band(g.astype(np.float32),cx,cy,(w+h)*.5)
            grid=measure_grid(rgb[t:b,l:r])
            grid.update(view=rank[0]['id'],box=[l,t,r,b],size=[W,H],
                        crest=[round(cx),round(cy)],score=round(rank[0]['score'],3))
            found.append(grid)
        except Uncertain as exc:
            error=str(exc)
    if len(found)!=1:raise Uncertain(error if not found else "找到多处类似结构，需人工确认")
    return found[0]
