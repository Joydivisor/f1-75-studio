import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {lighting} from './lighting.js'
import {studio} from './studio.js'
import {studyCamera} from './air-study.js'
import {createWind} from './wind.js'
import {offset} from './motion.js'
const V=T.Vector3,up=new V(0,1,0),pivot=new V(2.342,.965,0),Z=new V(0,0,1)
const ease=x=>x*x*(3-2*x),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const shell=new Set(['bonnet','cowlGillL','cowlGillR','podR','podL','gillsR','gillsL','airbox','tcamera','coverFR','coverFL','coverRR','coverRL','ductFR','ductFL','ductRR','ductRL'])
const angles={iso:[-.66,.283,1],side:[0,0,1],front:[-1,0,0],rear:[1,0,0],top:[0,1,.0001],floor:[0,-1,.0001]}
export function viewer(K,canvas,ui){
 const env=studio(canvas),{scene,cam,render,shadow}=env,{parts,car}=K
 scene.add(car)
 const platform=env.present(car)
 const ambient={value:1}
 lighting(K,env,ambient)
 let tunnel=null,pair=false,windFrame=null,wind=false,paused=reduce,layer='all',airSpeed=200,night=0,asleep=false
 const controls=new OrbitControls(cam,canvas)
 controls.minDistance=.052;controls.maxDistance=42
 controls.enableDamping=false;controls.rotateSpeed=.72;controls.zoomSpeed=1.18;controls.panSpeed=.75;controls.zoomToCursor=true
 const node=new Map(),ray=new T.Raycaster(),changes=new Map()
 let placed=false,shot=null,helmet=true,progress=0,goal=0,drs=0,flap=0,cut=false,scope=null,solo=null,focus=null,view='iso',levelTween,move,drsTween,orbit=false
 let stop=null,W,H,tick=0,prevTime=0,inside=false,baseDist=1
 const request=()=>{if(!tick&&!asleep&&!document.hidden)tick=requestAnimationFrame(loop)}
 const hood=[]
 const partBox=new Map(),sample=new Map()
 for(const p of parts){
   const b=new T.Box3().setFromObject(p,true);partBox.set(p,b)
   const pts=[]
   p.traverse(o=>{
     if(!o.isMesh)return
     node.set(o,p)
     if(o.userData.underHelmet)hood.push(o)
     const attr=o.geometry.attributes.position
     const each=Math.max(1,Math.floor(attr.count/80))
     for(let i=0;i<attr.count;i+=each)pts.push(new V().fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld))
   })
   sample.set(p,pts)
 }
 const centerOf=p=>partBox.get(p).getCenter(new V())
 const direction=()=>cam.position.clone().sub(controls.target).normalize()
 // Remove only layers between the inspection camera and the installed part.
 const exposed=new Set()
 function studyLayers(p){
   exposed.clear()
   const id=p.name,corner=id.slice(-2)
   if(/^(disc|caliper|upright|duct|deflector|tie|rod|upper|lower|drive|rim)/.test(id)){
     for(const key of ['tire','cover','rim','nut','deflector','duct'])exposed.add(key+corner)
     if(/^upright/.test(id))for(const key of ['caliper','disc'])exposed.add(key+corner)
   }
   if(['harness','seat','padding','steeringColumn'].includes(id)){
     for(const key of ['halo','helmet','driver','visor'])exposed.add(key)
     if(id==='steeringColumn')for(const key of ['monocoque','steeringWheel','nose','sensor','padding'])exposed.add(key)
   }
   if(id==='driver')for(const key of ['halo','visor'])exposed.add(key)
   if(id==='powerStore'||id==='powerHV')for(const u of ['seat','helmet','driver','padding','harness','monocoque'])exposed.add(u)
   if(/^power(Bank|Head|Block|K|H|Exhaust)/.test(id)){
     for(const u of ['powerCoolerL','powerCoolerR','powerPlenum','powerPipes'])exposed.add(u)
     if(/^power(Bank|Block)/.test(id))for(const u of ['powerHeadL','powerHeadR','powerExhaustL','powerExhaustR'])exposed.add(u)
     if(id==='powerBlock')for(const u of ['powerBankL','powerBankR'])exposed.add(u)
   }
   if(id==='crash')for(const u of ['rearMain','rearEnd','drs','wingPylons'])exposed.add(u)
 }
 function visible(p){
   if(stop?.macro?.id==='suit')return p.name==='driver'||p.name==='helmet'
   if(stop?.macro?.id==='hands'&&['helmet','halo','visor','padding'].includes(p.name))return false
   if(solo)return solo===p||(solo.name==='driver'&&p.name==='helmet')
   if(scope)return p.userData.cat===scope
   if(p===focus)return true
   if(placed&&exposed.has(p.name))return false
   if(p.name==='driver')return (helmet||focus?.name==='driver')&&!cut&&!stop?.inSeat&&(!inside||hood.length>0)
   if(p.name==='helmet')return (helmet||focus?.name==='driver')&&!inside&&!cut&&!stop?.inSeat
   return !cut||!shell.has(p.name)
 }
 const position=(p,t,amount)=>{
   // In the assembly viewer the intermediate separation is redundant.
   // Move from the attachment points directly to the component positions.
   const v=solo?.name==='driver'?new V():scope?new V(...offset(p,1)).multiplyScalar(ease(t)):new V(...offset(p,t))
   if(p.name==='drs')v.add(pivot).sub(pivot.clone().applyAxisAngle(Z,-.46*amount));return v}
 function place(){
  const field=shot?cam.fov:inside?T.MathUtils.clamp(2*Math.atan(.465/cam.aspect)*180/Math.PI,55,103):stop?.inSeat?T.MathUtils.clamp(2*Math.atan(.495/cam.aspect)*180/Math.PI,35,110):21
  if(cam.fov!==field){
    cam.fov=field;cam.updateProjectionMatrix();env.invalidate()
    controls.minDistance=inside?.18:.052;controls.maxDistance=inside?.49:42
    controls.minAzimuthAngle=inside?1.09:-Infinity;controls.maxAzimuthAngle=inside?2.05:Infinity
    controls.minPolarAngle=inside?.87:0;controls.maxPolarAngle=inside?1.59:Math.PI
    controls.enablePan=!inside;controls.zoomToCursor=!inside
  }
  for(const p of parts){
   p.visible=visible(p);p.position.copy(position(p,progress,drs));p.rotation.z=p.name==='drs'?-.46*drs:0
  }
   for(const mesh of hood)mesh.visible=!inside&&stop?.macro?.id!=='hands'
   K.setRearActuator(drs)
   if(shot)K.align(shot)
  ambient.value=(scope||solo||cut||stop?.macro?.id==='suit')?0:1-ease(Math.min(1,progress/.36))
  shadow.visible=!scope&&!solo&&stop?.macro?.id!=='suit'&&progress<.29
  env.pose(ambient.value,progress,drs)
  car.updateMatrixWorld(true)
 }
 function tint(p){
  for(const [o,m] of changes){o.material.dispose();o.material=m}changes.clear()
  if(!p||solo)return
  p.traverse(o=>{if(!o.isMesh||!o.material.emissive)return
   const base=o.material;changes.set(o,base)
   o.material=base.clone();o.material.onBeforeCompile=base.onBeforeCompile;o.material.emissive.set(0xed4629);o.material.emissiveIntensity=.115
  })
 }
 function presetVec(key){
   if(key==='iso'){
     if(wind){
       return cam.aspect<.85?new V(-1.29,.88,.93).normalize():new V(-.405,.334,1).normalize()
     }
     if(cam.aspect<.78&&!ui.panel()) return new V(-1.27,.83,1).normalize()
     if(cam.aspect<1.12)return new V(-.81,.47,1).normalize()
   }
   return new V(...angles[key]).normalize()
 }
 function aimFor(p){
  const c=p.userData.cat,sign=centerOf(p).z<0?-1:1
  if(p.name==='driver')return new V(-.83,.487,1.12)
   if(p.name==='steeringWheel')return new V(1,.37,.025)
  if(c==='floor')return new V(-.27,-1,.26)
  if(c==='wheels'||c==='suspension')return new V(-.47,.38,1.2*sign)
  if(c==='rearWing')return new V(.62,.46,.32)
  if(c==='cockpit')return new V(.65,.83,.62*sign)
  return new V(-.66,.52,sign)
 }
 // Find the minimum frustum fitting the projected surface samples, adjusting for depth.
 function fit(dir,at=goal,which=null){
   if(wind&&view==='iso'&&layer!=='all')return studyCamera(layer,W,H,cam,windFrame,pair)
   dir=dir.clone().normalize()
   const right=up.clone().cross(dir).normalize(),y=dir.clone().cross(right)
   const narrow=W<680
   const compact=H<500||cam.aspect>2.18
   let rw=narrow?.919:cam.aspect>2.45?.74:.802
   let rh=compact?.625:.62
   if(view!=='iso'||cut||scope){rw=narrow?.926:.84;rh=compact?.62:.70}
   if(at>.01||ui.disassembled()){
     rw=narrow?.923:.835;rh=compact?.62:.71
   }
   if(solo||which){rw=narrow?.76:.68;rh=compact?.54:.56}
   if(ui.panel()&&cam.aspect<.98)rh=.635
   if(stop?.macro?.id==='suit'){rw=narrow?.83:.74;rh=compact?.545:.608}
   if(wind){
     rw=layer==='all'?(narrow?.81:.706):(narrow?.855:.762)
     rh=layer==='floor'?.57:(compact?.57:.56)
   }
   let ky=Math.tan(cam.fov*Math.PI/360)*rh,kx=Math.tan(cam.fov*Math.PI/360)*cam.aspect*rw
   let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity,az=Infinity,bz=-Infinity
   let v=new V()
   for(const p of parts){
     if(which?which!==p:!visible(p))continue
     const pos=position(p,at,flap)
     for(const q of sample.get(p)){
      v.copy(q);if(p.name==='drs')v.applyAxisAngle(Z,-.46*flap)
      v.add(pos)
      const z=v.dot(dir),xx=v.dot(right),yy=v.dot(y)
      a=Math.min(a,xx-kx*z);b=Math.max(b,xx+kx*z);c=Math.min(c,yy-ky*z);d=Math.max(d,yy+ky*z)
      az=Math.min(az,z);bz=Math.max(bz,z)
     }
   }
   const z0=(az+bz)/2
   let r=Math.max((b-a)/(2*kx),(d-c)/(2*ky),bz+.08)
   let h=(a+b)/2,v0=(c+d)/2
   // Use the support function of a circle in the camera basis. On wide
   // screens leave air between the front lip, the view controls and the edges.
   if(view==='iso'&&!wind&&!scope&&!solo&&!which&&!cut&&at<.01&&cam.aspect>=1.1&&!ui.panel()){
     const {pivot:P,R}=platform
     const tx=Math.tan(cam.fov*Math.PI/360)
     const ax=tx*cam.aspect*.951
     const limit=tx*(H<500?.631:.719)
     const pz=P.dot(dir)
     const ground=P.dot(right)
     h=ground*.84+h*.16
     r=Math.max(r,pz+R*Math.sqrt(1/(ax*ax)+1-dir.y*dir.y)+Math.abs(ground-h)/ax)
     const center=P.dot(y)+limit*(r-pz)
     const minY=center-R*Math.hypot(y.x-limit*dir.x,y.z-limit*dir.z)-.049*y.y
     const maxShift=Math.max(0,tx*(r-z0)*.795-(d-v0)/rh)
     v0=Math.min(v0,Math.max(v0-maxShift,minY))
   }
   const dist=Math.max(.085,r-z0)
   const target=right.multiplyScalar(h).addScaledVector(y,v0).addScaledVector(dir,z0)
   return {dir,dist,target}
 }
 function jump(end,duration=660){
   if(!isFinite(end.dist))return
   baseDist=end.dist
   if(duration===0||reduce){
     move=null
     controls.target.copy(end.target);cam.position.copy(end.target).addScaledVector(end.dir,end.dist)
     controls.update();request();return
   }
   let from=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target))
   let to=new T.Spherical().setFromVector3(end.dir)
   if(to.theta-from.theta>Math.PI)to.theta-=Math.PI*2
   if(from.theta-to.theta>Math.PI)to.theta+=Math.PI*2
   move={end,from,to,origin:controls.target.clone(),start:performance.now(),duration}
   request()
 }
 function setSpin(state){
   orbit=state;ui.spin(orbit);if(orbit&&stop&&!stop.inSeat&&stop.macro?.id!=='suit'){stop=null;place()}
   if(orbit&&inside){orbit=false;pose('iso',0);orbit=true;ui.spin(true)}
   if(orbit){inside=false;move=null;view='free';ui.pose(view);sync();request()}
 }
 function sync(){
   ui.state({progress,goal,cut,scope,solo,focus,view,flap,inside,shot,wind,layer,paused,airSpeed,orbit,pair,macro:stop?.macro})
 }
 function zoom(f){
   move=null;setSpin(false)
   const dir=direction(),dist=cam.position.distanceTo(controls.target)
   cam.position.copy(controls.target).addScaledVector(dir,T.MathUtils.clamp(dist*f,controls.minDistance,controls.maxDistance))
   controls.update();request()
 }
 function pose(key,speed=640){
   endMatch()
   stop=null;placed=false;setSpin(false);inside=false;place();view=key
   ui.pose(key);sync()
   jump(fit(presetVec(key)),speed)
 }
 function showFocus(p){
   const changed=!!stop||inside||placed;placed=false
   stop=null;focus=p;tint(focus);inside=false;if(changed)place()
   request();sync()
 }
 function clear(fitAgain=true){
   endMatch()
   stop=null;placed=false;const was=solo||scope
   solo=scope=focus=null;cut=false;inside=false;tint(null)
   place();sync();if(was&&fitAgain)pose('iso');request()
 }
 function isolate(p){
   endMatch()
   setSpin(false);inside=false;solo=p;scope=null;cut=false;view='free'
   showFocus(p);place();ui.pose(view)
   jump(fit(aimFor(p)))
 }
 function locate(p){
   clear(false)
   levelTween=null;goal=progress=0;setSpin(false);view='free';ui.pose(view)
   if(p.name==='steeringWheel'){
     showFocus(p);tint(null)
     stop={target:[-.56,.543,0],dir:[1,.421,.015],width:.244,inSeat:true}
     place();sync();jump(stationPose(),520);return
   }
   cut=p.userData.cat==='power'||p.userData.cat==='suspension'||/^(rim|disc|brake)/.test(p.name)
   studyLayers(p);showFocus(p);placed=true;place()
   jump(mountedPose(p))
 }
 function mountedPose(p){
   const sign=centerOf(p).z<0?-1:1
   let dir=aimFor(p).normalize()
   if(p.userData.cat==='power')dir=new V(-.25,.97,sign).normalize()
   if(p.userData.cat==='frontWing')dir=new V(-.91,.52,.545*sign).normalize()
   if(/^floorFence/.test(p.name))dir=new V(-.89,-.336,.45*sign).normalize()
   if(['harness','seat','padding','haloMount'].includes(p.name))dir=new V(-.135,1,.25).normalize()
   if(p.name==='driver')dir=new V(-.66,.92,.62).normalize()
   if(p.name==='steeringColumn')dir=new V(-.56,.75,.6).normalize()
   if(p.name==='bonnet'||p.name==='airbox')dir=new V(-.125,.135,sign).normalize()
   const pose=fit(dir,0,p)
   pose.dist=Math.max(pose.dist*1.12,1.65,1.32/cam.aspect)
   return pose
 }
 function group(cat,selection=null){
   endMatch()
   setSpin(false);inside=false;solo=null;scope=cat;cut=false;showFocus(selection)
   view='free';ui.pose(view)
   let v=new V(-.61,.5,1)
   if(cat==='floor')v=new V(-.45,-1,.24)
   if(cat==='cockpit')v=new V(.6,.94,.51)
   if(cat==='frontWing')v=new V(-.88,.76,.39)
   if(cat==='rearWing')v=new V(.91,.45,.39)
   place();sync();jump(fit(v))
 }
 function explodedDirection(){
   return (cam.aspect<.78?new V(-1.25,1.04,.75):new V(-.54,.73,1)).normalize()
 }
 function level(v,slow=true){
   endMatch()
   stop=null;v=T.MathUtils.clamp(v,0,1)
   if(solo){scope=solo.userData.cat;solo=null;tint(focus)}
   inside=false;setSpin(false)
   if(!scope)cut=false
   const from=progress
   goal=v
   let dir=scope&&move?move.end.dir:direction()
   if(view==='iso'&&goal>.02)dir=explodedDirection()
   if(view==='iso'&&goal===0)dir=presetVec('iso')
   if(!scope&&goal===0)showFocus(null)
   let duration=slow&&!reduce?Math.max(580,Math.abs(v-from)*1520):0
   if(!duration){levelTween=null;progress=v}
   else levelTween={from,start:performance.now(),duration}
   place();sync();jump(fit(dir),duration);request()
 }
 function skin(local=false){
   endMatch()
   setSpin(false);inside=false;solo=scope=null
   if(!local)stop=null;cut=!cut;levelTween=null;goal=progress=0;focus=null;tint(null);place()
   if(local){sync();request();return}
   view='iso';ui.pose(view);sync();jump(fit(cut?new V(-.4,.65,1):presetVec('iso')));request()
 }
 function setWing(open){
   const value=+!!open
   if(pair){
     flap=drs=value;drsTween=null
     windMode(true,'rear',false)
     return
   }
   // When the rear is a few dozen pixels wide, get close enough to see
   // the linkage first. Repeated toggles then preserve the user's orbit.
   const approach=wind&&layer==='all'
   if(approach)windMode(true,'rear')
   if(flap===value)return
   flap=value
   drsTween={from:drs,start:performance.now()+(approach&&!reduce?440:0),duration:reduce?1:wind?840:500}
   sync();request()
 }
 function switchDRS(){setWing(!flap)}
 function driver(){
   clear(false);levelTween=null;goal=progress=0;place()
   setSpin(false);view='free';inside=true;place();sync();ui.pose('driver')
   const dir=new V(.354,.129,0)
   jump({dir:dir.clone().normalize(),dist:dir.length(),target:new V(-.57,.613,0)},0)
 }
 function stationPose(){
   const {target,dir,width}=stop
   if(stop.macro?.id==='suit')return fit(new V(...dir),0)
   const size=width*Math.max(1,(stop.macro?1/.635:1.40)/cam.aspect)
   return {target:new V(...target),dir:new V(...dir).normalize(),dist:size/(2*Math.tan(cam.fov*Math.PI/360))}
 }
 function visit(data){
   setSpin(false);clear(false)
   progress=goal=flap=drs=0;levelTween=drsTween=null
   view='free';ui.pose(view)
   stop={target:data[4],dir:data[5],width:data[6]};place();sync();jump(stationPose(),780)
 }
 function macro(part,shot){
   setSpin(false);clear(false)
   progress=goal=0;levelTween=null;focus=part
   view='free';ui.pose(view)
   // Use the studio close-up's viewing axis and physical field height at
   // the focus plane. Keep the free camera's FOV for seamless orbiting.
   const offset=new V(...shot.eye).sub(new V(...shot.target))
   const height=offset.length()*36/shot.mm*.635
   stop={target:shot.target,dir:offset.toArray(),width:height*1.085,macro:shot,inSeat:shot.id==='wheel'}
   place();sync();jump(stationPose(),520)
 }
 // Reproduce the registered perspective, roll and framing without
 // rescaling the geometry. Long lenses keep a dynamic depth interval
 // so the decals do not flicker when viewed from tens of metres away.
 function endMatch(){
   if(!shot)return
   const dir=direction()
   const r=cam.position.distanceTo(controls.target)*Math.tan(cam.fov*Math.PI/360)/Math.tan(21*Math.PI/360)
   shot=null;K.align(null);view='free'
   cam.clearViewOffset();cam.near=.008;cam.far=180;cam.fov=21
   controls.maxDistance=42;controls.minDistance=.052;controls.zoomToCursor=true
   cam.position.copy(controls.target).addScaledVector(dir,Math.max(.08,r))
   cam.updateProjectionMatrix();controls.update();env.invalidate()
 }
 const photoCenter=new V(0,.36,0),photoPosition=new V()
 function frameShot(){
   const [,,,f,cx,cy,d]=shot.pose
   const scale=Math.min(W*.918/1500,H*(W<660?.65:.795)/shot.window[0])
   ui.photoSize(1500*scale,shot.window[0]*scale)
   if(!orbit&&view!=='photo'){view='photo';ui.pose(view);sync()}
   cam.fov=2*Math.atan(H/(2*f*scale*d))*180/Math.PI
   controls.maxDistance=d*4;controls.minDistance=Math.max(5,d*.023);controls.zoomToCursor=true
   cam.setViewOffset(W,H,(750-cx)*scale,(shot.window[0]*.5-cy)*scale,W,H)
   cam.near=Math.max(.008,d-8);cam.far=d+24
   cam.updateProjectionMatrix()
   jump({dir:new V(...shot.axes[2]),target:photoCenter,dist:d},0)
   photoPosition.copy(cam.position)
 }
 function matchPhoto(data){
   clear(false);setSpin(false)
   drs=flap=progress=goal=0;move=levelTween=drsTween=null
   view='photo';shot=data;helmet=true
   K.setCompound(data.tire)
   place();frameShot();env.invalidate()
   ui.pose(view);sync();request()
 }
 function adjust(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h||w===W&&h===H)return
   W=w;H=h;sizeWind()
   render.setPixelRatio(Math.min(2.5,Math.max(1.45,devicePixelRatio),Math.max(1,Math.sqrt(3600000/(W*H)))))
   render.setSize(W,H,false)
   if(shot){frameShot();return}
   if(pair&&view!=='iso'){view='iso';setSpin(false);ui.pose(view)}
   if(stop){place();jump(stationPose(),0);return}
   if(inside){place();request();return}
   if(focus&&placed&&!solo&&!scope&&goal===0){jump(mountedPose(focus),0);return}
   const dir=view==='free'?(move?.end.dir||direction()):view==='iso'&&goal>.02?explodedDirection():presetVec(view)
   jump(fit(dir),0);request()
 }
 const resized=new ResizeObserver(adjust)
 resized.observe(canvas)
 controls.addEventListener('start',()=>{move=null;setSpin(false);ui.out()})
 controls.addEventListener('change',request)
 const userMoved=()=>{if(wind)ui.air.annotate(cam,false);if(inside){sync();return}view='free';inside=false;ui.pose(view);sync()}
 let lastPoint=null,lastHit=0
 function pick(e){
  let rect=canvas.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.left)/W*2-1,y:1-(e.clientY-rect.top)/H*2},cam)
  const hits=ray.intersectObjects(parts.filter(p=>p.visible),true)
  if(!hits.length)return null
  const p=node.get(hits[0].object)
  if(!wind||!p)return p
  // In the full wind view use anatomical regions. A hit on a tyre or
  // the cockpit still gives a new visitor the neighbouring airflow lesson.
  const cat=p.userData.cat
  const key={frontWing:'front',rearWing:'rear',sidepods:'side',floor:'floor'}[cat]
  const {x,y}=hits[0].point
  return key||(x< -1.38?'front':x>1.41?'rear':y<.15?'floor':'side')
 }
 canvas.addEventListener('pointerdown',e=>{lastPoint=e.button===0&&e.isPrimary?[e.clientX,e.clientY]:null})
 canvas.addEventListener('pointermove',e=>{
   if(e.buttons){
    if(!lastPoint||Math.hypot(e.clientX-lastPoint[0],e.clientY-lastPoint[1])>4){
      lastPoint=null
      if(view!=='free'||inside)userMoved()
    }
    return
   }
   if((wind&&layer!=='all')||e.pointerType==='touch'||orbit||levelTween||move||performance.now()-lastHit<86)return
   lastHit=performance.now();let p=pick(e)
   canvas.style.cursor=p?'pointer':'grab';if(p)ui.over(p,e);else ui.out()
 })
 canvas.addEventListener('pointerleave',ui.out)
 canvas.addEventListener('wheel',()=>{ui.out();sync()},{passive:true})
 canvas.addEventListener('pointerup',e=>{
   const start=lastPoint;lastPoint=null
   if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return
   ui.out()
   if((wind&&(layer!=='all'||move))||inside||levelTween)return
   const p=pick(e);if(!p)return
   if(wind)windMode(true,p)
   else ui.select(p)
 })
 canvas.addEventListener('pointercancel',()=>{lastPoint=null})
 function nudge(x,y){
   setSpin(false);move=null
   const a=new T.Spherical().setFromVector3(cam.position.clone().sub(controls.target))
   a.theta+=x;a.phi=Math.max(.001,Math.min(Math.PI-.001,a.phi+y))
   cam.position.setFromSpherical(a).add(controls.target);controls.update();userMoved()
 }
 function sizeWind(){
   windFrame=wind?ui.air.measure(W,H):null
   cam.aspect=pair?windFrame.w/windFrame.h:W/H
   cam.updateProjectionMatrix()
   if(!inside&&!shot)controls.zoomToCursor=!pair
 }
 function windMode(enable,next=layer,compare=false){
   const wasPair=pair
   pair=!!(enable&&compare&&next==='rear')
   if(enable){
     if(!tunnel){
       tunnel=createWind({scene,car,parts,renderer:render,camera:cam,
         mobile:matchMedia('(max-width:680px)').matches,invalidate:request})
       tunnel.setSpeed(airSpeed);tunnel.setPaused(paused)
     }
     if(!wind){
       endMatch();setSpin(false)
       stop=levelTween=null;progress=goal=0
       inside=cut=false;solo=scope=focus=null;tint(null)
       place()
     }
     layer=next;wind=true
     canvas.style.cursor='grab';ui.out()
     tunnel.setLayer(layer);tunnel.setEnabled(true)
     if(pair||wasPair){
       drs=flap;drsTween=null
       env.invalidate()
     }
     sync();sizeWind()
     pose('iso',pair||wasPair?0:740)
   }else if(wind){
     wind=false;move=null;tunnel.setEnabled(false)
     sizeWind();place();env.invalidate()
   }
   sync();request()
 }
 // Two renders of one scene. Change only the moving flap, the actuator
 // and the field endpoint between the passes. Advance tracer time once.
 const blade=parts.find(p=>p.name==='drs')
 function renderTwins(dt){
   const {w,h,tall,top}=windFrame
   const auto=render.autoClear,refresh=render.shadowMap.needsUpdate
   render.autoClear=false
   render.clear()
   render.setScissorTest(true)
   for(let n=0;n<2;n++){
     const x=tall?0:n*w,y=H-top-(tall?n+1:1)*h
     render.setViewport(x,y,w,h)
     render.setScissor(x,y,w,h)
     blade.position.copy(position(blade,0,n))
     blade.rotation.z=-.46*n
     env.flapShadow(n,refresh)
     K.setRearActuator(n)
     tunnel.update(n?0:dt,n,w,h)
     render.render(scene,cam)
   }
   env.flapShadow(false)
   render.setScissorTest(false);render.setViewport(0,0,W,H)
   render.autoClear=auto
 }
 function windPause(value){
   paused=!!value;tunnel?.setPaused(paused);sync();request()
 }
 function windSpeed(value){
   airSpeed=Math.min(320,Math.max(80,Number(value)||200))
   tunnel?.setSpeed(airSpeed);sync();request()
 }
 function suspend(value){
   asleep=!!value
   if(asleep||document.hidden){cancelAnimationFrame(tick);tick=0}
   else{prevTime=performance.now();request()}
 }
 document.addEventListener('visibilitychange',()=>suspend(asleep))
 function loop(now){
  const dt=Math.min(.09,(now-prevTime)*.001);prevTime=now
  if(levelTween){
    const k=T.MathUtils.clamp((now-levelTween.start)/levelTween.duration,0,1)
    progress=T.MathUtils.lerp(levelTween.from,goal,ease(k))
    if(k>=1)levelTween=null
    place();sync()
  }
  if(drsTween){
    const k=T.MathUtils.clamp((now-drsTween.start)/drsTween.duration,0,1)
    drs=T.MathUtils.lerp(drsTween.from,flap,ease(k));if(k>=1)drsTween=null;place()
  }
  if(move){
    const {end,from,to,origin,start,duration}=move,k=ease(T.MathUtils.clamp((now-start)/duration,0,1))
    controls.target.lerpVectors(origin,end.target,k)
    const dist=T.MathUtils.lerp(from.radius,end.dist,k),phi=T.MathUtils.lerp(from.phi,to.phi,k),theta=T.MathUtils.lerp(from.theta,to.theta,k)
    cam.position.setFromSphericalCoords(dist,phi,theta).add(controls.target)
    if(k>=1)move=null
    controls.update()
  }else if(orbit){
   const rel=cam.position.clone().sub(controls.target).applyAxisAngle(up,dt*.26)
   cam.position.copy(controls.target).add(rel);controls.update()
  }
  if(shot){
    if(view==='photo'&&(cam.position.distanceToSquared(photoPosition)>1e-8||controls.target.distanceToSquared(photoCenter)>1e-8))userMoved()
    const distance=cam.position.length()
    cam.near=Math.max(.008,distance-8);cam.far=distance+24
    cam.updateProjectionMatrix();cam.lookAt(controls.target);cam.rotateZ(shot.pose[2]*Math.PI/180)
  }
  cam.updateMatrixWorld()
  // The scale jump during a preset is a dolly, not a user's zoom gesture.
  const magnification=move?1:baseDist/cam.position.distanceTo(controls.target)
  ui.scale(magnification)
  const lightingTarget=wind?1:0
  night=reduce?lightingTarget:T.MathUtils.damp(night,lightingTarget,9,dt)
  if(Math.abs(night-lightingTarget)<.004)night=lightingTarget
  env.surface(!stop&&!solo&&!scope&&!inside&&(!wind||layer==='all'),night,wind&&layer==='rear'?night:0,pair)
  if(wind)ui.air.annotate(cam,!pair&&!move&&!orbit&&!drsTween&&view==='iso'&&Math.abs(magnification-1)<.008)
  if(pair)renderTwins(dt)
  else{
   if(wind)tunnel.update(dt,drs,W,H)
   render.render(scene,cam)
  }
  tick=0
  if(move||levelTween||drsTween||orbit||(wind&&!paused)||night!==lightingTarget)request()
 }
 place();cam.position.set(-4,2.8,6);adjust();sync()
 return {matchPhoto,setWing,windMode,windPause,windSpeed,suspend,helmet:on=>{helmet=on;place();env.invalidate();request()},tire:code=>{tint(null);K.setCompound(code);tint(stop?.macro?null:focus);request()},visit,macro,locate,pose,level,clear,showFocus,isolate,group,skin,zoom,driver,adjust,nudge,switchDRS,toggleSpin:()=>setSpin(!orbit),
  reset:()=>{clear(false);flap=drs=0;drsTween=null;levelTween=null;progress=goal=0;place();pose('iso')},
  get size(){return [W,H]},get info(){return render.info.render}}
}
