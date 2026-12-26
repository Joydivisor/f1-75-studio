import * as T from 'three'
import records from './wind-flow.bin'

// One mesh, one draw, two velocity fields. Coordinates are metres in car
// space and the x stations are 20 mm apart. The index buffer has one range
// per lesson and a union range for the short crossfade between lessons.
const modes=['all','front','side','floor','rear']
const blend=modes.length
function ribbons(mobile){
  const data=new Uint16Array(records.buffer,records.byteOffset,records.byteLength/2)
  if(data[0]!==0xf176)throw Error('Invalid wind data')
  const paths=[],ranges=Array.from({length:blend+1},()=>({start:0,count:0,at:0}))
  let vertices=0,indices=0,i=2
  for(let k=0;k<data[1];k++){
    const n=data[i++],x=(data[i++]-500)*.01
    const gains=Array.from(data.subarray(i,i+5),q=>q*.001)
    i+=5
    const mark=data[i++]
    if(!mobile||Math.max(...gains)>=.48){
      const active=[ranges[blend]]
      for(let m=0;m<blend;m++)if(gains[m])active.push(ranges[m])
      paths.push({k,n,x,gains,mark,active,start:i})
      vertices+=4*n
      for(const r of active)r.count+=12*(n-1)
    }
    i+=6*n
  }
  if(i!==data.length)throw Error('Invalid wind buffer size')
  for(const r of ranges){r.at=r.start=indices;indices+=r.count}
  const g=new T.BufferGeometry()
  function attribute(name,width){
    const a=new Float32Array(vertices*width)
    g.setAttribute(name,new T.BufferAttribute(a,width))
    return a
  }
  const positions=attribute('position',3),end=attribute('wingPosition',2)
  const tangent=attribute('slope',4),track=attribute('transit',4)
  const weights=attribute('visibility',4),stream=attribute('stream',4),speed=attribute('flowSpeed',2)
  const ix=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
  let v=0
  // Draw reference lines before the accented bands so they do not cover
  // the coloured slot in a nearly side-on projection.
  paths.sort((a,b)=>a.mark-b.mark)
  for(const {k,n,x,gains,mark,active,start} of paths)for(const side of [-1,1]){
    const seed=((k+1)*.61803398875+(side===1?.34164:0))%1
    const fadeIn=Math.min(n*.21,x< -3.55?53:32)
    const fadeOut=mark===4?4:Math.min(n*.20,x+(n-1)*.02>3.7?57:32)
    for(let j=0;j<n;j++){
      const p=start+j*6
      const f=Math.min(1,j/fadeIn,(n-1-j)/fadeOut)
      const a=j?p-6:p,b=j===n-1?p:p+6,span=(b-a)/6
      for(let t=-1;t<=1;t+=2){
        positions[v*3]=x+.02*j
        positions[v*3+1]=data[p]*.0001
        positions[v*3+2]=data[p+1]*side*.0001
        end[v*2]=data[p+2]*.0001
        end[v*2+1]=data[p+3]*side*.0001
        for(let q=0;q<4;q++){
          tangent[v*4+q]=(data[b+q]-data[a+q])*(q%2?side:1)*.005/span
          weights[v*4+q]=gains[q+1]
        }
        track[v*4]=data[p+4]/4096
        track[v*4+1]=data[p+5]/4096
        track[v*4+2]=seed
        track[v*4+3]=t
        stream[v*4]=f*f*(3-2*f)
        stream[v*4+1]=side
        stream[v*4+2]=gains[0]
        stream[v*4+3]=mark
        speed[v*2]=81.92*span/Math.max(1,data[b+4]-data[a+4])
        speed[v*2+1]=81.92*span/Math.max(1,data[b+5]-data[a+5])
        v++
      }
      if(j)for(const r of active){
        ix[r.at++]=v-4;ix[r.at++]=v-3;ix[r.at++]=v-2
        ix[r.at++]=v-2;ix[r.at++]=v-3;ix[r.at++]=v-1
      }
    }
  }
  g.setIndex(new T.BufferAttribute(ix,1))
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.65
  return {geometry:g,ranges}
}

