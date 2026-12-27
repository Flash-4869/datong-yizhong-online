import * as T from './three.js';

// Coarse near-field occlusion for indirect light. The scene is assembled from
// component batches, so no lightmap UVs or separate download are required.
// One volume per distinct interior. All 40 teaching bays share a single field.
export function roomField(...groups){
  let cached;
  return function uniforms(){
    if(cached)return cached;
    const extents=new T.Box3(),boxes=[],lamps=[],fittings=[],panes=[],part=new T.Box3(),matrix=new T.Matrix4();
    const lo=new T.Vector3(),hi=new T.Vector3();
    for(const group of groups)for(const mesh of group.children){
      if(!mesh.isInstancedMesh||mesh.userData.staging)continue;
      if(mesh.material.transparent){
        if(mesh.geometry.type==='BoxGeometry'){
          if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
          for(let i=0;i<mesh.count;i++){
            mesh.getMatrixAt(i,matrix);
            part.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
            part.getSize(hi);
            if(hi.y>1.32&&Math.max(hi.x,hi.z)>.74)
              panes.push([matrix.elements[12],matrix.elements[14],hi.x,hi.z]);
          }
        }
        continue;
      }
      if(mesh.material.isMeshBasicMaterial){
        // Small task lights supply a second, independent mask at desk height.
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          const [x,y,z]=matrix.elements.slice(12,15);
          if(y>.92&&y<1.53)lamps.push([x,y,z]);
          else if(y>2.05){
            if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
            part.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
            part.getSize(hi);
            fittings.push([x,z,hi.x,hi.z,y]);
          }
        }
        continue;
      }
      const geo=mesh.geometry;
      if(geo.type==='PlaneGeometry')continue;
      if(!geo.boundingBox)geo.computeBoundingBox();
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        part.copy(geo.boundingBox).applyMatrix4(matrix);
        part.getSize(hi);
        // Movable desk accessories change place between classrooms. Bake
        // the common furniture profile only, to avoid stains at a former seat.
        if(mesh.userData.slots?.[i]>=0&&part.max.y>.763)continue;
        // Ignore pencils, hinges, stems and thin wire. Diagonal cylinder
        // bounds overestimate their opacity and would leave a dark box.
        if(hi.x*hi.y+hi.y*hi.z+hi.z*hi.x<.079)continue;
        if(geo.type==='CylinderGeometry'){
          const e=matrix.elements,r=Math.hypot(e[0],e[1],e[2]);
          if(r<.048||Math.min(hi.x,hi.y,hi.z)>r*4)continue;
        }
        extents.union(part);
        boxes.push(...part.min.toArray(),...part.max.toArray());
      }
    }
    if(extents.isEmpty())extents.setFromCenterAndSize(new T.Vector3(),new T.Vector3(1,1,1));
    extents.getSize(hi);
    const step=Math.max(.061,hi.x/236,hi.y/236,hi.z/236,Math.cbrt(hi.x*hi.y*hi.z/1390000));
    extents.expandByScalar(step*3.5);lo.copy(extents.min);
    const dims=extents.getSize(new T.Vector3()).divideScalar(step).ceil();
    const shadow=occlusion(boxes,lo,dims,step);
    const data=lamps.length?deskLights(shadow,lamps,lo,dims,step):shadow;
    const field=new T.Data3DTexture(data,dims.x,dims.y,dims.z);
    field.format=lamps.length?T.RGFormat:T.RedFormat;
    field.minFilter=field.magFilter=T.LinearFilter;
    field.unpackAlignment=1;field.needsUpdate=true;
    const rot=groups[0].rotation.y;
    cached={fixtureField:{value:lightMap(lo,dims,step,panes,fittings)},shadeGrid:{value:field},shadeMin:{value:lo},
      shadeScale:{value:new T.Vector3(1,1,1).divide(dims.multiplyScalar(step))},
      shadePose:{value:new T.Vector3(Math.cos(rot),Math.sin(rot),step)}};
    return cached;
  };
}

// Bake a small plan of the actual luminaires and windows. Each cell holds
// ceiling spill, diffuse skylight, lamp shape and height for glossy surfaces.
// Separating this from the 3D visibility volume keeps weather changes cheap.
function lightMap(lo,dims,step,panes,fittings){
  const w=Math.min(320,dims.x*2),h=Math.min(320,dims.z*2);
  const dx=dims.x*step/w,dz=dims.z*step/h;
  const pixels=new Uint8Array(w*h*4);
  function footprint([x,z,sx,sz,y],lamp){
    const u=(x-lo.x)/dx-.5,v=(z-lo.z)/dz-.5;
    const radius=lamp?Math.max(1.45,Math.min(y*.83,4.5)):4.85;
    const mx=(radius+sx/2)/dx,mz=(radius+sz/2)/dz;
    for(let j=Math.max(0,Math.floor(v-mz));j<Math.min(h,v+mz+1);j++){
      const b=Math.max(0,Math.abs((j-v)*dz)-sz/2);
      for(let i=Math.max(0,Math.floor(u-mx));i<Math.min(w,u+mx+1);i++){
        const a=Math.max(0,Math.abs((i-u)*dx)-sx/2),d=a*a+b*b;
        const q=Math.max(0,1-d/(radius*radius));
        const p=(i+j*w)*4;
        const c=lamp?p:p+1;
        pixels[c]=Math.max(pixels[c],Math.round(255*q*q*q));
        if(lamp){
          const f=Math.round(255*Math.exp(-d/.038));
          if(f>pixels[p+2]){
            pixels[p+2]=f;
            pixels[p+3]=Math.min(255,Math.round(y*16));
          }
        }
      }
    }
  }
  for(const item of panes)footprint(item,false);
  for(const item of fittings)footprint(item,true);
  const t=new T.DataTexture(pixels,w,h,T.RGBAFormat);
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.generateMipmaps=true;t.needsUpdate=true;
  return t;
}

