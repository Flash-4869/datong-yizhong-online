// Real mode only. Units and the order of the baked vertex stream match
// campus.glb after the existing surface corrections and landscape strips.
import * as T from './three.js';
import {partition} from './regions.js?v=12';

const loader=new T.TextureLoader();
const surfaces={
  schoolbrick:['brick',.81],brick:['brick',.77],paving:['pave',.71],
  facade:['facade',.57],cladding:['facade',.48],ivory:['facade',.48],
  concrete:['facade',.61],stone:['stone',.57],lightstone:['stone',.53],
  blackstone:['stone',.51],plaza:['granite',.86]
};
const ground=new Set(['plaza','concrete','grass','paving','court','courtred','track','turf','turf2','road','sand','earth','stone']);
const glass=new Set(['window','window2','window3','glass','awning','awning2']);
async function vertexStream(){
  const im=new Image();
  im.src='./tex/vertex-light.png';
  await im.decode();
  const canvas=document.createElement('canvas');
  canvas.width=im.width;canvas.height=im.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(im,0,0);
  const pixels=ctx.getImageData(0,0,im.width,im.height).data;
  return Uint8Array.from({length:1211978},(_,i)=>pixels[i*4]);
}

export async function loadFinishes(lightweight){
  async function texture(file,colour=false){
    const t=await loader.loadAsync('./tex/'+file);
    // Keep paving sharp on phones. Reduce the two large, soft light fields
    // before GPU upload. Older WebKit versions may ignore resize options.
    if(lightweight&&t.image.width>1024&&typeof createImageBitmap==='function'){
      const source=t.image;
      t.image=await createImageBitmap(source,{
        resizeWidth:source.width/2,resizeHeight:source.height/2,resizeQuality:'high'
      }).catch(()=>source);
    }
    t.flipY=false;
    if(colour)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=lightweight?3:6;
    return t;
  }
  const maps={};
  const [vertices,light,reflection,granite]=await Promise.all([
    vertexStream(),texture('ground-light.webp'),texture('reflections.webp',true),texture('granite.webp',true),
    ...['granite','pave','stone','brick','facade'].map(async k=>{
      maps[k]=await texture(k+'-finish.webp');
    })
  ]);
  light.wrapS=light.wrapT=T.ClampToEdgeWrapping;
  return {vertices,light,reflection,granite,maps};
}

// Three 360-degree probes captured on site in the model. The distant
// reflection moves with the eye. Recessed blinds shift in the opposite
// direction and shade the room behind the actual frames.
const paneShader=`
  vec3 ray=normalize(vSite.xyz-cameraPosition);
  vec3 wallN=inverseTransformDirection(normal,viewMatrix);
  vec3 bounced=reflect(ray,wallN);
  float lateral=abs(wallN.z)>.65?vSite.x:vSite.z;
  float level=floor((vSite.y-.55)/3.92);
  vec2 room=vec2(floor((lateral+.8)/4.72),level);
  float id=siteHash(room);
  bounced.y+=.004*sin(lateral*2.96+level)+.002*cos(vSite.y*4.2+id);
  float floorID=vSite.x< -96.?2.:vSite.z<32.?1.:0.;
  vec2 observer=vec2(.5+atan(bounced.x,-bounced.z)/6.2831853,
                (.5-asin(clamp(bounced.y,-.998,.998))*.3183099+floorID)/3.);
  vec3 outside=texture2D(campusProbe,observer,.35).rgb;
  float face=clamp(dot(-ray,wallN),.0,1.);
  float depth=.27/max(face,.24);
  float rise=vSite.y+ray.y*depth-.55-3.92*level;
  float slats=1.-smoothstep(.027,.13,fwidth(rise));
  float shade=smoothstep(2.12+.99*id,2.16+.99*id,rise)*step(.4,id);
  float edge=sin(73.*rise)*slats;
  vec3 blind=vec3(.26,.235,.19)*(.89+.25*edge);
  vec3 roomColour=mix(vec3(.033,.051,.057)*(.65+id),blind,shade*.63);
  vec3 reflected=outside*vec3(.76,.93,1.)*(.34+.54*pow(1.-face,3.)+.085*id);
  outgoingLight=mix(min(outgoingLight*.32,vec3(.14)),roomColour,.79)*siteDay
                +reflected*siteDay+totalEmissiveRadiance*(1.-siteDay)*(.16+.56*id);
`;
const floorShader=`
  vec2 groundUV=vSite.xz/384.+.5;
  vec2 baked=texture2D(campusGround,groundUV).rg;
  float atGround=1.-smoothstep(.18,.48,vSite.y);
  float floorAO=mix(1.,baked.r,atGround);
  diffuseColor.rgb*=mix(vec3(.23,.255,.275),vec3(1.),pow(floorAO,1.36));
  diffuseColor.rgb*=1.-siteSun*atGround*(1.-baked.g)*.50;
`;
const tileShader=`
  vec2 cell=floor(vSite.xz/vec2(.8,.5333333));
  float fleck=siteHash(cell);
  float warmth=siteHash(cell+14.1);
  diffuseColor.rgb*=vec3(.91+.125*fleck+.037*warmth,.936+.12*fleck,1.015+.105*fleck-.051*warmth);
`;
const courtyardShader=`
  if(vSite.y<.045 && abs(vSite.x)<170. && abs(vSite.z)<163.){
    vec3 granite=texture2D(campusTile,vSite.xz/4.).rgb;
    diffuseColor.rgb*=mix(vec3(1.),granite*2.77,.67);
  }
`;
// The monument in the entrance plaza uses a single stretched UV chart.
// Blend a second, much finer mineral grain in world space across its sides.
const rockShader=`
  if(abs(vSite.x+14.6)<3.6 && abs(vSite.z-129.37)<1.95 && vSite.y>.51){
    vec2 side=vSite.xy+vSite.z*vec2(.51,.36);
    float p=texture2D(map,side*.88).g;
    float grain=texture2D(map,side*4.66).g;
    float vein=1.-smoothstep(.027,.18,abs(sin(3.8*side.y+1.75*side.x+3.*p+grain)));
    diffuseColor.rgb*=vec3(.73,.73,.69)*(.61+1.28*p+.89*grain-.12*vein);
  }
`;
// Approximate spill from the pairs of lamps at the foot of the stairs,
// gate piers and main entry. The contribution fades out by daylight.
const nightShader=`
  if(siteDay<.999){
    vec3 p=vSite.xyz;
    p.x=abs(p.x+13.15);
    vec3 lamp=p-vec3(12.85,5.8,79.);
    vec3 lobby=(p-vec3(0.,8.3,65.7))*vec3(.7,1.,1.);
    vec3 high=(p-vec3(0.,18.5,68.))*vec3(.73,1.,1.);
    vec3 gate=vec3(abs(vSite.x+15.85)-9.,p.y-6.7,p.z-140.1);
    float pool=35./(12.+dot(lamp,lamp))+43./(17.+dot(lobby,lobby))
              +27./(22.+dot(high,high))+46./(22.+dot(gate,gate));
    outgoingLight+=diffuseColor.rgb*pool*vec3(.49,.31,.156)
                  *(1.-siteDay)*(.35+.65*vSite.w);
  }
`;
const common=`
  varying vec4 vSite;
  uniform sampler2D campusGround;
  uniform sampler2D campusProbe;
  uniform sampler2D campusTile;
  uniform float siteDay;
  uniform float siteSun;
  float siteHash(vec2 uv){
    vec3 a=fract(uv.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
`;
// Tangent direction in RG, local roughness in B. Decoding the normal and
// roughness together avoids an extra texture read, also on mobile.
const slopeShader=`
  vec3 surfacePlate=texture2D(normalMap,vNormalMapUv).rgb;
  vec2 slope=(surfacePlate.xy*2.-1.)*normalScale;
  normal=normalize(tbn*vec3(slope,sqrt(max(.02,1.-dot(slope,slope)))));
  #ifdef STANDARD
    roughnessFactor=clamp(surfacePlate.b,.32,.97);
  #endif
`;

