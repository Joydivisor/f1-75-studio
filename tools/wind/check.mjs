// Validate the packed path segments against every triangle of the exported
// car. Interval bounds account for both changing paths and a rotating flap.
import {triangles,movePart,moving,rate} from './grid.mjs'
import * as T from 'three'
const {max,min,hypot,floor}=Math
const cell=(x,y,z)=>x*1000000+y*1000+z
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
const D=new T.Vector3(),E=new T.Vector3()
const tri=new T.Triangle(A,B,C)
const temp=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3(),hit=new T.Vector3()
const ray=new T.Ray()
function segSq(a,b){
  p.subVectors(E,D);q.subVectors(b,a);r.subVectors(D,a)
  const aa=p.lengthSq(),bb=q.lengthSq(),ab=p.dot(q),ar=p.dot(r),br=q.dot(r)
  const den=aa*bb-ab*ab
  let s=den>1e-24?max(0,min(1,(ab*br-ar*bb)/den)):0
  const t=bb>1e-24?(s*ab+br)/bb:0
  if(t<=0){s=max(0,min(1,-ar/aa));return r.addScaledVector(p,s).lengthSq()}
  if(t>=1){s=max(0,min(1,(ab-ar)/aa));return r.addScaledVector(p,s).sub(q).lengthSq()}
  return r.addScaledVector(p,s).addScaledVector(q,-t).lengthSq()
}
function dist(){
  ray.origin.copy(D);ray.direction.subVectors(E,D).normalize()
  if(ray.intersectTriangle(A,B,C,false,hit)&&hit.distanceToSquared(D)<=D.distanceToSquared(E))return 0
  let u=min(tri.closestPointToPoint(D,temp).distanceToSquared(D),tri.closestPointToPoint(E,temp).distanceToSquared(E))
  return Math.sqrt(min(u,segSq(A,B),segSq(A,C),segSq(B,C)))
}
function pose(t,P,a,sign){
  P.set(a[0],a[1]+t*(a[3]-a[1]),sign*(a[2]+t*(a[4]-a[2])))
}
const A0=A.clone(),B0=B.clone(),C0=C.clone()
const shift=u=>hypot(u[1]-u[3],u[2]-u[4])
export function verify(mesh,paths,gap=.004,locked=null,sides=[-1,1]){
  const items=new Map(),bad=new Map()
  let tested=0,seg=0,tris=0,frame=0
  for(const {id,path,slot} of paths)for(const z of sides)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dy=max(shift(a),shift(b))
    const x0=a[0]-gap,x1=b[0]+gap
    const y0=min(a[1],a[3],b[1],b[3])-gap,y1=max(a[1],a[3],b[1],b[3])+gap
    const z0=min(a[2]*z,a[4]*z,b[2]*z,b[4]*z)-gap,z1=max(a[2]*z,a[4]*z,b[2]*z,b[4]*z)+gap
    const it={x0,x1,y0,y1,z0,z1,a,b,id,dy,z,slot,stamp:0}
    for(let X=floor((x0+5)*20);X<=floor((x1+5)*20);X++)for(let Y=floor((y0+.4)*25);Y<=floor((y1+.4)*25);Y++)
      for(let Z=floor((z0+2)*25);Z<=floor((z1+2)*25);Z++){
        const key=cell(X,Y,Z)
        let bucket=items.get(key)
        if(!bucket){bucket=[];items.set(key,bucket)}
        bucket.push(it)
      }
    seg++
  }
  triangles(mesh,(x,y,z,X,Y,Z,U,V,W,part)=>{
    tris++
    const dynamic=moving(part)
    let y0=min(y,Y,V),y1=max(y,Y,V),x0=min(x,X,U),x1=max(x,X,U),z0=min(z,Z,W),z1=max(z,Z,W)
    let speed=0,ready=false
    if(dynamic){
      A0.set(x,y,z);B0.set(X,Y,Z);C0.set(U,V,W)
      speed=max(rate(A0,part),rate(B0,part),rate(C0,part))
      x0-=speed;x1+=speed;y0-=speed;y1+=speed
    }
    const ii=floor((x0+5)*20),ie=floor((x1+5)*20),jj=floor((y0+.4)*25),je=floor((y1+.4)*25),kk=floor((z0+2)*25),ke=floor((z1+2)*25)
    for(let i=ii;i<=ie;i++)for(let j=jj;j<=je;j++)for(let k=kk;k<=ke;k++){
      const bucket=items.get(cell(i,j,k))
      if(!bucket)continue
      for(const it of bucket){
        if(it.stamp===tris||x1<it.x0||x0>it.x1||y1<it.y0||y0>it.y1||z1<it.z0||z0>it.z1)continue
        it.stamp=tris
        const prev=bad.get(it.id)
        if(prev&&prev.dist<=1e-9)continue
        if(!ready&&!dynamic){A.set(x,y,z);B.set(X,Y,Z);C.set(U,V,W);ready=true}
        tested++
        // A distance lower bound for the entire interval follows from
        // the maximum speed of either segment endpoint and mesh vertex.
        function check(t0,t1){
          frame++
          const t=.5*(t0+t1),bound=(t1-t0)*.5*(speed+it.dy)
          if(dynamic){movePart(t,part,A,A0);movePart(t,part,B,B0);movePart(t,part,C,C0)}
          pose(t,D,it.a,it.z);pose(t,E,it.b,it.z)
          const d=dist()
          if(!Number.isFinite(d))throw Error("Invalid segment distance")
          if(d-bound>gap)return
          if(d<=gap||bound<.000002){
            const record=bad.get(it.id)
            if(!record||d<record.dist)bad.set(it.id,{dist:d,x:it.a[0],t,part})
            return
          }
          check(t0,t);check(t,t1)
        }
        check(locked??(it.slot?.68:0),locked??1)
      }
    }
  })
  return {tris,seg,tested,frame,bad}
}
// Extra topology checks. A strand above the wing can be collision free,
// but it is not a jet through the slot. The closed flap MUST block each
// injection path. A short virtual extension of a cooling trace MUST meet
// the back of the radiator at -562 mm. None of the extensions is drawn.
export function verifyPorts(mesh,paths){
  const jets=paths.filter(p=>p.slot)
  const feeds=paths.filter(p=>p.duct).map(p=>{
    const yz=p.path.at(-1).slice(1)
    return {...p,path:[[-.565,...yz],[-.558,...yz]]}
  })
  const flap=mesh.filter(m=>m.id==='drs')
  const panels=mesh.filter(m=>m.id==='podL'||m.id==='podR')
  for(const sign of [-1,1]){
    const closed=verify(flap,jets,.00001,0,[sign]).bad
    const back=verify(panels,feeds,.00001,0,[sign]).bad
    for(const p of jets)if(!closed.has(p.id))throw Error('Bypass outside the DRS slot: '+p.id)
    for(const p of feeds){
      const [,height,span]=p.path[0]
      if(!back.has(p.id)||height<.500||height>.556||span<.330||span>.603)
        throw Error('Cooling tracer misses the heat exchanger: '+p.id)
    }
  }
  if(!jets.length||!feeds.length)throw Error('Missing DRS or sidepod tracer')
  return {jets:jets.length,feeds:feeds.length}
}

