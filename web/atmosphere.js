// World-space sky and precipitation. +X east, +Z south. The panorama used for
// environment reflections has a baked sun, so it must not be a visible second sun.
import * as T from './three.js';
import {shelter} from './landmarks.js?v=11';
import {entranceCover} from './facades.js?v=25';

const skyVertex=`
  varying vec3 ray;
  void main(){
    ray=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=gl_Position.w;
  }`;
const skyFragment=`
  varying vec3 ray;
  uniform vec3 solar, haze;
  uniform vec2 drift;
  uniform float daylight, gold, cloud;
  float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float noise2(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
  float vapour(vec2 p){
    float v=0.,w=.53;
    for(int i=0;i<6;i++){
      v+=noise2(p)*w;
      p=mat2(1.65,1.23,-1.23,1.65)*p+5.72;
      w*=.48;
    }
    return v;
  }
  void main(){
    vec3 d=normalize(ray);
    float h=max(0.,d.y);
    float dist=length(d-solar);
    float towards=max(0.,dot(d,solar));
    float thin=1.-smoothstep(.25,1.,cloud);
    float rim=pow(1.-h,4.);
    vec3 zenith=mix(vec3(.004,.011,.037),vec3(.043,.157,.397),daylight);
    vec3 middle=mix(vec3(.014,.034,.084),vec3(.237,.495,.836),daylight);
    vec3 sky=mix(zenith,middle,pow(1.-h,1.7));
    sky=mix(sky,vec3(.21,.12,.23)+vec3(.75,.24,.09)*towards,gold*rim*.82);
    sky=mix(sky,haze,.59*rim);
    vec3 twilight=mix(vec3(.98,.39,.16),vec3(.33,.19,.31),smoothstep(.03,.55,h));
    sky=mix(sky,twilight,gold*(.48+.27*towards)*(1.-smoothstep(.24,.85,h)));
    vec2 stars=d.xz/(.42+h)*270.;
    float s=hash(floor(stars));
    sky+=vec3(.46,.58,.82)*smoothstep(.992,1.,s)*(1.-smoothstep(.03,.23,length(fract(stars)-.5)))
        *smoothstep(.12,.36,h)*(1.-smoothstep(.01,.14,daylight))*thin;
    vec3 solarTint=mix(vec3(1.,.95,.8),vec3(1.,.43,.14),gold);
    sky+=solarTint*(.24*pow(towards,8.)+.36*pow(towards,52.)+1.1*pow(towards,660.))*thin*(daylight+.5*gold);
    float disk=1.-smoothstep(.0044,.0057+fwidth(dist),dist);
    sky+=disk*mix(vec3(4.,3.8,3.6),vec3(2.2,1.38,.51),gold)*smoothstep(-.018,.002,solar.y);
    // Two cloud decks at different altitudes, with parallax towards the horizon.
    vec2 p=d.xz/(h+.105)*2.45-drift;
    float n=vapour(p);
    float cirrus=vapour((p+drift*.63)*vec2(.54,2.25)+14.);
    float edge=.704-.46*cloud;
    float mist=smoothstep(edge-.08,edge+.14,n+.12*(cirrus-.5));
    float cover=clamp(mist+(.22+.53*sqrt(cloud))*smoothstep(.5,.71,cirrus)+.63*smoothstep(.82,1.,cloud),0.,1.);
    cover=max(cover,.92*smoothstep(.76,.94,cloud));
    float light=clamp(.94-1.12*(n-edge)+.11*cirrus,.16,1.);
    float ridge=vapour(p+solar.xz*.22);
    float silver=smoothstep(.025,.18,n-ridge)*pow(towards,2.);
    light=clamp(light+.27*(n-ridge)+.16*silver,0.,1.);
    vec3 deck=mix(vec3(.185,.25,.36),vec3(.98,.988,1.),light)*(.76+.24*thin);
    deck=mix(vec3(.017,.03,.067)*(.6+light*.6),deck,daylight);
    deck=mix(deck,vec3(.38,.16,.15)+light*vec3(.77,.44,.22)*(.3+.7*towards),gold*.87);
    deck+=solarTint*thin*pow(towards,12.)*light*(.5*daylight+.52*gold);
    deck+=solarTint*silver*(daylight+gold)*.38;
    sky=mix(sky,deck,cover*smoothstep(0.,.07,h));
    sky=mix(haze,sky,smoothstep(-.025,.108,d.y));
    sky+=vec3(.54,.30,.14)*thin*gold*pow(towards,9.)*exp(-5.*h);
    sky+=solarTint*pow(towards,2900.)*thin*(daylight+gold)*1.4;
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
  }`;

