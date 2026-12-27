import * as T from './three.js';
import {probeGLSL} from './indoor-light.js?v=34';

// One small repeatable texture for plaster, pencil scuffs and laminate.
// Mipmaps keep sub-pixel marks from sparkling as the viewer walks away.
let detail;
function grain(){
  if(detail)return detail;
  const n=256,p=new Uint8Array(n*n*4);
  let s=2617;
  const next=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  for(let i=0;i<p.length;i+=4){
    p[i]=next()*256;p[i+1]=next()*256;p[i+2]=128;p[i+3]=next()*256;
  }
  for(let j=0;j<470;j++){
    const x=next()*n,y=next()*n,w=3+next()**3*60,angle=next()*6.28;
    const dx=Math.cos(angle),dy=Math.sin(angle);
    for(let t=0;t<w;t++){
      const i=((x+dx*t&255)+n*(y+dy*t&255))*4+2;
      p[i]=j%3?Math.round(87+41*next()):Math.round(164+89*next());
    }
  }
  detail=new T.DataTexture(p,n,n,T.RGBAFormat);
  detail.wrapS=detail.wrapT=T.RepeatWrapping;
  detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter;
  detail.generateMipmaps=true;detail.needsUpdate=true;
  return detail;
}

const surfaceGLSL=`
  vec3 originalNormal=inverseTransformDirection(normal,viewMatrix);
  vec3 plane=abs(originalNormal);
  // Project in local room metres, so scaling a wall does not stretch the grain.
  vec2 finishUv=plane.y>.56 ? vRoom.xz : (plane.x>plane.z?vRoom.zy:vRoom.xy);
  vec4 grit=texture2D(fibreTex,finishUv*1.11);
  vec2 swath=texture2D(fibreTex,finishUv*vec2(.084,.149)).ra-.5;
  float ground=step(.96,originalNormal.y)*step(-.32,vRoom.y)*step(vRoom.y,.069);
  #ifdef PASSAGE
    ground=step(.96,originalNormal.y)*(1.-step(.12,mod(vRoom.y-.919+.06,3.9)));
  #endif
  float wear=0.;
  // x = raw joinery, y = printed surface, z = metal, w = cloth
  if(finishType.x>.5){
    vec2 rim=abs(vCut.xz);
    wear=smoothstep(.466,.497,max(rim.x,rim.y))*(.23+.77*grit.a);
    diffuseColor.rgb*=1.+.21*wear+.65*(grit.b-.5);
    roughnessFactor=clamp(.4+swath.x*.22+.13*grit.r-.15*wear,.22,.63);
  }else if(finishType.w>.5){
    float thread=sin(finishUv.x*922.)*sin(finishUv.y*932.);
    diffuseColor.rgb*=1.+(grit.g-.5)*.18+.047*thread*(1.-smoothstep(.002,.005,length(fwidth(finishUv))));
  }else if(finishType.z>.5){
    metalnessFactor=.34;
    roughnessFactor=.33+grit.a*.16;
  }else if(finishType.y<.5){
    float nick=max(0.,.27-grit.a)*smoothstep(.46,.5,max(abs(vCut.x),abs(vCut.z)));
    diffuseColor.rgb*=1.+.114*(grit.g-.5)+.07*swath.x+.03*swath.y-.25*nick;
    roughnessFactor=clamp(roughnessFactor+.12*swath.y,.18,.93);
  }
  if(ground>.5){
    roughnessFactor=.37+.145*grit.r+.17*swath.y;
    diffuseColor.rgb*=1.+swath.x*.052+.46*(grit.b-.5);
  }
  float closeView=1.-smoothstep(2.,8.,length(vViewPosition));
  vec3 tooth=vec3(grit.r-.5,grit.g-.5,grit.a-.5);
  float relief=finishType.y>.5?.017:.054;
  normal=normalize(normal+closeView*relief*tooth);
`;