function occlusion(boxes,lo,{x:w,y:h,z:d},step){
  const n=w*h*d,mask=new Uint8Array(n),amount=new Uint8Array(n);
  const cell=(v,a)=>Math.floor((v-a)/step);
  for(let j=0;j<boxes.length;j+=6){
    const x0=cell(boxes[j],lo.x),y0=cell(boxes[j+1],lo.y),z0=cell(boxes[j+2],lo.z);
    const x1=cell(boxes[j+3],lo.x),y1=cell(boxes[j+4],lo.y),z1=cell(boxes[j+5],lo.z);
    for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){
      const at=(z*h+y)*w;
      mask.fill(1,at+x0,at+x1+1);
    }
  }
  // Six short visibility sweeps. Above-surface occlusion carries more weight
  // than below, so a desk darkens the ground but not the work on its top.
  function scan(count,stride,slow,pitch,fast,unit,weight,reverseWeight){
    const decay=Math.exp(-step/.73),reverseDecay=Math.exp(-step/(stride===w?1.12:.73));
    for(let a=0;a<slow;a++)for(let b=0;b<fast;b++){
      let left=a*pitch+b*unit,right=left+stride*(count-1);
      let l=0,r=0;
      for(let i=0;i<count;i++){
        l=mask[left]?weight:l*decay;
        r=mask[right]?reverseWeight:r*reverseDecay;
        amount[left]+=l;amount[right]+=r;
        left+=stride;right-=stride;
      }
    }
  }
  scan(w,1,d,w*h,h,w,35,35);
  scan(h,w,d,w*h,w,1,19,88);
  scan(d,w*h,h,w,w,1,35,35);
  // Separable blur suppresses stair-stepping and makes gradients stable
  // when turning close to a shelf or a row of table legs.
  for(let i=w*h+1;i<n-w*h-1;i++)mask[i]=(amount[i-1]+2*amount[i]+amount[i+1])>>2;
  for(let i=w*h+1;i<n-w*h-1;i++)amount[i]=(mask[i-w]+2*mask[i]+mask[i+w])>>2;
  for(let i=w*h+1;i<n-w*h-1;i++)mask[i]=(amount[i-w*h]+2*amount[i]+amount[i+w*h])>>2;
  return mask;
}

function deskLights(shadow,lamps,lo,{x:w,y:h,z:d},step){
  const data=new Uint8Array(shadow.length*2);
  for(let i=0;i<shadow.length;i++)data[i*2]=shadow[i];
  for(const [x,y,z] of lamps){
    const u=(x-lo.x)/step-.5,v=(y-lo.y)/step-.5,t=(z-lo.z)/step-.5,r=.96/step;
    for(let k=Math.max(0,Math.floor(t-r));k<d&&k<t+r;k++){
      for(let j=Math.max(0,Math.floor(v-r));j<h&&j<v+.26*r;j++){
        const down=(v-j)/r,fade=Math.max(0,Math.min(1,3.9*down+.71))*(1-down*down);
        for(let i=Math.max(0,Math.floor(u-r));i<w&&i<u+r;i++){
          const a=1-((u-i)**2+(t-k)**2)/(r*r);
          if(a<=0)continue;
          const p=2*((k*h+j)*w+i)+1;
          data[p]=Math.max(data[p],255*fade*a*a*a);
        }
      }
    }
  }
  return data;
}

export const probeGLSL=`
#ifdef ROOM_FIELD
  uniform highp sampler3D shadeGrid;
  uniform sampler2D fixtureField;
  vec3 inRoomAxes(vec3 direction);
  uniform vec3 shadeMin,shadeScale,shadePose;
  vec3 inRoomAxes(vec3 n){
    return vec3(shadePose.x*n.x-shadePose.y*n.z,n.y,shadePose.y*n.x+shadePose.x*n.z);
  }
  vec2 indoorVisibility(vec3 point,vec3 n){
    vec3 normalLocal=inRoomAxes(n);
    vec3 uv=(point+normalLocal*shadePose.z*1.58-shadeMin)*shadeScale;
    vec2 light=texture(shadeGrid,uv).rg;
    float offset=.123-.041*normalLocal.y+.144*max(0.,-normalLocal.y);
    return vec2(1.-.579*smoothstep(offset,offset+.417,light.x),light.y);
  }
#endif
`;