const vertexShader=`
  attribute vec2 wingPosition,flowSpeed;
  attribute vec4 slope,transit,visibility,stream;
  uniform vec2 viewport;
  uniform vec4 layer;
  uniform float drs,thickness,advect;
  varying vec4 stamp;
  varying vec4 intensity;
  void main(){
    float whole=clamp(1.-dot(layer,vec4(1.)),0.,1.);
    float mark=stream.w;
    float jet=float(mark==3.);
    float vent=float(mark==4.);
    float weight=dot(layer,visibility)+whole*stream.z;
    // The build verifies the complete moving geometry over this interval.
    // Never reveal a new slot tracer while the flap still crosses its path.
    weight*=mix(1.,smoothstep(.68,.985,drs),jet);
    if(weight<.001){
      gl_Position=vec4(0.,0.,2.,1.);
      stamp=vec4(0.);intensity=vec4(0.);
      return;
    }
    vec3 point=vec3(position.x,mix(position.yz,wingPosition,drs));
    vec3 tangent=vec3(1.,mix(slope.xy,slope.zw,drs));
    float u=mix(flowSpeed.x,flowSpeed.y,drs);
    float localSpeed=u*length(tangent);
    float age=mix(transit.x,transit.y,drs);
    float x=point.x;
    // No noise near the body. Only the free wake, past the endplates,
    // has a small, convected roll. The open slot stays easier to follow.
    float plume=smoothstep(2.50,3.48,x);
    float drift=.021*plume*(1.-.48*drs)*smoothstep(.045,.30,point.y);
    float phase=4.14*(age-advect)+stream.y*.51+point.y*.76;
    vec2 swirl=vec2(sin(phase),.68*stream.y*cos(phase));
    point.yz+=drift*swirl;
    tangent.yz+=drift*4.14/max(.5,u)*vec2(cos(phase),-.68*stream.y*sin(phase));
    vec4 eye=modelViewMatrix*vec4(point,1.);
    vec4 clip=projectionMatrix*eye;
    vec3 delta=mat3(modelViewMatrix)*tangent;
    vec4 stepClip=projectionMatrix*vec4(delta,0.);
    // Differentiate the perspective divide, then extrude in CSS pixels
    // for this viewport. The two DRS panes can be different sizes.
    vec2 d=(stepClip.xy*clip.w-clip.xy*stepClip.w)*viewport;
    vec2 normal=vec2(-d.y,d.x)/max(length(d),.00001);
    float depth=dot(normalize(mat3(modelViewMatrix)*vec3(0.,0.,stream.y)),normalize(-eye.xyz));
    float farSide=1.-mix(.55,.78,1.-whole)*smoothstep(.04,.9,-depth);
    float headOn=length(cross(normalize(delta),normalize(-eye.xyz)));
    float alpha=weight*stream.x*farSide*mix(.5,1.,smoothstep(.05,.51,headOn));

    // Silver = reference flow. Cyan picks out upwash, the undercut,
    // fast tunnel flow, and (only when actually open) the DRS slot.
    float front=layer.x,side=layer.y,floorView=layer.z,rear=layer.w;
    float highlight=float(mark==1.)*(side+front*(1.-smoothstep(-2.29,-1.68,x)));
    float fast=smoothstep(1.08,1.76,localSpeed);
    highlight+=floorView*fast+jet*(rear+.73*whole);
    float floorMask=smoothstep(-2.09,-1.13,x)*(1.-smoothstep(2.61,3.53,x));
    float rearMask=smoothstep(.87,1.75,x);
    alpha*=mix(1.,floorMask,floorView)*mix(1.,rearMask,rear);
    alpha*=1.+.21*side+.24*front+.19*floorView+.22*rear+.31*vent;
    float inPlane=1.-smoothstep(.095,.38,abs(point.y-.91));
    float closeUp=rear*(1.-smoothstep(3.4,6.2,length(eye.xyz)));
    alpha*=mix(1.,.38+.54*inPlane,closeUp*(1.-jet));
    alpha*=mix(1.,mix(1.29,.68,drs),rear*(1.-jet));
    alpha*=1.-.72*jet*rear*smoothstep(.25,.76,-depth);
    alpha*=1.+.23*highlight+.15*jet*rear;
    float px=thickness*clamp(1.+.061*(8.-abs(eye.z)),.91,1.45);
    px*=1.+.10*highlight+.38*plume-.10*vent;
    clip.xy+=normal*transit.w*2.*px*clip.w/viewport;
    gl_Position=clip;
    stamp=vec4(age,transit.z,transit.w,alpha);
    intensity=vec4(highlight,plume,fast,vent+.34*jet+.22*side+.30*front);
  }`
