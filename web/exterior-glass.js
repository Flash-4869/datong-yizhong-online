import {centre,outerRadius,rotunda,library} from './buildings/library.js?v=46';
// The clear windows in occupied rooms need both the view through the pane
// and a reflection. Use the existing three campus probes from outdoors only.
// Inside a classroom the original live mirror remains in control.
const reflection=`
  uniform sampler2D streetProbe;
  uniform vec4 streetLight; // daylight, warmth, wetness, plant dryness
  varying vec3 streetPoint;
  void streetGlass(inout vec3 light,inout float alpha,vec3 viewNormal){
    vec3 p=streetPoint;
    vec3 eye=normalize(p-cameraPosition);
    vec3 n=inverseTransformDirection(viewNormal,viewMatrix);
    float band=0.;
    #ifdef SOUTH_GLASS
      float stepOut=1.91*floor((abs(p.x+13.15)-14.15)/9.41);
      if(abs(p.z-68.871-stepOut)>.024||eye.z>0.||abs(n.z)<.95)return;
    #elif defined(HALL_GLASS)
      // The stair windows and entry doors share this glass material.
      // Restrict the exterior reflection to the two new south-facing rows.
      if(eye.z>0.||abs(n.z)<.95||p.y<12.9||abs(p.x+13.15)>9.12||
        abs(p.z-(p.y<16.?57.55:67.26))>.012)return;
    #elif defined(LIBRARY_GLASS)
      vec2 radial=p.xz-vec2(${centre.x.toFixed(4)},${centre.z.toFixed(4)});
      bool drum=abs(length(radial)-(${outerRadius(rotunda.datum).toFixed(5)}+${rotunda.flare}*(p.y-${rotunda.datum})))<.15;
      bool entrance=abs(p.x-(${library.x.toFixed(4)}))<.02&&p.z<114.1;
      if(drum?dot(radial,eye.xz)>0.:(!entrance||eye.x>0.))return;
      band=2.;
    #elif defined(BOSHI_GLASS)
      if(abs(p.z+46.48)>.013||eye.z>0.)return;
      band=1.;
    #else
      // The clear panes of the southern link face east and west.
      if(abs(p.z-43.402)>7.24||abs(abs(p.x+13.15)-9.77)>.01||
        (p.x+13.15)*eye.x>0.)return;
    #endif
    float cosEye=clamp(abs(dot(eye,n)),0.,1.);
    float fresnel=pow(1.-cosEye,3.);
    vec3 bounce=reflect(eye,n);
    float u=p.x+p.z;
    float fit=sin(floor(u*1.09)*87.+floor(p.y*.91)*5.77);
    bounce.y+=.005*fit+.004*sin(4.4*u);
    vec2 uv=vec2(.5+atan(bounce.x,-bounce.z)/6.2831853,
      (.5-asin(clamp(bounce.y,-.998,.998))*.3183099+band)/3.);
    vec3 image=texture2D(streetProbe,uv,.12).rgb;
    float tree=smoothstep(.01,.055,image.g-max(image.r,image.b));
    image=mix(image,vec3(1.1,.84,.55)*image.g,tree*streetLight.w);
    image*=mix(vec3(.85,.99,1.1),vec3(1.09,.69,.53),streetLight.y);
    float sky=smoothstep(.16,.65,bounce.y);
    image=mix(image,vec3(.135,.306,.57),sky*.42);
    light=mix(light,image*(streetLight.x+.025),.65+.31*fresnel);
    alpha=min(.78,alpha+.119+.36*fresnel+.027*fit+.11*streetLight.z);
  }
`;

export function coatGlass(mesh,probe,light){
  const m=mesh.material;
  if(!m?.transparent||!probe||m.defines?.STREET_GLASS)return;
  const zone=mesh.userData.zone;
  if(m.defines?.ROOM_GLASS){
    if(!m.defines.SOUTH_GLASS&&zone!=='library'&&zone!=='boshi'&&zone!=='passage')return;
  }else if(!m.userData.linkPane)return;
  m.defines={...m.defines,STREET_GLASS:1};
  if(zone==='library')m.defines.LIBRARY_GLASS=1;
  if(zone==='boshi')m.defines.BOSHI_GLASS=1;
  if(zone==='passage')m.defines.HALL_GLASS=1;
  const base=m.onBeforeCompile;
  m.onBeforeCompile=function(shader,renderer){
    base.call(this,shader,renderer);
    Object.assign(shader.uniforms,{streetProbe:{value:probe},streetLight:light});
    shader.vertexShader='varying vec3 streetPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 localPane=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        localPane=instanceMatrix*localPane;
      #endif
      streetPoint=(modelMatrix*localPane).xyz;
      #include <project_vertex>`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+reflection)
      .replace('#include <opaque_fragment>',`
        streetGlass(outgoingLight,diffuseColor.a,normal);
        #include <opaque_fragment>`);
  };
}
