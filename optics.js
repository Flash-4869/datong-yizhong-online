// First-person camera only. Keep depth, light and reflections in linear space.
// Neither the miniature nor the hands are fed through this pass.
import * as T from './three.js';
import {depthChecks} from './ground-visibility.js?v=42';

const vertexShader=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }
`;

// Extract lit windows and the solar disc at quarter size, then spread the
// light with two separable kernels. The alpha channel tracks visible sky.
const highlights=`
  varying vec2 st;
  uniform sampler2D frame,depth;
  uniform vec2 pixel;
  uniform float night;
  void main(){
    vec3 light=vec3(0.);
    float sky=0.;
    for(int i=0;i<4;i++){
      vec2 p=st+(vec2(i%2,i/2)-.5)*pixel*2.;
      vec3 rgb=texture2D(frame,p).rgb;
      float value=max(rgb.g,max(rgb.r,rgb.b));
      light+=min(rgb,vec3(4.))*smoothstep(.73-night*.54,1.6-night*.78,value);
      sky+=step(.99998,texture2D(depth,p).r);
    }
    gl_FragColor=.25*vec4(light,sky);
  }
`;
const blur=`
  varying vec2 st;
  uniform sampler2D layer;
  uniform vec2 stepSize;
  void main(){
    vec4 sum=texture2D(layer,st)*.227027;
    for(int i=-1;i<=1;i+=2){
      sum+=.316216*texture2D(layer,st+float(i)*stepSize*1.384615);
      sum+=.070270*texture2D(layer,st+float(i)*stepSize*3.230769);
    }
    gl_FragColor=sum;
  }
`;

const compose=`
  #include <common>
  #include <dithering_pars_fragment>
  varying vec2 st;
  uniform sampler2D frame,depth,glow;
  uniform vec2 pixel,planes,frustum;
  uniform float day,night,gold,strength;
  uniform vec2 solar;
  float zAt(vec2 uv){
    return planes.x/(1.-planes.y*texture2D(depth,uv).r);
  }
  vec3 point(vec2 uv){
    return vec3((uv*2.-1.)*frustum,-1.)*zAt(uv);
  }

  // A metric sampling radius prevents a distant facade darkening the foreground.
  // Reconstruct the tangent plane from the less discontinuous depth neighbours.
  float cavity(vec3 p){
    float z=-p.z;
    if(z>73.)return 0.;
    vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
    vec3 l=p-point(st-dx),r=point(st+dx)-p;
    vec3 b=p-point(st-dy),t=point(st+dy)-p;
    vec3 n=cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t);
    n*=inversesqrt(max(1.e-15,dot(n,n)));
    float radius=min(.88,.34+z*.019);
    vec2 span=.5*min(radius/z,.15)/frustum;
    float sum=0.;
    float angle=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec2 dir=vec2(cos(angle),sin(angle));
    for(int j=0;j<SAMPLES_AO;j++){
      float u=(float(j)+.75)/float(SAMPLES_AO);
      vec2 q=st+dir*(span*u*u+pixel*1.37);
      vec3 delta=point(q)-p;
      float d2=dot(delta,delta);
      float h=max(0.,dot(n,delta)*inversesqrt(d2+.00006)-.095);
      sum+=h*max(0.,1.-d2/(radius*radius));
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    return min(.55,sum*(2.36/float(SAMPLES_AO)))*(1.-smoothstep(46.,73.,z));
  }
  float luma(vec3 c){return sqrt(max(0.,dot(c,vec3(.25,.64,.11))));}
  // Filter high contrast edges along their direction. Keep stone and leaf
  // detail unfiltered away from silhouettes.
  vec3 edge(vec3 c){
    vec2 q=pixel*.65;
    float a=luma(texture2D(frame,st-q).rgb);
    float b=luma(texture2D(frame,st+vec2(q.x,-q.y)).rgb);
    float d=luma(texture2D(frame,st+vec2(-q.x,q.y)).rgb);
    float e=luma(texture2D(frame,st+q).rgb);
    float lo=min(min(a,b),min(d,e)),hi=max(max(a,b),max(d,e));
    if(hi-lo<.045+.092*hi)return c;
    vec2 slope=vec2(a+b-d-e,b+e-a-d);
    vec2 axis=pixel*slope/max(.08,max(abs(slope.x),abs(slope.y)));
    vec3 nearPair=.5*(texture2D(frame,st+axis*.46).rgb+texture2D(frame,st-axis*.46).rgb);
    vec3 farPair=.5*(texture2D(frame,st+axis*1.35).rgb+texture2D(frame,st-axis*1.35).rgb);
    float v=luma(farPair);
    return mix(c,mix(nearPair,farPair,v<lo||v>hi?0.:.32),.71);
  }
  void main(){
    vec3 p=point(st);
    vec3 c=edge(texture2D(frame,st).rgb);
    float occ=cavity(p);
    c*=1.-occ*vec3(1.,.968,.906);
    vec4 air=texture2D(glow,st);
    c+=air.rgb*(.102+night*.40+.132*gold);
    // Integrate visible sky between the fragment and sun. Buildings, branches
    // and window frames interrupt the shafts without a second set of casters.
    if(strength>.001){
      vec2 path=solar-st;
      float scatter=0.;
      for(int j=0;j<14;j++){
        vec2 q=st+path*(float(j)+.45)/14.;
        scatter+=texture2D(glow,q).a;
      }
      float angle=length(path*frustum)*2.;
      float light=strength*(scatter/14.)*exp(-angle*3.5);
      c+=light*mix(vec3(.52,.59,.66),vec3(1.,.53,.19),gold)*(.55+.45*air.a);
    }
    // Retain low-level warm spill in a dark courtyard and cool sky fill at noon.
    float y=dot(c,vec3(.25,.66,.09));
    c=mix(vec3(y),c,.98+.035*day);
    c*=mix(vec3(1.03,1.035,1.04),vec3(1.022,1.,.971),day);
    c+=vec3(.005,.008,.014)*(1.-smoothstep(.01,.29,y))*(.66+.34*day);
    vec2 corner=st-.5;
    c*=1.027-.32*dot(corner,corner);
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <dithering_fragment>
  }
