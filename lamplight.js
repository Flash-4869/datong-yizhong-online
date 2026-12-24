import * as T from './three.js';

// Only emit around real light fittings. The small lights at the west avenue
// and the two larger ones flanking the teaching stairs are independent of
// the optional screen-space glow and still disappear behind solid objects.
export function lamps(scene){
  const bulbs=[];
  for(let i=-3;i<=3;i++){
    for(const side of [-1,1])bulbs.push([-90.55,5.793,7+25*i+.432*side,2.38]);
  }
  for(const side of [-1,1])bulbs.push([-13.15+13.15*side,5.68,78.80,3.48]);
  const power={value:0},mist={value:0};
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{power,mist},
    vertexShader:`
      varying vec2 point;
      varying float intensity;
      uniform float mist;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float range=length(center.xyz);
        intensity=smoothstep(.28,1.8,range)*(1.-smoothstep(55.,105.,range));
        // Offset the halo a little to keep it on the lens side of the housing.
        center.xyz-=normalize(center.xyz)*.30;
        point=uv*2.-1.;
        center.xy+=position.xy*instanceMatrix[0].x*(1.+mist*.81);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 point;
      varying float intensity;
      uniform float power,mist;
      void main(){
        float r=length(point);
        float veil=.123*exp(-5.2*r)*(1.+mist*.88);
        float core=1.05*exp(-190.*r*r)+.33*exp(-22.*r);
        vec3 colour=vec3(1.,.61,.246)*veil+vec3(1.,.802,.49)*core;
        gl_FragColor=vec4(colour*intensity*power*(1.-smoothstep(.74,1.,r)),1.);
      }`
  });
  const glow=new T.InstancedMesh(new T.PlaneGeometry(),mat,bulbs.length);
  bulbs.forEach(([x,y,z,d],i)=>glow.setMatrixAt(i,new T.Matrix4().makeScale(d,d,d).setPosition(x,y,z)));
  glow.renderOrder=6;glow.name='校道与门廊 · 灯光';
  scene.add(glow);
  return (k,sky)=>{
    glow.visible=k>.002;
    power.value=k;
    mist.value=Math.max(sky.fog?1:0,sky.rain||0,sky.snow||0);
  };
}
