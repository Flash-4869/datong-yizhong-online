import {Vector4} from './three.js';
import {coatGlass} from './exterior-glass.js?v=46';

// World-space detail across the original GLB and the recent facade inserts.
// Distances here and in the drainage/lighting layout are in metres.
const masonry=`
  vec2 faceUV=vec2(vSite.x+vSite.z,vSite.y);
  float seamDust=siteNoise(faceUV*vec2(.68, .19));
  float rainTrack=siteNoise(faceUV*vec2(6.8,.53)+seamDust*.43);
  float salts=siteNoise(faceUV*vec2(3.15,.83));
  float splash=1.-smoothstep(.11,.98+.39*seamDust,vSite.y);
  float drip=(.31+.69*seamDust)*smoothstep(.5,.83,rainTrack);
  float wear=smoothstep(.14,.76,salts)*splash;
  diffuseColor.rgb*=vec3(.968,.974,.98)*(.83+.37*seamDust-.165*drip-.19*wear);
  diffuseColor.rgb+=vec3(.021,.016,.01)*wear;
`;
const brick=`
  // Vary the firing tone by course and give mortar a cooler, chalky return.
  vec2 kiln=faceUV/vec2(.27,.093);
  kiln.x+=.5*mod(floor(kiln.y),2.);
  float block=siteHash(floor(kiln));
  float relief=1.-smoothstep(.48,1.37,fwidth(kiln.y));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.77,.84)+vec3(.53,.46,.39)*block,relief);
  float saltsEdge=siteNoise(faceUV*vec2(2.8,9.2));
  float wash=smoothstep(.67,.87,saltsEdge+rainTrack*.12)*(.32+.68*splash);
  diffuseColor.rgb+=vec3(.018,.017,.014)*wash*relief;
  diffuseColor.rgb*=1.-.22*siteRain*(.38+.62*drip+.26*splash);
`;
const road=`
  vec2 street=vSite.xz;
  float silt=siteNoise(street*.58);
  float chip=texture2D(map,street*.86).g;
  float dust=texture2D(map,street*2.47).g;
  float aggregate=pow(max(.023,chip*3.76),1.47);
  diffuseColor.rgb*=.38+aggregate*.68+.82*dust+.26*silt;
  if(street.x> -96.27&&street.x< -90.64&&abs(street.y-2.9)<83.51){
    float u=street.x+93.458;
    float way=abs(u+.105*sin(street.y*.3));
    float track=1.-smoothstep(.08,.39,abs(way-.82)+.21*(silt-.5));
    float border=smoothstep(2.33,2.82,abs(u)+chip*.8);
    diffuseColor.rgb*=.97-.21*track-.36*border;
    diffuseColor.rgb+=border*vec3(.040,.027,.014)*silt;
    // Coarser aggregate in the verge, broken sealant at old repair edges.
    float verge=smoothstep(1.79,2.61,abs(u));
    float grit=siteNoise(street*28.2);
    float freckle=smoothstep(.64,.92,grit+.27*chip)*verge;
    diffuseColor.rgb+=vec3(.064,.052,.037)*freckle;
    float sealLine=abs(fract((street.y+.13*silt+.032*chip)/13.7)-.43)*13.7;
    float tar=1.-smoothstep(.006,.013+fwidth(sealLine),sealLine);
    diffuseColor.rgb*=1.-tar*(.26+.36*grit);
    float repair=1.-smoothstep(.19,.32,abs(sealLine-.164)+silt*.109);
    diffuseColor.rgb*=1.-repair*(.12+.25*verge)*smoothstep(.21,.72,chip+silt*.53);
    // A recessed cast-iron lid with a worn lip and two lifting sockets.
    vec2 lid=vec2(u+1.07,mod(street.y-68.6+16.,32.)-16.);
    float radius=length(lid);
    float aa=clamp(fwidth(radius),.001,.034);
    if(radius<.49){
      float rim=1.-smoothstep(.385-aa,.385+aa,radius);
      vec2 plate=mat2(.8,-.6,.6,.8)*lid;
      vec2 rib=abs(fract(plate*vec2(19.,26.))-.5);
      float knurl=(1.-smoothstep(.16,.24,max(rib.x,rib.y)))*(1.-smoothstep(.01,.024,aa));
      float trench=1.-smoothstep(.008,.011+aa,abs(radius-.316));
      float glint=1.-smoothstep(.002,.008+aa,abs(radius-.351));
      float socket=1.-smoothstep(.012,.018+aa,length(vec2(abs(lid.x)-.237,lid.y)));
      vec3 ironTone=vec3(.056,.050,.043)*(.59+chip*2.6+knurl*.84+glint*.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,ironTone*(1.-.87*max(trench,socket)),rim);
    }
  }
`;
const mineral=`
  vec2 paved=vSite.xz;
  float coal=siteNoise(paved*.57);
  float speck=texture2D(campusTile,paved*.93).r;
  float pores=texture2D(campusTile,paved*2.78).g;
  diffuseColor.rgb*=vec3(.93,.956,.98)*(.37+.28*coal+1.03*speck+.47*pores);
  diffuseColor.rgb*=mix(vec3(.92,.87,.80),vec3(1.),smoothstep(.16,.64,coal));
`;
const meadow=`
  vec2 meadow=vSite.xz;
  float swath=siteNoise(meadow*.27);
  float clump=siteNoise(meadow*1.44);
  float blade=texture2D(map,meadow*.83).g;
  diffuseColor.rgb*=mix(vec3(.51,.56,.56),vec3(1.29,1.11,.89),swath*.53+.47*clump);
  diffuseColor.rgb*=vec3(1.03,.93,.95)*(.68+1.65*blade);
`;

