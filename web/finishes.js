import {centre,outerRadius,rotunda} from './buildings/library.js?v=47';
// Real mode only. Units and the order of the baked vertex stream match
// campus.glb after the existing surface corrections and landscape strips.
import * as T from './three.js';
import {exposureMap,snowField,snowShader} from './snow-cover.js?v=37';
import {partition} from './regions.js?v=12';
import {entranceCover} from './facades.js?v=47';

import {finishDetail,ripple,puddle,spill,roomView} from './patina.js?v=47';

const loader=new T.TextureLoader();
const surfaces={
  schoolbrick:['brick',.81],brick:['brick',.77],paving:['pave',.71],
  facade:['facade',.57],cladding:['facade',.48],ivory:['facade',.48],
  concrete:['facade',.61],stone:['stone',.57],lightstone:['stone',.53],
  blackstone:['stone',.51],plaza:['granite',.86]
};
const ground=new Set(['plaza','concrete','grass','paving','court','courtred','track','turf','turf2','road','sand','earth','stone','cutstone']);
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
  const [vertices,light,reflection,granite,exposure]=await Promise.all([
    vertexStream(),texture('ground-light.webp'),texture('reflections.webp',true),texture('granite.webp',true),exposureMap(),
    ...['granite','pave','stone','brick','facade'].map(async k=>{
      maps[k]=await texture(k+'-finish.webp');
    })
  ]);
  light.wrapS=light.wrapT=T.ClampToEdgeWrapping;
  return {vertices,light,reflection,granite,exposure,maps};
}