// The direct component comes from the solar shadow map. Indirect light
// combines the actual window runs, tube positions and the 3D occlusion field.
const indirectGLSL=`
  vec3 nRoom=inverseTransformDirection(normal,viewMatrix);
  float yRoom=vRoom.y;
  float edge=1.,gap=0.,portal=0.,pool=0.,shine=0.,task=0.;
  float occlusion=1.;
  #ifdef PASSAGE
    yRoom=mod(yRoom-.919+.19,3.9)-.19;
    gap=abs(3.08-yRoom);
    #ifdef ROOM_FIELD
      vec2 plan=(vRoom.xz-shadeMin.xz)*shadeScale.xz;
      vec4 energy=texture2D(fixtureField,plan);
      pool=energy.r;
      portal=.18+.1*smoothstep(59.,68.,vRoom.z)+energy.g*.68;
      occlusion=mix(1.,indoorVisibility(vRoom,nRoom).x,.69);
      shine=ground*energy.b*.056;
    #endif
  #else
    #ifdef READING_HALL
      edge=min(hallDimensions.y-abs(vRoom.z),min(vRoom.x+hallDimensions.x,-vRoom.x));
      gap=abs(hallDimensions.z-yRoom);
    #else
      edge=min(min(vRoom.x-1.17,10.23-vRoom.x),min(vRoom.z-60.61,68.45-vRoom.z));
      gap=abs(3.075-yRoom);
    #endif
    #ifdef ROOM_FIELD
      vec2 cell=(vRoom.xz-shadeMin.xz)*shadeScale.xz;
      vec4 energy=texture2D(fixtureField,cell);
      vec2 visibility=indoorVisibility(vRoom,nRoom);
      occlusion=visibility.x;
      task=visibility.y;
      pool=energy.x;
      portal=energy.y;
      vec3 I=normalize(-vViewPosition);
      vec3 reflected=inRoomAxes(inverseTransformDirection(reflect(I,normal),viewMatrix));
      if(reflected.y>.075 && (ground>.5 || finishType.x>.5 || finishType.z>.5)){
        // Trace a glossy reflection into the ceiling plane. Its footprint is
        // kept soft, unlike the actual luminous stripe on the lamp.
        float height=hallDimensions.z-.26;
        vec2 probe=cell+reflected.xz*max(0.,height-yRoom)/reflected.y*shadeScale.xz;
        if(all(greaterThan(probe,vec2(0.)))&&all(lessThan(probe,vec2(1.)))){
          vec4 spot=texture2D(fixtureField,probe,1.);
          float grazing=pow(1.-clamp(dot(-I,normal),0.,1.),2.);
          shine=(spot.z*.65+spot.r*.071)*(.16+grazing);
        }
      }
    #endif
  #endif
  float lift=mix(.57,1.,smoothstep(.01,.49,yRoom));
  float foot=mix(lift,1.,smoothstep(.54,.93,nRoom.y));
  float border=.71+.29*smoothstep(-.17,.57,edge);
  float cornice=mix(.75+.25*smoothstep(.03,.38,gap),1.,max(0.,-nRoom.y));
  float upLight=.75+.31*nRoom.y+.105*smoothstep(.47,1.76,yRoom);
  float warm=roomSky.y;
  float wall=1.-abs(nRoom.y);
  // Broad reflected warmth on the reveal, and a cool return from snow.
  vec3 skyHue=mix(vec3(.48,.67,.91),vec3(1.,.57,.24),warm);
  vec3 sunBeam=reflectedLight.directDiffuse+reflectedLight.directSpecular;
  vec3 bounce=outgoingLight-sunBeam;
  bounce*=.36+.21*portal+.12*roomPower.x+.12*roomSky.x;
  float spread=.035+.54*portal;
  #ifdef PASSAGE
    spread+=.095;
  #endif
  #if !defined(READING_HALL) && !defined(PASSAGE)
    float reach=smoothstep(60.6,68.15,vRoom.z);
    spread=(.045+.24*reach+portal*.42)*(.84+.41*nRoom.z);
    // Approximate secondary bounce from the two actual classroom openings.
    float depth=68.75-vRoom.z;
    vec2 hit=vRoom.xy+windowSun.xy*depth;
    float band=min(abs(hit.x-3.56),abs(hit.x-7.85));
    float opening=(1.-smoothstep(1.3,1.99,band))*smoothstep(.2,.86,hit.y)*(1.-smoothstep(2.38,2.98,hit.y));
    float direct=opening*windowSun.z*(.23+.77*max(nRoom.y,0.));
    bounce+=diffuseColor.rgb*direct*mix(vec3(.17,.132,.072),vec3(.42,.163,.031),warm);
  #endif
  vec3 roomFill=skyHue*spread*roomSky.x*(.76+.26*nRoom.y);
  float tube=(.39+.62*pool+.33*pool*smoothstep(1.85,2.85,yRoom))*roomPower.x;
  roomFill+=vec3(1.,.863,.704)*tube*upLight;
  roomFill+=vec3(1.,.602,.281)*task*roomPower.y*(.32+1.58*max(0.,nRoom.y));
  roomFill+=vec3(.12,.18,.28)*roomPower.z*(.63+.36*portal+.16*wall);
  vec3 result=(bounce+diffuseColor.rgb*roomFill)*occlusion;
  result+=shine*roomPower.x*vec3(1.,.91,.78);
  outgoingLight=(sunBeam+result)*foot*border*cornice;
`;

export function indoorFinish(material,kind,env,type){
  const {field,roomSky,roomPower,windowSun}=env;
  if(kind==='outside'){
    material.envMapIntensity=.63;
    return material;
  }
  const hall=typeof kind==='object';
  if(!kind)material.defines.PASSAGE=1;
  if(hall)material.defines.READING_HALL=1;
  if(field)material.defines.ROOM_FIELD=1;
  material.onBeforeCompile=shader=>{
    if(field)Object.assign(shader.uniforms,field());
    Object.assign(shader.uniforms,{
      roomSky,roomPower,windowSun,fibreTex:{value:grain()},
      hallDimensions:{value:hall?kind:new T.Vector3(9.1,3.91,3.075)},
      finishType:{value:new T.Vector4(...['wood','print','metal','cloth'].map(k=>Number(type===k)))}
    });
    shader.vertexShader='varying vec3 vCut,vRoom;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 pRoom=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        pRoom=instanceMatrix*pRoom;
      #endif
      vRoom=pRoom.xyz;
      vCut=position;
      #include <project_vertex>`);
    shader.fragmentShader=probeGLSL+`
      uniform sampler2D fibreTex;
      uniform vec4 finishType;
      uniform vec3 roomSky,roomPower,hallDimensions,windowSun;
      varying vec3 vCut,vRoom;
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+surfaceGLSL)
      .replace('#include <opaque_fragment>',indirectGLSL+'\n#include <opaque_fragment>');
  };
  return material;
}