// EPDM granules, worn running lines and shoe marks. Fade microstructure at
// a distance. The lane radii follow the eight stripes in the source mesh.
const rubber=`
  vec2 rubberUV=vSite.xz;
  float gritAA=1.-smoothstep(.008,.044,fwidth(vSite.x)+fwidth(vSite.z));
  float bead=siteNoise(rubberUV*113.);
  float grit=texture2D(campusTile,rubberUV*2.18).g;
  float patches=siteNoise(rubberUV*.82)*.63+.37*siteNoise(rubberUV*.209);
  float shoe=siteNoise(rubberUV*vec2(11.8,1.673)+patches*.58);
  diffuseColor.rgb*=.78+.36*patches+gritAA*(.79*(bead-.5)+.43*(grit-.39));
`;
const lanes=`
  vec2 bend=vec2(vSite.x-120.8,vSite.z-clamp(vSite.z,-112.992,-28.211));
  float lane=length(bend)-36.50;
  float stride=abs(fract(lane/1.22)-.5);
  float worn=(1.-smoothstep(.039,.37,stride+.13*(patches-.5)))*(.45+shoe)*(.5+patches);
  float rubberPatch=smoothstep(.7,.94,shoe)*worn;
  diffuseColor.rgb*=1.-.121*worn-.13*rubberPatch;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.434,.17,.115),.27*patches*worn);
`;
const sportsFloor=`
  if(vSite.x>132.8 && vSite.z>25.){
    vec2 key=vec2(abs(vSite.x-150.)-12.2,mod(vSite.z-26.025,16.35)-8.175);
    float sprint=1.-smoothstep(.9,4.2,length(key)+.38*(shoe-.5));
    float cut=siteNoise(vec2(24.*length(key)+.42*shoe,atan(key.y,key.x)*7.));
    float mark=smoothstep(.635,.96,cut+.06*shoe);
    diffuseColor.rgb*=vec3(.92,.96,.95)*(1.-.18*mark*sprint);
    diffuseColor.rgb+=vec3(.13,.092,.05)*sprint*patches;
  }
`;
const grassPitch=`
  vec2 pitch=vSite.xz;
  float broad=siteNoise(pitch*.6);
  float fibre=siteNoise(pitch*vec2(148.,41.));
  float age=siteNoise(pitch*4.9);
  float aaField=1.-smoothstep(.01,.048,fwidth(pitch.x)+fwidth(pitch.y));
  vec2 boxEnd=vec2((pitch.x-120.8)*.47,abs(pitch.y+70.6)-51.58);
  float useArea=1.-smoothstep(1.,3.42,length(boxEnd)+.64*broad+.38*age);
  diffuseColor.rgb*=.68+.28*broad+.28*age+aaField*.62*(fibre-.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.185,.149,.062),.54*age*useArea);
`;