// Three 360-degree probes captured on site in the model. The distant
// reflection moves with the eye. Recessed blinds shift in the opposite
// direction and shade the room behind the actual frames.
const paneShader=`
  vec3 ray=normalize(vSite.xyz-cameraPosition);
  // Flat panes have bevelled edges in the export. Interpolated edge normals
  // otherwise repeat the entire sky across each small central pane.
  vec3 wallN=normalize(cross(dFdx(vSite.xyz),dFdy(vSite.xyz)));
  if(dot(wallN,ray)>0.)wallN=-wallN;
  vec3 bounced=reflect(ray,wallN);
  float lateral=abs(wallN.z)>.65?vSite.x:vSite.z;
  bool dining=vSite.x< -103. && vSite.z> -43. && vSite.z<17.;
  bool flats=vSite.x< -99. && vSite.z< -52.;
  float pitch=dining?5.77:(flats?3.6:3.92);
  float level=floor((vSite.y-((dining||flats) ? .3 : .55))/pitch);
  vec2 room=vec2(floor((lateral+.8)/4.72),level);
  float id=siteHash(room);
  bounced.y+=.004*sin(lateral*2.96+level)+.002*cos(vSite.y*4.2+id);
  // Slight variations in the pitch of individual curtain-wall panels break
  // the continuous sky reflection at the actual spacing of the bronze bars.
  bool studio=abs(vSite.z+46.4)<.12 && abs(vSite.x+13.15)<5.35;
  bool link=abs(abs(vSite.x+13.15)-9.77)<.16 && (abs(vSite.z-43.402)<7.21 || abs(vSite.z+71.98)<7.88);
  float joint=0.;
  if(studio||link){
    float n=studio ? .88 : (vSite.z>0. ? .9 : .98375);
    vec2 module=vec2(studio?(lateral+18.43)/n:(lateral-(vSite.z>0.?43.402:-71.98))/n,
      studio?(vSite.y-4.37)/1.38:(vSite.y-1.29)/3.9);
    float pressure=siteHash(floor(module))-.5;
    bounced.y+=.032*pressure;
    bounced.xz+=wallN.zx*(.019*pressure);
    vec2 gap=abs(fract(module)-.5);
    joint=smoothstep(.415,.493,max(gap.x,gap.y));
  }
  float floorID=vSite.x< -96.?2.:vSite.z<32.?1.:0.;
  vec2 observer=vec2(.5+atan(bounced.x,-bounced.z)/6.2831853,
                (.5-asin(clamp(bounced.y,-.998,.998))*.3183099+floorID)/3.);
  vec3 outside=seasonalReflection(texture2D(campusProbe,observer,.35).rgb);
  float face=clamp(dot(-ray,wallN),.0,1.);
  float depth=.27/max(face,.24);
  float rise=(vSite.y+ray.y*depth-.55-pitch*level)*3.92/pitch;
  float slats=1.-smoothstep(.027,.13,fwidth(rise));
  float shade=dining?0.:smoothstep(2.12+.99*id,2.16+.99*id,rise)*step(.4,id);
  float edge=sin(73.*rise)*slats;
  vec3 blind=vec3(.26,.235,.19)*(.89+.25*edge);
  vec3 roomColour=mix(vec3(.033,.051,.057)*(.65+id),blind,shade*.63);
  ${roomView}
  vec3 reflected=outside*vec3(.78,.95,1.)*(.25+.68*pow(1.-face,3.)+.091*id);
  reflected*=1.-joint*.35;
  roomColour*=1.-joint*.51;
  float skyPart=smoothstep(-.12,.26,bounced.y);
  reflected=mix(reflected,vec3(dot(reflected,vec3(.24,.61,.15)))*vec3(.65,.76,.87),siteLight.y*.78);
  reflected*=mix(vec3(1.),vec3(1.21,.65,.47),siteLight.x*skyPart);
  vec3 lightDir=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
  float glint=pow(max(0.,dot(bounced,lightDir)),246.);
  vec3 blue=mix(vec3(.53,.68,.89),vec3(.119,.32,.62),smoothstep(.0,.94,bounced.y));
  blue=mix(blue,vec3(.47,.56,.66),siteLight.y);
  blue=mix(blue,vec3(.96,.41,.15),siteLight.x);
  reflected=mix(reflected,blue*(.29+.44*pow(1.-face,3.)),skyPart*.53);
  reflected+=glint*directionalLights[0].color*.74;
  vec3 interior=vec3(1.);
  // Parallax through the flared reading-room windows. A second plane behind
  // the mullions holds book spines at staggered heights and horizontal shelves.
  vec2 drum=vSite.xz-vec2(${centre.x.toFixed(4)},${centre.z.toFixed(4)});
  if(abs(length(drum)-(${outerRadius(0).toFixed(2)}+${rotunda.flare}*vSite.y))<.21 && vSite.y>.78 && vSite.y<15.99 && (vSite.y>4.2 || abs(drum.y)>2.86)){
    float shelfU=atan(drum.y,drum.x)*8.+dot(ray.xz,normalize(vec2(-drum.y,drum.x)))*depth*3.1;
    float shelfV=mod(vSite.y+ray.y*depth*3.1-.5,3.916);
    vec2 books=vec2(shelfU*11.,shelfV*2.78);
    float book=siteHash(floor(books));
    float spine=(1.-smoothstep(.57+.35*book,.63+.35*book,fract(books.y)))*step(.09,fract(books.x));
    vec3 wood=vec3(.21,.125,.065);
    vec3 ink=mix(vec3(.04,.118,.138),vec3(.32,.09,.04),book)*(.55+.8*book);
    vec3 row=mix(vec3(.048,.033,.019),ink,spine);
    row=mix(row,wood,1.-smoothstep(.028,.093,fract(books.y)));
    row=mix(row,vec3(.017,.046,.068),smoothstep(2.04,2.3,shelfV));
    float legible=(1.-smoothstep(.36,1.24,fwidth(books.x)))*smoothstep(.15,.8,face);
    float bay=fract(shelfU*.27+.5);
    float section=smoothstep(.1,.14,bay)*(1.-smoothstep(.77,.81,bay));
    section*=step(.21,siteHash(vec2(floor(shelfU*.27+.5),level)));
    float shelving=legible*section*(1.-smoothstep(1.86,2.27,shelfV));
    roomColour=mix(roomColour,row*.75,shelving*.46);
    interior=mix(interior,vec3(.21,.26,.30)+row*1.25,.83*shelving);
  }
  // Break up the luminous rectangle at night: soft ceiling strips and blinds.
  float luminaire=(1.-smoothstep(.018,.079,abs(rise-2.83)))*smoothstep(.1,.4,face);
  float ceiling=smoothstep(1.8,3.16,rise);
  float gather=smoothstep(.1,.87,fract((lateral+.8)/4.72));
  float falloff=.18+.36*ceiling+.17*sin(gather*3.14159)+.12*id;
  float casing=smoothstep(.07,.13,abs(fract((lateral+.8)/4.72)-.5));
  float partitionShade=mix(.62,1.,casing+.13*ceiling);
  totalEmissiveRadiance*=interior*partitionShade*(falloff+.36*luminaire-.16*shade+.06*edge*shade);
  totalEmissiveRadiance*=mix(vec3(.96,1.06,1.21),vec3(.74,1.27,2.11),step(.56,id));
  vec3 bulbTint=mix(vec3(1.,.69,.34),vec3(.69,.834,1.),step(.61,id));
  totalEmissiveRadiance=totalEmissiveRadiance*(.39+.64*overhead+.36*backFrame)+
    bulbTint*(3.24*fixtures+.156*overhead+.062*backFrame)*inside*smoothstep(.14,.28,id);
  outgoingLight=mix(min(outgoingLight*.29,vec3(.16)),roomColour,.83)*siteDay
                +reflected*(siteDay+.044*(1.-siteDay))+totalEmissiveRadiance*(1.-siteDay)*(.179+1.14*id);
`;
const floorShader=`
  vec2 groundUV=vSite.xz/384.+.5;
  vec2 baked=texture2D(campusGround,groundUV).rg;
  float atGround=1.-smoothstep(.18,.48,vSite.y);
  float floorAO=mix(1.,baked.r,atGround);
  diffuseColor.rgb*=mix(vec3(.23,.255,.275),vec3(1.),pow(floorAO,1.36));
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
    ${spill}
    vec3 p=vSite.xyz;
    p.x=abs(p.x+13.15);
    vec3 lamp=p-vec3(13.15,5.68,78.8);
    vec3 lobby=(p-vec3(0.,8.3,65.7))*vec3(.7,1.,1.);
    vec3 high=(p-vec3(0.,18.5,68.))*vec3(.73,1.,1.);
    vec3 gate=vec3(abs(vSite.x+15.85)-9.,p.y-6.7,p.z-140.1);
    float pool=35./(12.+dot(lamp,lamp))+43./(17.+dot(lobby,lobby))
              +27./(22.+dot(high,high))+46./(22.+dot(gate,gate));
    vec3 library=vSite.xyz-vec3(-116.68,8.15,110.2);
    float stairRun=79.-p.z-clamp(74.59-p.z,0.,1.01);
    vec3 stepLight=vec3(p.x-10.22,p.y-.19-stairRun*.486,p.z-clamp(p.z,69.16,79.));
    pool+=14./(3.5+dot(library,library))+.48/(.15+dot(stepLight,stepLight));
    outgoingLight+=diffuseColor.rgb*pool*vec3(.49,.31,.156)
                  *(1.-siteDay)*(.35+.65*vSite.w);
  }
`;
const common=`
  varying vec4 vSite;
  uniform sampler2D campusGround;
  uniform sampler2D campusProbe;
  uniform sampler2D campusTile;
  uniform float siteDay,siteDry,siteFrost,siteRain;
  vec3 seasonalReflection(vec3 photo){
    float plant=smoothstep(.007,.055,photo.g-max(photo.r,photo.b));
    return mix(photo,vec3(1.12,.89,.54)*photo.g,siteDry*plant);
  }
  uniform vec2 siteLight;
  float siteHash(vec2 uv){
    vec3 a=fract(uv.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float siteNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(siteHash(i),siteHash(i+vec2(1.,0.)),f.x),
               mix(siteHash(i+vec2(0.,1.)),siteHash(i+1.),f.x),f.y);
  }
`;
// Exposed surfaces pick up broken reflections between slab joints. Use the
// existing probes at grazing angles rather than recolouring every material.
const weatherShader=`
  if(snowEnabled>.5&&!underNewRoof(vSite.xyz)){
    vec3 skyN=inverseTransformDirection(normal,viewMatrix);
    float exposed=smoothstep(.58,.96,skyN.y)*smoothstep(.07,.71,vSite.w);
    if(exposed>0.){
      vec3 layer=snowAt(vSite.xyz);
      float wetness=layer.y*exposed;
      if(wetness>.002){
        vec3 eye=normalize(vSite.xyz-cameraPosition);
        vec3 reflection=reflect(eye,normalize(mix(vec3(0.,1.,0.),skyN,.35)));
        float f=pow(1.-clamp(-eye.y,0.,1.),3.);
        float probe=vSite.x< -96.?2.:vSite.z<32.?1.:0.;
        vec2 p=vec2(.5+atan(reflection.x,-reflection.z)/6.2831853,
           (.5-asin(clamp(reflection.y,-.998,.998))*.3183099+probe)/3.);
        vec3 reflected=seasonalReflection(texture2D(campusProbe,p,1.6).rgb);
        ${puddle}
      }
      if(layer.x>0.){
        float drift=siteNoise(vSite.xz*vec2(1.6,.51));
        // Soft granular relief over crust, with compressed bands on travelled ground.
        float crust=siteNoise(vSite.xz*vec2(7.,15.));
        float grain=.80+.112*layer.z+.15*drift+.14*crust;
        float wheel=abs(abs(vSite.x+93.458+.105*sin(vSite.z*.3))-.82);
        if(abs(vSite.z-2.9)<83.5){
          float tread=1.-smoothstep(.04,.188,wheel+.067*(crust-.5));
          grain*=1.-tread*(.085+.09*layer.z);
          layer.x*=1.-tread*.21;
        }
        // Tile seams read through thin slush, not through a fresh blanket.
        float light=dot(outgoingLight,vec3(.23,.66,.11));
        float blanket=layer.x*smoothstep(.61,.94,snowRoad.x);
        light=mix(light,.239*siteDay+.02,.44*blanket);
        vec3 snow=mix(vec3(.65,.78,.97),vec3(.97,.99,1.),smoothstep(.06,.48,light));
        snow*=grain*(.066+.22*siteDay+.94*sqrt(max(0.,light)));
        outgoingLight=mix(outgoingLight,snow,layer.x*exposed*(.956+.04*blanket));
      }
    }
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
  const grain=name==='cutstone'?`
    vec3 side=abs(normalize(cross(dFdx(vSite.xyz),dFdy(vSite.xyz))));
    vec2 grainUV=side.y>.7?vSite.xz:vec2(side.x>side.z?vSite.z:vSite.x,vSite.y);
    float quartz=texture2D(campusTile,grainUV*2.72).g;
    float grit=texture2D(campusTile,grainUV*.79).r;
    float patina=siteNoise(grainUV*vec2(4.6,1.72));
    float wetEdge=(1.-smoothstep(.06,.41+.11*patina,vSite.y))*(1.-side.y);
    diffuseColor.rgb*=vec3(.96,.973,.981)*(.18+1.19*grit+.79*quartz+.25*patina-.23*wetEdge);
    // A little soil trapped in the low gutter stays dark after rain.
    float edgeDist=abs(abs(vSite.x+93.4585)-2.574);
    if(vSite.y<.067&&abs(vSite.z-2.9)<83.5){
      float sediment=(1.-smoothstep(.045,.201,edgeDist))*(.4+.56*patina);
      diffuseColor.rgb*=1.-vec3(.18,.26,.33)*sediment;
    }
  `:name==='grass'?`
    float tuft=siteNoise(vSite.xz*vec2(5.7,9.8))*.31+siteNoise(vSite.xz*.81)*.69;
    diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.68,.72,.57),vec3(1.35,1.19,1.07),tuft),siteDry);
  `:name==='plaza'?tileShader:name==='concrete'?courtyardShader:
    name==='stone'&&entry?rockShader:'';
  const detail=finishDetail(name);
  const rim=['ivory','cladding','concrete','lightstone','stone','frame','metal','silver'].includes(name);
  const frost=rim?`
    if(siteFrost>.01 && vSite.y>2.){
      float upFace=inverseTransformDirection(normal,viewMatrix).y;
      float openSky=smoothstep(.34,.79,vSite.w);
      float dusting=smoothstep(.17,.79,siteFrost+.46*(siteNoise(vSite.xz*3.5)-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.851,.925),openSky*dusting*smoothstep(.6,.95,upFace));
    }`:'';
  if(name==='cutstone')m.defines={...m.defines,PAVED_SURFACE:1};
  const stoneFinish=name==='cutstone'?`
    #ifdef STANDARD
      roughnessFactor=clamp(.64+.42*quartz-.22*snowWater.x,.32,.96);
    #endif
  `:'';
  const finishID=[isGround,isPane,!!entry,rim].map(Number).join('')+(grain||detail?name:'');
  m.customProgramCacheKey=()=>'campus26-'+finishID;
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shared);
    shader.vertexShader='attribute float siteCavity; varying vec4 vSite;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
      vSite=vec4((modelMatrix*vec4(transformed,1.)).xyz,siteCavity);`);
    shader.fragmentShader=common+(isGround?snowShader+entranceCover+ripple:'')+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+(isGround?floorShader:'')+grain+detail)
      .replace('#include <normal_fragment_maps>',(entry?slopeShader:'#include <normal_fragment_maps>')+frost+stoneFinish)
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        float visibleSky=mix(.40,1.,pow(vSite.w,1.18));
        if(vSite.z>68.5 && vSite.z<79.1 && abs(vSite.x+13.15)<10.86 && vSite.y<5.1){
          visibleSky=mix(visibleSky,.88,.57);
        }
        reflectedLight.indirectDiffuse*=visibleSky;
        reflectedLight.indirectSpecular*=visibleSky;
        reflectedLight.directDiffuse*=.77+.23*visibleSky;`)
      .replace('#include <opaque_fragment>',(isPane?paneShader:nightShader+(isGround?weatherShader:''))+'\n#include <opaque_fragment>');
  };
  m.needsUpdate=true;
}

export function finishCampus(root,bake,water,stone){
  const field=snowField(bake.exposure);
  const shared={...field.uniforms,...water,campusTile:{value:bake.granite},campusGround:{value:bake.light},campusProbe:{value:bake.reflection},
    siteLight:{value:new T.Vector2()},siteDry:{value:0},siteFrost:{value:0},siteRain:{value:0},siteDay:{value:1}};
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
  if(stone)finish(stone,bake,shared);
  partition(meshes);
  return (_hour,day,sky={},warm=0,dry=0)=>{
    shared.siteDry.value=dry;
    shared.siteRain.value=sky.rain||0;
    shared.siteFrost.value=sky.cover?.canopy||0;
    shared.siteLight.value.set(warm,sky.clouds||0);
    field.update(sky);
    shared.siteDay.value=.04+.96*day;
  };
}
