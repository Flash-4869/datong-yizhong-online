"""Offline measurement of the framed blue plaque at the Xiangyang St gate.

All coordinates are local ratios. No camera EXIF, photo textures, OCR,
absolute scale or depth estimates are used in the proposed replacement.
"""
import cv2 as cv
import numpy as np
from measure_window import Uncertain, decode, score_view


def runs(mask):
    return np.flatnonzero(np.diff(np.r_[0, mask, 0])).reshape(-1, 2)


def frame_widths(hsv, w, h, pad):
    # Require a continuous warm frame on all four sides. Sample away from
    # the corners so people, branches and adjacent steelwork cannot set it.
    mask = cv.inRange(hsv, (3, 60, 31), (39, 255, 255)) > 0
    vertical = mask[pad+h//5:pad+4*h//5].mean(0)
    horizontal = mask[:, pad+w//5:pad+4*w//5].mean(1)
    edges = (vertical[pad-1::-1], vertical[pad+w:],
             horizontal[pad-1::-1], horizontal[pad+h:])
    widths = []
    for edge in edges:
        spans = [(a, b) for a, b in runs(edge > .52) if a < .015*w and b-a >= .014*w]
        if not spans:
            raise Uncertain('校牌四边未完整识别')
        widths.append(int(max(spans, key=lambda t: t[1]-t[0])[1]))
    if min(widths)/max(widths) < .61 or max(widths) > .09*w:
        raise Uncertain('边框宽度不一致，请检查透视或遮挡')
    return widths


def trace(hsv, saturation):
    h, w = hsv.shape[:2]
    fg = cv.inRange(hsv, (3, saturation, 36), (38, 255, 255))
    margin = max(2, round(.03*h))
    fg[:margin] = fg[-margin:] = fg[:, :margin] = fg[:, -margin:] = 0
    # Do not close this mask. A gap of just two pixels can distinguish
    # the horizontal stroke of 同 from the top of its enclosure.
    contours, tree = cv.findContours(fg, cv.RETR_CCOMP, cv.CHAIN_APPROX_SIMPLE)
    if tree is None:
        raise Uncertain('没有辨认出校名')
    groups = []
    # Join disconnected strokes of one character. Preserve counterforms
    # (the enclosed areas of 同 and 中) with opposite winding in Blender.
    boxes = sorted((cv.boundingRect(c), i) for i, c in enumerate(contours)
                   if tree[0, i, 3] == -1 and cv.contourArea(c) >= .0015*w*h)
    for (x, y, dx, dy), i in boxes:
        if not groups or x-groups[-1][2] > w*.026:
            groups.append([x, y, x+dx, y+dy, [i]])
        else:
            g = groups[-1]
            g[1:4] = min(g[1], y), max(g[2], x+dx), max(g[3], y+dy)
            g[4].append(i)
    if len(groups) != 4:
        raise Uncertain('需要完整、分离的四个金色字')
    glyphs = []
    for n, (l, t, r, b, ids) in enumerate(groups):
        if not (.085 < (r-l)/w < .26 and .04 < l/w and r/w < .96
                and abs((l+r)/(2*w)-(.17+.22*n)) < .069
                and abs((t+b)/(2*h)-.5) < .16
                and (.055 < (b-t)/h < .37 if n == 2 else .42 < (b-t)/h < .94)):
            raise Uncertain('字形比例或位置不符合南门校牌')
        paths = []
        for i, c in enumerate(contours):
            if i not in ids and tree[0, i, 3] not in ids:
                continue
            if cv.contourArea(c) < .00065*w*h:
                continue
            xy = cv.approxPolyDP(c, max(.78, h*.007), True).reshape(-1, 2)
            if len(xy) < 3:
                raise Uncertain('字形轮廓不完整')
            paths.append(np.round((xy+.5)/[w, h], 5).tolist())
        glyphs.append({'box': [l, t, r, b], 'paths': paths})
    if len(glyphs[3]['paths']) != 3 or len(glyphs[1]['paths']) != 4:
        raise Uncertain('同或中的内部笔画不清晰')
    return glyphs


def plaque(rgb, rect):
    (cx, cy), (a, b), angle = rect
    if a < b:
        a, b, angle = b, a, angle-90
    w, h = round(a)+1, round(b)+1
    if abs(angle) > 8 or w < 215 or h < 54 or not 2.9 < w/h < 5.1:
        raise Uncertain('请靠近并正对校牌，保留完整边框')
    pad = round(w*.11)
    transform = cv.getRotationMatrix2D((cx, cy), angle, 1)
    transform[:, 2] += (pad+(w-1)/2-cx, pad+(h-1)/2-cy)
    region = cv.warpAffine(rgb, transform, (w+2*pad, h+2*pad))
    hsv = cv.cvtColor(region, cv.COLOR_RGB2HSV)
    sides = frame_widths(hsv, w, h, pad)
    field = hsv[pad:pad+h, pad:pad+w]
    glyphs = trace(field, 108)
    second = trace(field, 73)
    error = max(abs(x-y) for a, b in zip(glyphs, second)
                for x, y in zip(a['box'], b['box']))
    if error > .035*h or any(len(a['paths']) != len(b['paths']) for a,b in zip(glyphs,second)):
        raise Uncertain('不同色彩阈值下的字形不一致')
    border = float(np.median(sides))
    return dict(center=[round(cx, 1),round(cy, 1)], field=[w,h], frame=sides,
                span=[round(w/(w+2*border),5), round(h/(h+2*border),5)],
                roll=round(angle,3), repeatDelta=error, glyphs=glyphs)


def measure(data):
    rgb = decode(data, max_side=3200)
    view = score_view(cv.cvtColor(rgb, cv.COLOR_RGB2GRAY))[0]
    # Never let the whole-frame retrieval score alone trigger a geometry edit.
    blue = cv.inRange(cv.cvtColor(rgb, cv.COLOR_RGB2HSV), (93, 105, 25), (137,255,249))
    blue = cv.morphologyEx(blue, cv.MORPH_CLOSE, np.ones((3,3),np.uint8))
    options = []
    for c in cv.findContours(blue, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)[0]:
        rect = cv.minAreaRect(c)
        if min(rect[1]) < 53 or cv.contourArea(c) < .83*np.prod(rect[1]):
            continue
        try:
            options.append(plaque(rgb, rect))
        except Uncertain:
            continue
    if len(options) != 1:
        raise Uncertain('未找到唯一且清晰的南门蓝底金字校牌，请正面拍摄完整校牌和边框')
    return dict(view=view['id'], size=list(rgb.shape[1::-1]), **options[0])
