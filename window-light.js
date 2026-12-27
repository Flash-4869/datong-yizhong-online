import * as T from './three.js';

// Mirror the eye in the south window. Objects in front of the outside glass
// are rejected by an oblique near plane, even for an oblique first-person view.
export function mirrorEye(eye,plane,other,project){
  other.copy(eye);
  other.position.z=plane*2-eye.position.z;
  const look=eye.getWorldDirection(new T.Vector3());
  look.z*=-1;
  other.up.set(0,1,0).applyQuaternion(eye.quaternion);
  other.up.z*=-1;
  other.lookAt(look.add(other.position));
  other.updateMatrixWorld();
  const near=new T.Plane(new T.Vector3(0,0,-1),plane-.026).applyMatrix4(other.matrixWorldInverse);
  const v=new T.Vector4(...near.normal.toArray(),near.constant);
  const q=new T.Vector4(Math.sign(v.x)||1,Math.sign(v.y)||1,1,1).applyMatrix4(other.projectionMatrixInverse);
  if(v.dot(q)<.05)return false;
  v.multiplyScalar(2/v.dot(q));
  const e=other.projectionMatrix.elements;
  e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;
  other.projectionMatrixInverse.copy(other.projectionMatrix).invert();
  project.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse);
  return true;
}

export function classroomMirror(){
  const project={value:new T.Matrix4()},map={value:null},plane={value:-500};
  const view=new T.PerspectiveCamera(),clip=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Box3();
  const roomScene=new T.Scene();
  const hemi=new T.HemisphereLight(0xc3daff,0xe3ccab,.45);
  roomScene.add(hemi);
  // Use the current classroom's original draw batches, never a panorama.
  roomScene.matrixWorldAutoUpdate=false;
  const mirror=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
  const clock={value:0};
  function capture(renderer,eye,room,actors,time,width,height){
    plane.value=-500;
    map.value=null;
    clock.value=time;
    if(!room)return;
    const {group}=room;
    const floor=group.position.y,z=group.position.z+68.871,x=group.position.x;
    if(eye.position.z>=z-.04)return;
    eye.updateMatrixWorld();
    clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    bounds.min.set(x+1.55,floor+.53,z-.02);
    bounds.max.set(x+9.86,floor+2.61,z+.02);
    if(!frustum.intersectsBox(bounds)||!mirrorEye(eye,z,view,project.value))return;
    const scale=Math.min(.51,740/Math.max(width,height));
    mirror.setSize(Math.max(2,Math.round(width*scale)),Math.max(2,Math.round(height*scale)));
    group.updateWorldMatrix(true,true);
    roomScene.children.push(group);
    if(actors){
      actors.updateWorldMatrix(true,true);
      roomScene.children.push(actors);
    }
    const old=renderer.getRenderTarget(),pending=renderer.shadowMap.needsUpdate;
    try{
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(mirror);
      renderer.render(roomScene,view);
    }finally{
      roomScene.children.length=1;
      renderer.setRenderTarget(old);
      renderer.shadowMap.needsUpdate=pending;
    }
    map.value=mirror.texture;
    plane.value=z;
  }
  return {project,map,plane,clock,capture};
}

export function glaze(material,sky,power,mirror){
  material.forceSinglePass=true;
  material.defines={...material.defines,ROOM_GLASS:1};
  if(mirror)material.defines.SOUTH_GLASS=1;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{paneWeather:sky,panePower:power});
    if(mirror)Object.assign(shader.uniforms,{
      glazedWall:mirror.plane,windowMap:mirror.map,windowMatrix:mirror.project,paneTime:mirror.clock
    });
    shader.vertexShader='varying vec3 vPane,vPaneCut;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 pane=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        pane=instanceMatrix*pane;
      #endif
      vPane=(modelMatrix*pane).xyz;
      vPaneCut=position;
      #include <project_vertex>`);
    shader.fragmentShader=`
      varying vec3 vPane,vPaneCut;
      uniform vec3 paneWeather,panePower;
      #ifdef SOUTH_GLASS
        uniform float glazedWall,paneTime;
        uniform sampler2D windowMap;
        uniform mat4 windowMatrix;
      #endif
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float angle=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
      float rim=smoothstep(.382,.499,abs(vPaneCut.y));
      diffuseColor.a=.065+.145*angle+.03*rim;
      outgoingLight*=.62;
      #ifdef SOUTH_GLASS
        if(abs(vPane.z-glazedWall)<.013){
          vec4 pos=windowMatrix*vec4(vPane,1.);
          vec2 sampleUv=pos.xy/max(.0001,pos.w)*.5+.5;
          float visible=1.-smoothstep(.476,.50,max(abs(sampleUv.x-.5),abs(sampleUv.y-.5)));
          float film=smoothstep(.26,.504,max(abs(vPaneCut.x),abs(vPaneCut.y)));
          float frost=film*max(paneWeather.z,0.);
          float rain=max(-paneWeather.z,0.);
          vec2 streak=vPane.xy*vec2(64.,19.);
          float fall=sin(floor(streak.x)*219.49);
          streak.y+=paneTime*(.19+.12*fall)+fall*18.;
          float drop=1.-smoothstep(.08,.25,length((fract(streak)-.5)*vec2(1.,2.93)));
          float condensation=frost*(.75+.25*sin(vPane.y*273.+vPane.x*319.));
          float bead=rain*drop*step(.12,fall);
          vec3 image=texture2D(windowMap,sampleUv+vec2(bead*.004,0.)).rgb;
          float reflected=visible*(.25+.47*(1.-paneWeather.x));
          outgoingLight=mix(outgoingLight,image*vec3(.94,.98,1.03),reflected);
          outgoingLight+=vec3(.21,.28,.32)*(condensation+bead)*(.4+paneWeather.x);
          diffuseColor.a+=reflected*(.065+.29*panePower.x+.08*angle)+condensation*.23+bead*.25;
        }
      #endif
      #include <opaque_fragment>`);
  };
}