export function finishDetail(name){
  switch(name){
    case 'schoolbrick':case 'brick':return masonry+brick;
    case 'cladding':case 'facade':case 'ivory':return masonry;
    case 'road':return road;
    case 'track':return rubber+lanes;
    case 'court':case 'courtred':return rubber+sportsFloor;
    case 'turf':case 'turf2':return grassPitch;
    case 'concrete':case 'plaza':case 'paving':case 'lightstone':case 'stone':return mineral;
    case 'grass':return meadow;
    default:return '';
  }
}

export const ripple=`
  uniform sampler2D waterView;
  uniform mat4 waterMatrix;
  uniform float waterTime,waterReady,waterRain;
  vec2 ripples(vec2 p){
    // Two interleaved, irregularly phased sets of expanding capillary waves.
    vec2 sum=vec2(0.);
    for(int i=0;i<2;i++){
      vec2 c=floor(p);
      float seed=siteHash(c);
      vec2 d=fract(p)-.36-.28*vec2(seed,siteHash(c+5.8));
      float radius=length(d);
      float t=fract(seed*37.+waterTime*(.72+.46*seed));
      float wave=radius-.345*t;
      float ring=sin(115.*wave)*(1.-smoothstep(.014,.074,abs(wave)));
      sum+=ring*d/max(.01,radius)*sin(t*3.14159);
      p=p*1.27+4.53;
    }
    return sum;
  }
`;

export const puddle=`
  float puddle=smoothstep(.47,.83,layer.y);
  float pool=siteNoise(vSite.xz*.74)*.59+siteNoise(vSite.xz*2.1)*.32+layer.z*.09;
  float film=smoothstep(.13,.33,pool+puddle*.21-.478);
  float gloss=mix(.13,.96,film)*smoothstep(.15,.64,wetness);
  float nearWet=1.-smoothstep(10.,40.,length(vSite.xyz-cameraPosition));
  if(waterReady>.5 && vSite.y<.23){
    vec4 mirror=waterMatrix*vec4(vSite.x,.045,vSite.z,1.);
    vec2 uv=mirror.xy/max(.0001,mirror.w)*.5+.5;
    vec2 jitter=vec2(siteNoise(vSite.xz*5.7),siteNoise(vSite.zx*10.6))-.5;
    float motion=nearWet*waterRain;
    vec2 wave=motion>.01?ripples(vSite.xz*1.9)*motion:vec2(0.);
    uv+=jitter*vec2(.007,.026)*(1.-.84*film)+wave*vec2(.011,.023);
    uv.y+=(layer.z-.5)*(.005+.019*(1.-film));
    vec2 edge=min(uv,1.-uv);
    vec3 image=texture2D(waterView,uv).rgb;
    // Outside the reflection frustum, gradually return to the nearest probe.
    float blend=smoothstep(.003,.064,min(edge.x,edge.y));
    reflected=mix(reflected*siteDay,image*(.86+.32*length(wave)),blend);
  }else reflected*=siteDay;
  outgoingLight*=1.-(.47+.19*film)*wetness;
  float fresnel=.16+.81*f;
  outgoingLight=mix(outgoingLight,reflected*vec3(.87,.959,1.),
    wetness*clamp((.09+.86*gloss)*fresnel,.046,.73));
`;

// Use the same 25 m spacing and offsets as the seven actual pairs of
// lanterns along the west avenue. Keep the pools away from the roofs.
export const spill=`
  if(vSite.x< -72. && vSite.x> -109. && vSite.z> -80. && vSite.z<97.){
    vec2 dist=vec2(vSite.x+91.45,vSite.z-7.);
    dist.y-=25.*clamp(floor(dist.y/25.+.5),-3.,3.);
    float radius=dot(dist*vec2(1.05,.8),dist*vec2(1.05,.8));
    float streetPool=exp(-.036*radius)+.28*exp(-.12*radius);
    float down=1.-smoothstep(4.,6.2,vSite.y);
    float falloff=streetPool*(1.-siteDay)*down;
    outgoingLight+=falloff*(diffuseColor.rgb*vec3(2.26,1.46,.68)+vec3(.013,.009,.005));
  }
`;

