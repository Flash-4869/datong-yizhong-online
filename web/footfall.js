// Project the animated joints on the walking surface. One translucent quad
// per student, without rebuilding the whole campus shadow map every step.
import * as T from './three.js';

export function footfall(){
  const people=[];
  function track(actor,head,hips,limbs){
    people.push({actor,head,hips,limbs});
  }
  function install(group){
    const count=people.length;
    const g=new T.PlaneGeometry();
    const names=['spine','armsL','armsR','legL','legR','calfL','calfR'];
    const segments=names.map(name=>{
      const attr=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
      attr.setUsage(T.DynamicDrawUsage);
      g.setAttribute(name,attr);
      return attr;
    });
    const varyings=names.map(n=>'varying vec4 v'+n+';').join('\n');
    const strength={value:0};
    const shader=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{strength},
      vertexShader:`
        varying vec2 pt;
        ${names.map(n=>'attribute vec4 '+n+';').join('\n')}
        ${varyings}
        void main(){
          ${names.map(n=>'v'+n+'='+n+';').join('\n')}
          vec4 p=instanceMatrix*vec4(position.x,0.,-position.y,1.);
          pt=p.xz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 pt;
        ${varyings}
        uniform float strength;
        float limb(vec4 segment,float radius,float blur){
          vec2 v=segment.zw-segment.xy;
          float u=clamp(dot(pt-segment.xy,v)/max(.00001,dot(v,v)),0.,1.);
          return 1.-smoothstep(radius-blur,radius+blur,length(pt-segment.xy-u*v));
        }
        void main(){
          float d=limb(vspine,.181,.101);
          d=max(d,.79*max(limb(varmsL,.071,.057),limb(varmsR,.071,.057)));
          d=max(d,max(limb(vlegL,.093,.056),limb(vlegR,.093,.056)));
          d=max(d,max(limb(vcalfL,.075,.035),limb(vcalfR,.075,.035)));
          gl_FragColor=vec4(.012,.025,.058,strength*d);
          #include <colorspace_fragment>
        }`
    });
    const mesh=new T.InstancedMesh(g,shader,count);
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    const projected=new T.Vector3(),box=new T.Box3(),matrix=new T.Matrix4();
    return (sun,visible=count)=>{
      mesh.count=visible;
      mesh.visible=sun.intensity>.04;
      if(!mesh.visible)return;
      const dir=sun.position,denom=Math.max(dir.y,115);
      const dx=-dir.x/denom,dz=-dir.z/denom;
      strength.value=Math.min(.38,sun.intensity*.116);
      for(let i=0;i<visible;i++){
        const {actor,head,hips,limbs}=people[i];
        const ground=actor.position.y;
        box.makeEmpty();
        function joint(node,y=0,z=0){
          projected.set(0,y,z).applyMatrix4(node.matrixWorld);
          projected.x+=dx*(projected.y-ground);
          projected.z+=dz*(projected.y-ground);
          box.expandByPoint(projected);
          return [projected.x,projected.z];
        }
        const center=joint(hips);
        segments[0].setXYZW(i,...center,...joint(head,.145));
        for(const [j,{shoulder,elbow,knee,ankle,hand}] of limbs.entries()){
          const bend=joint(knee);
          segments[1+j].setXYZW(i,...joint(shoulder),...(hand?joint(hand):joint(elbow,-.27)));
          segments[3+j].setXYZW(i,...center,...bend);
          segments[5+j].setXYZW(i,...bend,...joint(ankle,-.075,.12));
        }
        const {min,max}=box;
        matrix.makeScale(max.x-min.x+.66,1,max.z-min.z+.66)
          .setPosition((max.x+min.x)/2,ground+.009,(max.z+min.z)/2);
        mesh.setMatrixAt(i,matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
      for(const attr of segments)attr.needsUpdate=true;
    };
  }
  return {track,install};
}
