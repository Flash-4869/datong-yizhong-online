// Snow coverage and meltwater share a world-space mask in both 3D views.
// R = winter sun exposure, G = open to precipitation, B = grass or turf.
import * as T from './three.js';

let map;
export function exposureMap(){
  if(!map)map=new T.TextureLoader().loadAsync('./tex/snow-exposure.png').then(t=>{
    t.flipY=false;
    return t;
  }).catch(()=>{
    // Missing map must not block the campus. Retain the explicit roof masks.
    const field=new T.DataTexture(new Uint8Array([176,255,0,255]),1,1);
    field.needsUpdate=true;
    return field;
  });
  return map;
}

export function snowField(exposure){
  const uniforms={winterField:{value:exposure},snowRoad:{value:new T.Vector2()},
    snowLawn:{value:new T.Vector2()},snowWater:{value:new T.Vector2()},snowEnabled:{value:0}};
  function update(sky){
    const c=sky.cover;
    const rain=sky.rain||0;
    uniforms.snowRoad.value.set(c?.road||0,c?.roadShade||0);
    uniforms.snowLawn.value.set(c?.grass||0,c?.grassShade||0);
    uniforms.snowWater.value.set(Math.max(c?.wet||0,rain),Math.max(c?.wetShade||0,rain));
    uniforms.snowEnabled.value=[uniforms.snowRoad,uniforms.snowLawn,uniforms.snowWater]
      .some(u=>u.value.lengthSq()>.00001)?1:0;
  }
  return {uniforms,update};
}

export const snowShader=`
  uniform sampler2D winterField;
  uniform vec2 snowRoad,snowLawn,snowWater;
  uniform float snowEnabled;
  float snowHash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1099,.1137,.0997));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float snowNoise(vec2 p){
    vec2 cell=floor(p),t=fract(p);
    t=t*t*(3.-2.*t);
    return mix(mix(snowHash(cell),snowHash(cell+vec2(1.,0.)),t.x),
               mix(snowHash(cell+vec2(0.,1.)),snowHash(cell+1.),t.x),t.y);
  }
  // Fixed grain makes snowbanks recede in place rather than flicker on refresh.
  // Channels are snow, meltwater and a small-scale surface variation.
  vec3 snowAt(vec3 pos){
    vec2 g=pos.xz;
    vec3 field=texture2D(winterField,g/384.+.5).rgb;
    float openAir=mix(field.g,1.,smoothstep(.7,2.3,pos.y));
    if(abs(g.x+15.85)<22.6 && abs(g.y-140.15)<4.3 && pos.y<10.)openAir=0.;
    if(abs(g.x+8.4)<33.1 && abs(g.y+147.44)<11.3 && pos.y<3.8)openAir=0.;
    if(abs(g.x+13.15)<10.6 && g.y<67.6 && g.y>50. && pos.y<16.)openAir=0.;
    if(openAir<.01)return vec3(0.);
    // The new brick footway replaces part of the lawn in the old bake.
    #ifdef PAVED_SURFACE
      float lawn=0.;
    #else
      float lawn=smoothstep(.33,.66,field.b);
    #endif
    float shade=1.-smoothstep(.08,.88,field.r);
    vec2 stock=mix(snowRoad,snowLawn,lawn);
    float cover=mix(stock.x,stock.y,shade);
    float water=mix(snowWater.x,snowWater.y,shade);
    float drift=snowNoise(g*.54),grain=snowNoise(g*27.6);
    float banks=.49*drift+.27*snowNoise(g*1.77)+.16*snowNoise(g*6.1)+.08*grain;
    // Dark stone warms first. A few remaining banks linger along the kerb.
    float edge=abs(texture2D(winterField,(g+vec2(.21,.31))/384.+.5).b-
                   texture2D(winterField,(g-vec2(.21,.31))/384.+.5).b);
    float depth=cover-.54+(banks-.45)*1.68+.12*edge;
    float snow=smoothstep(-.095,.11,depth)*smoothstep(.0,.14,cover)*openAir;
    float wet=sqrt(water)*openAir*(1.-.79*lawn)*(.48+.52*smoothstep(.24,.72,banks));
    return vec3(snow,wet,grain);
  }
`;

// The miniature keeps the painted paths and markings under a softened snow
// layer. Updating uniforms avoids repainting both large canvases every minute.
export function snowOnPaper(material,field){
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,field.uniforms);
    shader.vertexShader='varying vec3 snowPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      snowPos=(modelMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader='varying vec3 snowPos;\n'+snowShader+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(snowEnabled>.5){
          vec3 layer=snowAt(snowPos);
          diffuseColor.rgb*=1.-.24*layer.y;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.895,.97),layer.x*.81);
        }
      `);
  };
}