// Refract the sightline onto the ceiling/back wall of an implicit room.
// Keep strips, ceiling ribs and reflections at different apparent depths.
export const roomView=`
  float sideways=abs(wallN.z)>.65?ray.x:ray.z;
  float bayDepth=mix(4.3,6.5,id);
  float ceilingY=(3.54-rise)*pitch/3.92;
  float soffit=max(0.,ceilingY/max(ray.y,.0003));
  float back=bayDepth/max(face,.09);
  float depthIn=min(soffit,back);
  float localU=lateral+(depthIn+depth)*sideways;
  float behind=face*depthIn;
  float seam=abs(fract(localU/1.18)-.5);
  float joist=abs(fract(behind/.86)-.5);
  float overhead=smoothstep(-.19,.09,back-soffit)*smoothstep(-.05,.1,ceilingY);
  float stripEnd=abs(fract(localU/2.36+.176)-.5);
  float stripEdge=abs(fract((behind-.57)/2.15)-.5);
  float fixtures=(1.-smoothstep(.259,.30,stripEnd))*(1.-smoothstep(.034,.092,stripEdge))*overhead;
  fixtures*=smoothstep(.21,.58,face)*(1.-smoothstep(.13,.46,fwidth(behind)));
  float shadeLine=(1.-smoothstep(.002,.019,min(seam,joist)))*(1.-smoothstep(.039,.26,fwidth(localU)));
  float innerHeight=rise+depthIn*ray.y*3.92/pitch;
  float backFrame=smoothstep(.06,.11,fract(localU*.58))*
    smoothstep(.82,.92,innerHeight)*(1.-smoothstep(2.91,3.01,innerHeight));
  vec3 lining=mix(vec3(.051,.079,.082),vec3(.131,.125,.107),id);
  lining*=mix(.25+.35*backFrame,1.-.24*shadeLine,overhead);
  lining+=vec3(.35,.351,.32)*fixtures;
  float inside=(1.-.72*shade)*smoothstep(.02,.72,face);
  roomColour=mix(roomColour,lining,.77*inside);
  // Dirt gathers along the bottom line of a pane and runs down from the top.
  float streak=siteNoise(vec2(lateral*16.,vSite.y*1.27));
  float dirt=.027*smoothstep(.47,.95,streak)*(1.-smoothstep(.03,.21,fwidth(lateral)));
  roomColour+=dirt*vec3(.76,.71,.61);
`;

// Painted metal, sill caps and the infill between the imported facades.
// Apply after instancing so grains continue over long rails. Exclude lit
// strips, handles near ground level and glass from the snow accumulation.
export function fitWeather(model,probe,stream){
  const light={value:new Vector4(1,0,0,0)};
  // Glazing built on approach needs the very same probe and time-of-day
  // uniforms as panes that were in the initial scene traversal.
  if(stream)stream.coatPane=mesh=>coatGlass(mesh,probe,light);
  const snow={value:0},rain={value:0};
  model.traverse(o=>{
    if(o.isMesh)coatGlass(o,probe,light);
    if(!o.isInstancedMesh||!o.name.endsWith(' · box')&&!o.name.endsWith(' · tube'))return;
    const m=o.material;
    m.customProgramCacheKey=()=>'field-metal-26';
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{capSnow:snow,capRain:rain});
      shader.vertexShader='varying vec3 capPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        capPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      `);
      shader.fragmentShader=`
        varying vec3 capPos;
        uniform float capSnow,capRain;
        float brush(vec2 p){
          vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
      `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 steelN=inverseTransformDirection(normal,viewMatrix);
        float faceUp=smoothstep(.27,.89,steelN.y);
        vec2 uvBrush=vec2(capPos.x+capPos.z,capPos.y);
        float detail=1.-smoothstep(.02,.076,fwidth(uvBrush.x)+fwidth(uvBrush.y));
        float brushed=brush(floor(uvBrush*vec2(31.,66.)))-.5;
        float soak=capRain*(.54+.46*faceUp);
        diffuseColor.rgb*=.94+.27*brushed*detail-.14*soak;
        roughnessFactor=clamp(roughnessFactor+.213*brushed*detail-.188*soak,.17,.95);
        if(capSnow>.01&&capPos.y>1.96){
          float coating=faceUp*smoothstep(.05,.68,capSnow+brushed*.21);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.892,.96),coating*.93);
          roughnessFactor=mix(roughnessFactor,.83,coating);
        }
      `);
    };
  });
  return (sky,day=1,warm=0,dry=0)=>{
    snow.value=sky.cover?.canopy||0;
    rain.value=sky.rain||0;
    light.value.set(day,warm,rain.value,dry);
  };
}