// Directional regression checks for the displayed lessons, independent
// of the absolute strengths in the prescribed field. The samples are the
// quantised trajectories and transit times read by the ribbon shader.
export function checkFlow(paths){
  const lines=new Map(paths.map(p=>[p.id,p.path]))
  const at=(id,x)=>{
    const a=lines.get(id)
    return a[Math.round((x-a[0][0])/.02)]
  }
  const rise=(id,x0,x1,j=1)=>at(id,x1)[j]-at(id,x0)[j]
  const forwardSpeed=(id,x)=>.16/rise(id,x-.08,x+.08,5)
  const requireFlow=(pass,msg)=>{if(!pass)throw Error('Unexpected flow around '+msg)}
  requireFlow(rise('frontF',-2.82,-2.23)>0,'front flap')
  // At the front axle, test against the tyre's bounding box rather than
  // inferring three-way separation just because the lines do not collide.
  requireFlow(at('frontC',-1.8)[2]<.65&&at('tyreTop',-1.8)[1]>.72&&at('tyreOut',-1.8)[2]>1,'front tyre')
  requireFlow(at('channel',0)[1]>at('sill3',0)[1]&&rise('sill3',-.84,-.32)<0&&
    rise('sill3',0,1.16,2)<0,'sidepod')
  for(const id of ['intake','throat','expansion']){
    const peak=forwardSpeed(id,.55)
    requireFlow(peak>forwardSpeed(id,-1)&&peak>forwardSpeed(id,2.12)&&rise(id,.55,2.22)>0,'floor '+id)
  }
  const wake=(id,j)=>rise(id,2.3,3.2,j)
  const shut=wake('suction2',1),open=wake('suction2',3)
  requireFlow(shut>open&&open>0,'rear wing')
  for(const p of paths)if(p.slot)requireFlow(wake(p.id,3)<shut,'slot '+p.id)
  return {shut,open}
}
