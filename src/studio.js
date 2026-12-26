import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import softbox from './softbox.bin'
import {turntable} from './plinth.js'
import {makeContact} from './contact.js'

// Softbox capture, Studio Small 09, Poly Haven (CC0). The exposure of the
// lower hemisphere is reduced to keep the carbon and tyres on the ground.
function probe(){
 const p=new HDRLoader().setDataType(T.FloatType).parse(softbox.buffer)
 const data=p.data
 for(let j=0;j<p.height;j++){
   const y=Math.cos(j/p.height*Math.PI)
   for(let i=0;i<p.width;i++){
     const t=4*(j*p.width+i),x=i/p.width
     const peak=Math.max(data[t],data[t+1],data[t+2])
     const mult=Math.min(1,5.05/Math.max(.1,peak))*(.232+.77*T.MathUtils.smoothstep(y,-.48,.04))
     const add=y>.48&&y<.82&&Math.abs(Math.sin(2*Math.PI*x+.6))<.112?1.58:0
     const gray=data[t]*.227+data[t+1]*.689+data[t+2]*.084
     for(let c=0;c<3;c++)data[t+c]=(.61*data[t+c]+.39*gray)*mult
     data[t]=data[t]*.971+add;data[t+1]+=add;data[t+2]=data[t+2]*1.01+add
   }
 }
 const t=new T.DataTexture(data,p.width,p.height,T.RGBAFormat,T.FloatType)
 t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.LinearSRGBColorSpace
 t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.flipY=true;t.needsUpdate=true
 return t
}
export function studio(canvas){
 const render=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:false})
 render.setClearColor(0,0);render.toneMapping=T.NeutralToneMapping
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(21,1,.008,180)
 const mobile=matchMedia('(max-width:680px)').matches
 render.shadowMap.enabled=true
 render.shadowMap.type=T.PCFSoftShadowMap
 render.shadowMap.autoUpdate=false
 const invalidate=()=>{render.shadowMap.needsUpdate=true}
 const sun=new T.DirectionalLight(0xfff7ef,2.28)
 sun.castShadow=true
 sun.shadow.mapSize.setScalar(mobile?1536:3072)
 sun.shadow.bias=-.000132
 sun.shadow.normalBias=.0027
 sun.shadow.radius=2.5
 sun.target.position.set(-.265,.38,0)
 Object.assign(sun.shadow.camera,{left:-3.41,right:3.41,top:3.32,bottom:-3.32,near:1.5,far:13})
 sun.shadow.camera.updateProjectionMatrix()
 scene.add(sun,sun.target)
 const rim=new T.DirectionalLight(0xe6f1ff,1.1)
 rim.position.set(4.42,3.85,-2.22);scene.add(rim)
 const strip=new T.DirectionalLight(0xf8faff,1.24)
 strip.position.set(-3.7,4.6,2.81);scene.add(strip)
 const under=new T.DirectionalLight(0xe5ecff,.273)
 under.position.set(-1,-2,1);scene.add(under)
 const helper=new T.HemisphereLight(0xf0f6ff,0xfff7ee,.16)
 scene.add(helper)
 const shadow=new T.Group()
 scene.add(shadow)
 const contact=makeContact()
 shadow.add(contact.mesh)
 const studioMap=probe()
 scene.environment=studioMap
 scene.environmentRotation.y=1.97
 scene.environmentIntensity=1.11
 render.toneMappingExposure=1.088
 sun.position.set(-1.92,6.16,1.23)
 sun.color.set(0xfff9f3);sun.intensity=2.57
 sun.shadow.intensity=.84
 rim.intensity=.89;strip.intensity=.55;under.intensity=.31;helper.intensity=.15

 // Keep one shadow per flap position for synchronized DRS comparisons.
 // The second target only lives while the split view is open.
 const normalShadow=sun.shadow
 let splitShadow=null,lighting=-1
 function flapShadow(open,refresh=false){
   if(open&&!splitShadow){
     splitShadow=normalShadow.clone()
     refresh=true
   }
   sun.shadow=open?splitShadow:normalShadow
   if(refresh)invalidate()
 }
 let stand,opacity=1,previous=-1,dark=0
 function present(car){
   stand=turntable(scene,car);return stand
 }
 function pose(ao,level,drs){
   opacity=1-T.MathUtils.smoothstep(level,0,.125)
   sun.shadow.intensity=.84*ao
   if((drs===0||drs===1)&&ao===1&&drs!==previous)invalidate()
   if(ao===1)previous=drs
 }
 // The floor falls away near the horizon, preserving free access to the
 // underside. The car itself always uses the same world coordinates.
 function surface(show=true,night=0,wing=0,split=false){
   if(!split&&splitShadow){
     sun.shadow=normalShadow;splitShadow.dispose();splitShadow=null
     invalidate()
   }
   const v=T.MathUtils.smoothstep(cam.position.y,.042,.54)
   const k=shadow.visible?v*opacity:0
   const stage=show?k*(1-.83*night):0
   stand?.show(stage,night)
   contact.pose(k*(1-.16*night),stage)
   if(dark!==night||lighting!==wing){
     dark=night;lighting=wing
     // A narrow reflection defines the rotating flap against black carbon.
     scene.environmentIntensity=1.11-.24*dark+.30*wing
     scene.environmentRotation.y=1.97+.36*wing
     render.toneMappingExposure=1.088+.052*wing
     strip.position.set(-3.7+2.75*wing,4.6-6.2*wing,2.81-5.81*wing)
     strip.intensity=.55-.525*wing
     rim.intensity=.89+.29*dark+.29*wing
     rim.color.set(0xe6f1ff).lerp(new T.Color(0x98ccff),dark)
     under.intensity=.31+.15*dark+.18*wing
   }
 }
 invalidate()
 return {scene,cam,render,shadow,pose,present,invalidate,surface,flapShadow}
}