const fragmentShader=`
  uniform float advect;
  varying vec4 stamp;
  varying vec4 intensity;
  void main(){
    float seed=stamp.y;
    float period=(1.65+.89*fract(11.38*seed))/(1.+.77*intensity.w);
    float age=fract((advect-stamp.x)/period+seed);
    float r=abs(stamp.z);
    float pulse=smoothstep(.0,.013,age)*exp2(-age*15.);
    float wake=smoothstep(.0,.024,age)*exp2(-age*8.7);
    float core=exp2(-r*r*(49.+15.*intensity.y));
    float soft=exp2(-r*r*5.75);
    vec3 silver=mix(vec3(.69,.79,.89),vec3(.81,.914,.989),intensity.z);
    vec3 ink=mix(silver,vec3(.28,.905,.985),intensity.x);
    ink=mix(ink,vec3(.97,.999,1.),min(1.,pulse*1.48));
    float a=stamp.w*(core*(.517+1.05*pulse)+soft*(.047+.29*wake+.036*intensity.x+.016*intensity.y));
    gl_FragColor=vec4(ink,min(.984,a));
  }`

export function createWind({scene,car,renderer,mobile=false,invalidate=()=>{}}){
  const uniforms={
    advect:{value:.53},drs:{value:0},
    layer:{value:new T.Vector4(0,0,0,0)},viewport:{value:new T.Vector2(1,1)},
    thickness:{value:mobile?4.10:4.86}
  }
  const target=uniforms.layer.value.clone()
  let enabled=false,paused=false,speed=200,mesh=null,ranges,mode=0
  function init(){
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader,uniforms,transparent:true,depthTest:true,
      depthWrite:false,side:T.DoubleSide,toneMapped:false,forceSinglePass:true
    })
    const data=ribbons(mobile)
    ranges=data.ranges
    mesh=new T.Mesh(data.geometry,material)
    mesh.name='Wind tunnel • streamlines'
    mesh.renderOrder=80
    mesh.matrixAutoUpdate=false
    mesh.raycast=()=>{}
    scene.add(mesh)
  }
  function update(dtSeconds=0,drs01=0,viewportW,viewportH){
    if(!enabled)return
    const dt=T.MathUtils.clamp(dtSeconds,0,.1)
    // Time dilation of 22:1 keeps individual filaments easy to follow.
    if(!paused)uniforms.advect.value+=dt*speed/(3.6*22)
    uniforms.drs.value=T.MathUtils.clamp(drs01,0,1)
    const previous=uniforms.layer.value
    if(!paused&&dt>0)previous.lerp(target,1-Math.exp(-dt*18))
    if(paused||previous.dot(previous)+target.dot(target)-2*previous.dot(target)<.00004)previous.copy(target)
    const r=ranges[previous.equals(target)?mode:blend]
    mesh.geometry.setDrawRange(r.start,r.count)
    const canvas=renderer.domElement
    uniforms.viewport.value.set(Math.max(1,viewportW||canvas.clientWidth),Math.max(1,viewportH||canvas.clientHeight))
    if(car){
      mesh.matrix.copy(car.matrixWorld)
      mesh.matrixWorldNeedsUpdate=true
    }
  }
  return {
    setEnabled(on){
      if(enabled===!!on)return
      enabled=!!on
      if(!mesh&&enabled)init()
      if(mesh)mesh.visible=enabled
      if(enabled){
        uniforms.layer.value.copy(target)
        update(0,uniforms.drs.value)
      }
      invalidate()
    },
    setSpeed(kmh){if(Number.isFinite(kmh))speed=T.MathUtils.clamp(kmh,80,320)},
    setTime(seconds){
      if(!Number.isFinite(seconds))return
      uniforms.advect.value=.53+seconds*speed/(3.6*22)
      invalidate()
    },
    setLayer(name){
      const next=modes.indexOf(name)
      if(next<0)return
      mode=next
      target.set(+(next===1),+(next===2),+(next===3),+(next===4))
      if(!enabled||paused)uniforms.layer.value.copy(target)
      invalidate()
    },
    setPaused(value){
      paused=!!value
      if(paused)uniforms.layer.value.copy(target)
      invalidate()
    },
    update,
    dispose(){
      if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh=null}
      enabled=false
    }
  }
}