function finish(m,bake,shared){
  const name=m.name,isPane=glass.has(name),isGround=ground.has(name);
  if(name==='plaza'){
    m.map=bake.granite;
    m.color.setRGB(1.18,1.155,1.13);
  }
  const entry=m.map&&surfaces[name];
  if(entry){
    m.normalMap=bake.maps[entry[0]];
    m.normalScale.setScalar(entry[1]);
    m.map.anisotropy=m.normalMap.anisotropy;
  }
  if(isPane){
    m.roughness=.17;m.metalness=.24;
  }
  if(name==='#827e76'){m.metalness=.42;m.roughness=.45}
  if(name==='#16181b'){m.color.setHex(0x36414a);m.roughness=.38}
  const grain=name==='plaza'?tileShader:name==='concrete'?courtyardShader:
    name==='stone'&&entry?rockShader:'';
  const finishID=[isGround,isPane,!!entry].map(Number).join('')+(grain?name:'');
  m.customProgramCacheKey=()=>'campus12-'+finishID;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared);
    shader.vertexShader='attribute float siteCavity; varying vec4 vSite;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vSite=vec4((modelMatrix*vec4(transformed,1.)).xyz,siteCavity);`);
    shader.fragmentShader=common+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(isGround?floorShader:'')+grain)
      .replace('#include <normal_fragment_maps>',entry?slopeShader:'#include <normal_fragment_maps>')
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        float visibleSky=mix(.40,1.,pow(vSite.w,1.18));
        if(vSite.z>68.5 && vSite.z<79.1 && abs(vSite.x+13.15)<10.86 && vSite.y<5.1){
          visibleSky=mix(visibleSky,.88,.57);
        }
        reflectedLight.indirectDiffuse*=visibleSky;
        reflectedLight.indirectSpecular*=visibleSky;
        reflectedLight.directDiffuse*=.77+.23*visibleSky;`)
      .replace('#include <opaque_fragment>',(isPane?paneShader:nightShader)+'\n#include <opaque_fragment>');
  };
  m.needsUpdate=true;
}

export function finishCampus(root,bake,software){
  const shared={campusTile:{value:bake.granite},campusGround:{value:bake.light},campusProbe:{value:bake.reflection},
    siteDay:{value:1},siteSun:{value:software?1:0}};
  const seen=new Map(),meshes=[];
  let offset=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,p=g.attributes.position;
    if(!seen.has(p)){
      seen.set(p,new T.BufferAttribute(bake.vertices.subarray(offset,offset+p.count),1,true));
      offset+=p.count;
    }
    meshes.push(o);
  });
  if(offset!==bake.vertices.length){
    console.warn('Geometry changed. Rebuild vertex occlusion for the current GLB.');
    return;
  }
  for(const o of meshes){
    const g=o.geometry;
    g.setAttribute('siteCavity',seen.get(g.attributes.position));
    finish(o.material,bake,shared);
  }
  partition(meshes);
  return (hour,day)=>{
    shared.siteDay.value=.04+.96*day;
    // On software devices only, fade out the precomputed 14:00 sun as
    // the live sun leaves that direction. Ambient occlusion works all day.
    shared.siteSun.value=software?1-T.MathUtils.smoothstep(Math.abs(hour-14),.05,2):0;
  };
}