`;

export function mirrorState(){
  return {waterView:{value:null},waterMatrix:{value:new T.Matrix4()},
    waterTime:{value:0},waterRain:{value:0},waterReady:{value:0}};
}

// Reflect the eye in the paving and make the ground the near plane. Merely
// flipping the final image would reflect the wrong windows and miss the roof.
export function reflectedCamera(camera,other,matrix){
  const line=.045;
  other.copy(camera);
  const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const look=camera.getWorldDirection(new T.Vector3());
  other.position.y=2*line-camera.position.y;
  up.y*=-1;look.y*=-1;
  other.up.copy(up);
  other.lookAt(look.add(other.position));
  other.updateMatrixWorld();
  const clip=new T.Plane(new T.Vector3(0,1,0),-.105).applyMatrix4(other.matrixWorldInverse);
  const v=new T.Vector4(...clip.normal.toArray(),clip.constant);
  const q=new T.Vector4(Math.sign(v.x)||1,Math.sign(v.y)||1,1,1).applyMatrix4(other.projectionMatrixInverse);
  const denom=v.dot(q);
  if(denom<.05)return false;
  v.multiplyScalar(2/denom);
  const e=other.projectionMatrix.elements;
  e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;
  other.projectionMatrixInverse.copy(other.projectionMatrix).invert();
  matrix.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse);
  return true;
}

export function cameraPass(renderer,lightweight,water,tracks=[]){
  const depth=depthChecks(renderer,tracks);
  const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
  const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer
  });
  const view=target(true),light=target(),soft=target(),reflected=target(true);
  view.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,2),other=new T.PerspectiveCamera();
  const u={frame:{value:view.texture},depth:{value:view.depthTexture},glow:{value:light.texture},
    pixel:{value:new T.Vector2()},planes:{value:new T.Vector2()},frustum:{value:new T.Vector2()},
    solar:{value:new T.Vector2()},day:{value:1},gold:{value:0},night:{value:0},strength:{value:0}};
  const blurU={layer:{value:null},stepSize:{value:new T.Vector2()}};
  const pass=(fragmentShader,uniforms=u,toneMapped=false)=>new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,depthWrite:false,depthTest:false,toneMapped,
    dithering:toneMapped,blending:T.NoBlending,defines:{SAMPLES_AO:lightweight?8:14}
  });
  const extract=pass(highlights),blurMat=pass(blur,blurU),output=pass(compose,u,true);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),extract);
  quad.frustumCulled=false;
  const sun=new T.Vector3(),eye=new T.Vector3();
  function draw(to,material){
    renderer.setRenderTarget(to);
    quad.material=material;
    renderer.render(quad,screen);
  }
  const smooth=T.MathUtils.smoothstep;
  return (scene,camera,climate,time,width,height,inside=false)=>{
    const {sun:position,sky}=climate;
    const {east,up,south,elevation}=position;
    const w=Math.ceil(width/4),h=Math.ceil(height/4);
    view.setSize(width,height);light.setSize(w,h);soft.setSize(w,h);
    const wet=Math.max(sky.rain||0,sky.cover?.wet||0,sky.cover?.wetShade||0);
    camera.updateMatrixWorld();
    const paving=depth?.start(camera,water&&wet>.025&&inside)??true;
    if(water){
      water.waterTime.value=time;
      water.waterRain.value=sky.rain||0;
      water.waterReady.value=0;
      water.waterView.value=null;
      if(wet>.025&&paving&&reflectedCamera(camera,other,water.waterMatrix.value)){
        const scale=lightweight?.38:.56;
        reflected.setSize(Math.ceil(width*scale),Math.ceil(height*scale));
        renderer.setRenderTarget(reflected);
        renderer.render(scene,other);
        water.waterView.value=reflected.texture;
        water.waterReady.value=1;
      }
    }
    const day=smooth(elevation,-8,7);
    const gold=smooth(elevation,-7,0)*(1-smooth(elevation,1,20))*(1-sky.clouds*.91);
    u.day.value=day;u.gold.value=gold;u.night.value=1-smooth(elevation,-4,5);
    u.pixel.value.set(1/width,1/height);
    u.planes.value.set(camera.near,1-camera.near/camera.far);
    u.frustum.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    sun.set(east,up+.01,south);
    const facing=sun.dot(camera.getWorldDirection(eye));
    sun.multiplyScalar(500).add(camera.position).project(camera);
    u.solar.value.set(sun.x*.5+.5,sun.y*.5+.5);
    u.strength.value=(.27+gold*.58)*smooth(elevation,-1,4)*smooth(facing,.36,.82)
      *(1-smooth(Math.max(Math.abs(sun.x),Math.abs(sun.y)),.98,1.43))*(1-sky.clouds);
    renderer.setRenderTarget(view);
    const check=depth?.mask(camera);
    try{renderer.render(scene,camera)}
    finally{depth?.restore()}
    if(check)depth.test(camera);
    draw(light,extract);
    blurU.layer.value=light.texture;blurU.stepSize.value.set(1.5/w,0);
    draw(soft,blurMat);
    blurU.layer.value=soft.texture;blurU.stepSize.value.set(0,1.5/h);
    draw(light,blurMat);
    draw(null,output);
  };
}
