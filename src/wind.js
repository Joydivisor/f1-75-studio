import * as T from 'three'
import records from './wind-flow.bin'

// Off-line, mesh-constrained streamlines in model space. +x is downstream.
// Each sample carries closed/open DRS positions and the integral of dx / u.
// The single ribbon draw only interpolates those fields and advects tracer light.
function ribbons(mobile){
  const data=new Uint16Array(records.buffer,records.byteOffset,records.byteLength/2)
  if(data[0]!==0xf175)throw Error('Invalid wind data')
  const paths=[]
  let vertices=0,indices=0
  for(let i=2,k=0;k<data[1];k++){
    const n=data[i++],x=(data[i++]-500)*.01
    const all=data[i++]*.001,floor=data[i++]*.001,wing=data[i++]*.001,slot=data[i++]
    if(!mobile||Math.max(all,floor,wing)>=.48){
      paths.push({k,n,x,all,floor,wing,slot,start:i})
      vertices+=4*n
      indices+=12*(n-1)
    }
    i+=6*n
  }
  const g=new T.BufferGeometry()
  function attribute(name,width){
    const a=new Float32Array(vertices*width)
    g.setAttribute(name,new T.BufferAttribute(a,width))
    return a
  }
  const positions=attribute('position',3),end=attribute('wingPosition',2)
  const tangent=attribute('slope',4),track=attribute('transit',4)
  const weights=attribute('visibility',4),stream=attribute('stream',3)
  const ix=vertices>65535?new Uint32Array(indices):new Uint16Array(indices)
  let v=0,i=0
  for(const {k,n,x,all,floor,wing,slot,start} of paths)for(const side of [-1,1]){
    const seed=((k+1)*.61803398875+(side===1?.34164:0))%1
    const fadeIn=Math.min(n*.22,x< -3.55?53:35),fadeOut=Math.min(n*.22,x+(n-1)*.02>3.7?57:36)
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
        for(let q=0;q<4;q++)tangent[v*4+q]=(data[b+q]-data[a+q])*(q%2?side:1)*.005/span
        track[v*4]=data[p+4]/4096
        track[v*4+1]=data[p+5]/4096
        track[v*4+2]=seed
        track[v*4+3]=t
        weights[v*4]=all
        weights[v*4+1]=floor
        weights[v*4+2]=wing
        weights[v*4+3]=slot
        stream[v*3]=f*f*(3-2*f)
        stream[v*3+1]=side
        stream[v*3+2]=Math.min(2.12,81.92*span/Math.max(1,data[b+4]-data[a+4]))
        v++
      }
      if(j){
        ix[i++]=v-4;ix[i++]=v-3;ix[i++]=v-2
        ix[i++]=v-2;ix[i++]=v-3;ix[i++]=v-1
      }
    }
  }
  g.setIndex(new T.BufferAttribute(ix,1))
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.65
  return g
}

const vertexShader=`
  attribute vec2 wingPosition;
  attribute vec4 slope,transit,visibility;
  attribute vec3 stream;
  uniform vec2 viewport;
  uniform vec3 layer;
  uniform float drs,thickness,advect;
  varying vec4 stamp;
  varying vec3 intensity;
  void main(){
    float weight=dot(layer,visibility.xyz)*mix(1.,smoothstep(.68,.995,drs),visibility.w);
    if(weight<.001){
      gl_Position=vec4(0.,0.,2.,1.);
      stamp=vec4(0.);
      intensity=vec3(0.);
      return;
    }
    vec3 point=vec3(position.x,mix(position.yz,wingPosition,drs));
    vec3 tangent=vec3(1.,mix(slope.xy,slope.zw,drs));
    // A slow, convected meander only in open space beyond the rear wing.
    // Keep the two sides coherent, with smaller excursions at the centre.
    float age=mix(transit.x,transit.y,drs);
    float plume=smoothstep(2.50,3.48,point.x);
    float drift=.024*plume*(1.-.36*drs)*smoothstep(.045,.30,point.y);
    float phase=4.14*(age-advect)+stream.y*.51+point.y*.76;
    vec2 swirl=vec2(sin(phase),.68*stream.y*cos(phase));
    point.yz+=drift*swirl;
    tangent.yz+=drift*4.14/max(.5,stream.z)*vec2(cos(phase),-.68*stream.y*sin(phase));
    vec4 eye=modelViewMatrix*vec4(point,1.);
    vec4 clip=projectionMatrix*eye;
    vec3 delta=mat3(modelViewMatrix)*tangent;
    vec4 stepClip=projectionMatrix*vec4(delta,0.);
    // Differentiate the perspective divide, then extrude in CSS pixels.
    // Unlike GL_LINES, the luminous core stays even at oblique angles.
    vec2 d=(stepClip.xy*clip.w-clip.xy*stepClip.w)*viewport;
    vec2 normal=vec2(-d.y,d.x)/max(length(d),.00001);
    float px=thickness*clamp(1.+.085*(8.-abs(eye.z)),.91,1.7)*(1.+.52*plume);
    clip.xy+=normal*transit.w*2.*px*clip.w/viewport;
    gl_Position=clip;
    float depth=dot(normalize(mat3(modelViewMatrix)*vec3(0.,0.,stream.y)),normalize(-eye.xyz));
    float farSide=1.-.61*smoothstep(.12,.93,-depth);
    float headOn=length(cross(normalize(delta),normalize(-eye.xyz)));
    float alpha=weight*stream.x*farSide*mix(.52,1.,smoothstep(.04,.55,headOn))*(1.+.17*layer.z+.05*layer.y);
    // A close inspection of the slot keeps most of the injection density
    // close to the flap itself. The surrounding wake remains visible.
    float closeUp=layer.z*(1.-smoothstep(4.1,7.6,length(eye.xyz)));
    float inPlane=1.-smoothstep(.115,.38,abs(point.y-.91));
    alpha*=mix(1.,mix(.36+.36*inPlane,1.28,visibility.w),closeUp);
    // Distinct injection phases avoid a strobing travelling wall.
    stamp=vec4(age,transit.z,transit.w,alpha);
    intensity=vec3(stream.z,visibility.w,plume);
  }`
