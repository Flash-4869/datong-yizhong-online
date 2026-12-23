// Low windrows at the raised kerbs. They sit on the same metre grid as
// landscape.js and recede with the neighbouring snow, including in shade.
import * as T from './three.js';
import {beds,outline} from './layout.js?v=11';
import {snowField,snowShader} from './snow-cover.js?v=20';

export function snowbanks(root,exposure){
  const field=snowField(exposure);
  const g=new T.BufferGeometry(),xyz=[],indices=[];
  // Distance from the middle of the kerb and height relative to the lawn.
  const profile=[[-.39,-.015],[-.29,.025],[-.19,.065],[-.08,.102],[.025,.108],[.114,.085],[.155,.046],[.178,-.076]];
  const count=profile.length;
  for(const bed of beds){
    const path=outline(bed,.36);
    for(let j=0;j<path.length;j++){
      const [x,z]=path[j],[u,v]=path[(j+1)%path.length];
      const len=Math.hypot(u-x,v-z);
      const nx=(v-z)/len,nz=(x-u)/len;
      const steps=Math.ceil(len/.36);
      for(let i=0;i<=steps;i++){
        const a=x+(u-x)*i/steps,b=z+(v-z)*i/steps;
        const bump=.012*Math.sin(a*5.6+b*3.3)+.014*Math.sin(a*1.5-b*2.4)+.006*Math.sin(a*11+b*8);
        const base=xyz.length/3;
        for(const [k,[offset,h]] of profile.entries()){
          const d=offset*(1+bump*3.);
          xyz.push(a+nx*d,.108+h+(h>0?bump:0),b+nz*d);
          if(!i||!k)continue;
          const q=base+k;
          indices.push(q-count-1,q-1,q,q-count-1,q,q-count);
        }
      }
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(indices);g.computeVertexNormals();
  const material=new T.MeshLambertMaterial({color:0xe2ecf7,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,field.uniforms);
    shader.vertexShader='varying vec3 bankPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bankPos=position;
    `);
    shader.fragmentShader='varying vec3 bankPos;\n'+snowShader+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 driftLayer=snowAt(bankPos);
        if(driftLayer.x<.18+2.6*max(0.,bankPos.y-.12))discard;
        diffuseColor.rgb*=.86+.12*driftLayer.z;
      `);
  };
  const mesh=new T.Mesh(g,material);
  mesh.receiveShadow=true;mesh.visible=false;
  root.add(mesh);
  return sky=>{
    const c=sky.cover;
    mesh.visible=!!c&&Math.max(c.roadShade,c.grassShade)>.15;
    if(!mesh.visible)return;
    field.update(sky);
    mesh.position.y=-.119*(1-Math.max(c.grass,c.road,c.grassShade*.78));
  };
}