function precipitation(shared){
  // A repeating volume in metres, centred on the eye without moving with it.
  // Blade direction is projected onto the camera plane, even looking down.
  const count=7200;
  const base=new T.PlaneGeometry(),g=new T.InstancedBufferGeometry();
  g.index=base.index;g.attributes=base.attributes;
  const seeds=new Float32Array(count*4);
  for(let i=0;i<seeds.length;i++)seeds[i]=Math.random();
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{...shared,roof:{value:new T.Vector4(shelter.x,shelter.z,shelter.w/2,shelter.d/2)}},
    vertexShader:`
      ${entranceCover}
      bool underTeachingRoof(vec3 p){
        float u=abs(p.x+13.15);
        if(p.y>=20.||u>62.76)return false;
        if(u<11.1&&p.z>=67.27&&p.z<72.5&&p.y<min(4.43,4.43-.465*(p.z-68.5)))return true;
        if(u<14.15)return p.z>50.57&&p.z<67.27;
        if(u>51.79)return p.z>57.88&&p.z<75.45;
        float v=p.z-1.91*floor((u-14.15)/9.41);
        return v>52.48&&v<68.94;
      }
      attribute vec4 seed;
      uniform float seconds, flake;
      uniform vec2 breeze;
      uniform vec4 roof;
      varying vec2 shape;
      varying float fade;
      void main(){
        float speed=mix(10.+seed.w*4.,.82+seed.w*.87,flake);
        vec3 fall=vec3(breeze.x,-speed,breeze.y);
        vec3 pos=seed.xyz*vec3(38.,16.,38.)+fall*seconds;
        pos.xz+=flake*vec2(sin(seconds*1.6+seed.y*349.),cos(seconds*1.1+seed.x*64.))*.44;
        pos.xz=mod(pos.xz-cameraPosition.xz+19.,38.)-19.+cameraPosition.xz;
        pos.y=mod(pos.y,16.);
        vec2 q=abs(pos.xz-roof.xy);
        bool covered=underNewRoof(pos)||(q.x<roof.z&&q.y<roof.w&&pos.y<4.2)
          ||(abs(pos.x+15.85)<22.6&&abs(pos.z-140.15)<4.3&&pos.y<11.)
          ||underTeachingRoof(pos)
          ||(abs(pos.x+13.15)<10.6&&pos.z<67.6&&pos.z>50.&&pos.y<16.);
        float distanceXZ=length(pos.xz-cameraPosition.xz);
        fade=covered?0.:smoothstep(.55,1.9,distanceXZ)*(1.-smoothstep(12.,18.8,distanceXZ))*(.57+seed.w*.43);
        vec4 mv=viewMatrix*vec4(pos,1.);
        vec2 dir=normalize((mat3(viewMatrix)*fall).xy+vec2(.0001));
        vec2 size=mix(vec2(.016,.37),vec2(.047+.033*seed.z),flake);
        mv.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*(position.xy*size);
        shape=position.xy*2.;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float flake,daylight;
      varying vec2 shape;
      varying float fade;
      void main(){
        float alpha=1.-smoothstep(.14,1.,length(shape));
        gl_FragColor=vec4(mix(vec3(.4,.57,.82),vec3(.89,.94,1.),daylight),
          fade*alpha*mix(.54,.96,flake));
        #include <colorspace_fragment>
      }`
  });
  const field=new T.Mesh(g,material);
  field.frustumCulled=false;field.renderOrder=8;field.visible=false;
  return field;
}

export function atmosphere(scene){
  const u={solar:{value:new T.Vector3()},haze:{value:scene.fog.color},cloud:{value:0},gold:{value:0},
    daylight:{value:1},drift:{value:new T.Vector2()},seconds:{value:0},flake:{value:0},breeze:{value:new T.Vector2()}};
  const dome=new T.Mesh(new T.SphereGeometry(1300,48,32),new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,depthWrite:false,fog:false,vertexShader:skyVertex,fragmentShader:skyFragment
  }));
  dome.frustumCulled=false;dome.renderOrder=1000;
  const drops=precipitation(u);
  scene.add(dome,drops);
  let last=0;
  function update(sun,sky,day,warm){
    u.solar.value.set(sun.east,sun.up,sun.south);
    // Atmospheric refraction lifts the visible disc just above the geometric horizon.
    u.solar.value.y+=.010*(1-T.MathUtils.smoothstep(sun.elevation,0,8));
    u.solar.value.normalize();
    u.cloud.value=sky.clouds;u.daylight.value=day;u.gold.value=warm;
    u.flake.value=sky.snow?1:0;
    u.breeze.value.set(sky.dx,sky.dz).clampLength(0,8).multiplyScalar(sky.snow?.68:.47);
    drops.visible=sky.snow+sky.rain>0;
    drops.geometry.instanceCount=Math.round(7200*(sky.snow+sky.rain));
  }
  function move(position,time){
    dome.position.copy(position);
    const dt=Math.max(0,Math.min(1,time-last));
    last=time;
    u.seconds.value+=dt;
    u.drift.value.addScaledVector(u.breeze.value,dt*.003);
  }
  return {update,move};
}
