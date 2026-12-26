import {refineStories} from './stories.js'
import {buildDriver} from './driver.js'
import {buildHelmet} from './helmet.js'
import {createKit} from './kit.js'
import {buildBody} from './body.js'
import {buildWheels} from './wheels.js'
import {buildFloor} from './floor.js'
import {buildWings} from './wings.js'
import {buildCockpit} from './cockpit.js'
import {buildPower} from './power.js'
export function build(){
 const K=createKit()
 buildBody(K);buildWings(K);buildFloor(K);buildWheels(K)
 buildPower(K);buildCockpit(K);buildHelmet(K);buildDriver(K)
 // Conform the footwell to the actual tunnel roof. Both are defined in
 // car coordinates. Smoothed maximum keeps a rounded transition.
 const cell=K.parts.find(p=>p.name==='monocoque')
 cell.traverse(o=>{
  if(!o.isMesh||o.material!==K.M.red)return
  const attr=o.geometry.attributes.position
  for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),z=Math.abs(attr.getZ(i)),y=attr.getY(i)
   if(x<-1.21||y>.285)continue
   const limit=K.floorSkin(x,z,.62)
   const surface=.5*(y+limit+Math.hypot(y-limit,.014))
   attr.setY(i,K.T.MathUtils.lerp(y,surface,K.T.MathUtils.smoothstep(x,-1.21,-1.04)))
  }
  o.geometry.computeVertexNormals()
 })
 // Road-going presentation pose. Slight pitch of the reference surface,
 // with the skid strip parallel to the floor. Not a measured setup.
 for(const part of K.parts)if(part.userData.cat==='floor'){
   part.updateMatrixWorld(true)
   part.traverse(o=>{
    if(!o.isMesh)return
    const a=o.geometry.attributes.position,m=o.matrixWorld,inv=m.clone().invert(),p=new K.T.Vector3()
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(m)
      const follow=part.name.startsWith('floorStay')?1-K.T.MathUtils.smoothstep(p.y,.1,.466):1
      p.y+=(-.021+.0086*p.x)*follow
      p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z)
    }
    o.geometry.computeVertexNormals()
   })
 }
 for(let p of K.parts){
   const d=p.userData
   // The car points towards -X. Its positive Z side is on the driver's left.
   d.zh=d.zh.replace(/[左右]/g,c=>c==='左'?'右':'左')
   d.en=d.en.replace(/Left|Right|[FR][RL]$/g,c=>c==='Left'?'Right':c==='Right'?'Left':c[0]+(c[1]==='R'?'L':'R'))
 }
 refineStories(K.parts)
 K.prepare()
 // Flatten the running surface where it meets the road. Keep the bead,
 // sidewall lettering and unloaded nominal radius intact. This is a visual
 // contact patch rather than a tyre-pressure or suspension simulation.
 const touched=new Set()
 for(const p of K.parts)if(p.name.startsWith('tire'))p.traverse(o=>{
   if(!o.isMesh||touched.has(o.geometry))return
   touched.add(o.geometry)
   const g=o.geometry,a=g.attributes.position,inv=o.matrixWorld.clone().invert()
   const pt=new K.T.Vector3()
   for(let i=0;i<a.count;i++){
     pt.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
     if(pt.y>=.086)continue
     const w=1-K.T.MathUtils.smoothstep(pt.y,.012,.086)
     const dy=pt.y-.011*w
     pt.y=dy<-.002?0:dy<.002?(dy+.002)**2/.008:dy
     const z=Math.abs(pt.z),r=pt.x<0?.812:.772
     pt.z+=Math.sign(pt.z)*Math.sign(z-r)*.0013*w*K.T.MathUtils.smoothstep(Math.abs(z-r),.066,.153)*(1-K.T.MathUtils.smoothstep(z,.99,.999))
     pt.applyMatrix4(inv);a.setXYZ(i,pt.x,pt.y,pt.z)
   }
   g.computeVertexNormals();g.computeBoundingSphere()
 })
 // Each matched cornering shot can use a small inferred steering offset.
 // Use rigid transformations only, grouped about the wheel centres. The
 // dimensional presentation and the GLB stay in the straight-ahead pose.
 K.align=c=>{
   const {T}=K
   for(const p of K.parts){
     const m=/^(tire|rim|cover|nut|disc|caliper|upright|duct|deflector)([FR])([RL])$/.exec(p.name)
     if(!m)continue
     p.position.set(0,0,0);p.rotation.set(0,0,0)
     if(!c)continue
     const front=m[2]==='F',s=m[3]==='R'?1:-1
     const pivot=new T.Vector3(front?-1.8:1.8,.36,s*(front?.812:.772))
     const camber=(front?-1.95:-.98)*s
     p.rotation.set(T.MathUtils.degToRad(camber),front?T.MathUtils.degToRad(c.steer||0):0,0,'YXZ')
     p.position.copy(pivot).sub(pivot.clone().applyQuaternion(p.quaternion))
     p.position.y-=.0013
   }
   K.car.updateMatrixWorld(true)
 }
 return K
}