const fragmentShader=`
  uniform float advect;
  varying vec4 stamp;
  varying vec3 intensity;
  void main(){
    float seed=stamp.y;
    float period=1.72+.94*fract(11.38*seed);
    float age=fract((advect-stamp.x)/period+seed);
    float r=abs(stamp.z);
    float pulse=smoothstep(.0,.012,age)*exp2(-age*16.);
    float wake=smoothstep(.0,.024,age)*exp2(-age*8.7);
    float core=exp2(-r*r*(52.+21.*intensity.z));
    float soft=exp2(-r*r*6.);
    float speed=smoothstep(.6,1.85,intensity.x);
    vec3 ink=mix(vec3(.56,.76,.90),vec3(.54,.89,1.),speed);
    ink=mix(ink,vec3(.37,.95,1.),.78*intensity.y);
    ink=mix(ink,vec3(.95,.993,1.),min(1.,pulse*1.61+.12*intensity.y));
    float a=stamp.w*(core*(.454+1.15*pulse)+soft*(.048+.364*wake+.024*intensity.z));
    gl_FragColor=vec4(ink,min(.985,a));
  }`

export function createWind({scene,car,parts,renderer,camera,mobile=false,invalidate=()=>{}}){
  const uniforms={
    advect:{value:.53},drs:{value:0},
    layer:{value:new T.Vector3(1,0,0)},viewport:{value:new T.Vector2(1,1)},
    thickness:{value:mobile?4.10:4.86}
  }
  const target=uniforms.layer.value.clone()
  let enabled=false,paused=false,speed=200,mesh=null
  function init(){
    const material=new T.ShaderMaterial({
      vertexShader,fragmentShader,uniforms,transparent:true,depthTest:true,
      depthWrite:false,side:T.DoubleSide,toneMapped:false,forceSinglePass:true
    })
    mesh=new T.Mesh(ribbons(mobile),material)
    mesh.name='Wind tunnel • streamlines'
    mesh.renderOrder=80
    mesh.matrixAutoUpdate=false
    mesh.raycast=()=>{}
    scene.add(mesh)
  }
  function update(dtSeconds=0,drs01=0){
    if(!enabled)return
    const dt=T.MathUtils.clamp(dtSeconds,0,.1)
    // Time dilation of 22:1 keeps individual filaments easy to follow.
    if(!paused)uniforms.advect.value+=dt*speed/(3.6*22)
    uniforms.drs.value=T.MathUtils.clamp(drs01,0,1)
    const previous=uniforms.layer.value
    if(paused||previous.distanceToSquared(target)<.00004)previous.copy(target)
    else previous.lerp(target,1-Math.exp(-dt*18))
    const view=uniforms.viewport.value
    view.set(Math.max(1,renderer.domElement.clientWidth),Math.max(1,renderer.domElement.clientHeight))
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
    setLayer(name){
      if(!['all','floor','wing'].includes(name))return
      target.set(+(name==='all'),+(name==='floor'),+(name==='wing'))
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
