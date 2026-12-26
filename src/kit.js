import {finishes} from './finishes.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const V=T.Vector3,PI=Math.PI
export function createKit(){
 const car=new T.Group();car.name='Ferrari F1-75 • 16 / FRA 2022'
 const parts=[]
 function part(cat,id,zh,en,delta=[0,0,0]){
  if(parts.some(p=>p.name===id))throw Error('Duplicate node '+id)
  const p=new T.Group();p.name=id;p.userData={cat,id,zh,en,delta}
  car.add(p);parts.push(p);return p
 }
 function tex(w,h,f){
  let c=document.createElement('canvas');c.width=w;c.height=h
  f(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
 }
 const mat=(c,r=.42,m=.15,other={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide,...other})
 const {red,scarlet,deep,carbon,grid,uvScales}=finishes(T,tex,mat)
 const M={red,scarlet,deep,carbon,
  black:mat(0x101219,.356,.239),
  rubber:mat(0x1a191d,.8,0),silver:mat(0xbabec3,.27,.8),dark:mat(0x393c42,.36,.65),
  white:mat(0xfffef6,.33,.09),gold:mat(0xc2964b,.31,.66),void:mat(0x08090b,.75,.01),
  titanium:mat(0x786e62,.29,.76),yellow:mat(0xffcb17,.38,.06),leather:mat(0x242226,.77,.02)}
 Object.entries(M).forEach(([name,m])=>m.name=name)
 function mesh(p,g,m){let o=new T.Mesh(g,m);p.add(o);return o}
 function box(p,m,pos,size,r=0){
  let o=mesh(p,r?new RoundedBoxGeometry(...size,2,r):new T.BoxGeometry(...size),m)
  o.position.fromArray(pos);return o
 }
 function cyl(p,m,pos,r,len,axis='z',n=32){
  let o=mesh(p,new T.CylinderGeometry(r,r,len,n),m);o.position.fromArray(pos)
  if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=-PI/2
  return o
 }
 function tube(p,m,pts,r,n=32,s=8){
  const points=pts.map(q=>q.isVector3?q:new V(...q))
  const curve=points.length===2?new T.LineCurve3(...points):new T.CatmullRomCurve3(points)
  return mesh(p,new T.TubeGeometry(curve,points.length===2?1:n,r,s,false),m)
 }
 function surf(p,m,nu,nv,fn){
  const xyz=[],uv=[],ids=[]
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
   let u=i/nu,v=j/nv,q=fn(u,v)
   if(q.isVector3)xyz.push(q.x,q.y,q.z);else xyz.push(...q)
   uv.push(u,v)
   if(i<nu&&j<nv){let a=i*(nv+1)+j,b=a+nv+1;ids.push(a,b,b+1,a,b+1,a+1)}
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();grid(g,nu,nv)
  return mesh(p,g,m)
 }
 function decal(p,draw,fn,w=1024,h=512,nu=32,nv=16){
   const texture=tex(w,h,draw)
   const ink=mat(0xf5f5f3,.346,.026,{map:texture,transparent:true,alphaTest:.16,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
   ink.forceSinglePass=true
   return surf(p,ink,nu,nv,fn)
 }
 function label(text,color='#fff',font='bold 160px Arial',ital=false){
  return (c,w,h)=>{
    c.save();c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    const f=c.measureText(text)
    c.translate(w/2,h/2);c.scale(w*.91/(f.width||1),h*.78/(f.actualBoundingBoxAscent+f.actualBoundingBoxDescent||115))
    if(ital)c.transform(1,0,-.19,1,0,0)
    c.fillText(text,0,(f.actualBoundingBoxAscent-f.actualBoundingBoxDescent)/2);c.restore()
  }
 }
 // Cubic interpolation of longitudinal section data. Limit slopes at extrema.
 function row(data,x){
  let j=0;while(j<data.length-2 && x>data[j+1][0])j++
  let a=data[j],b=data[j+1],span=b[0]-a[0],t=T.MathUtils.clamp((x-a[0])/span,0,1),out=[]
  for(let k=1;k<a.length;k++){
   let slope=(l,r)=>(r[k]-l[k])/(r[0]-l[0])
   let mid=(q,r)=>q*r<=0?0:2*q*r/(q+r),d=slope(a,b)
   let d1=j?mid(slope(data[j-1],a),d):d,d2=j+2<data.length?mid(d,slope(b,data[j+2])):d
   out.push(a[k]+(b[k]-a[k])*t*t*(3-2*t)+span*t*(1-t)*((1-t)*d1-t*d2))
  }
  return out
 }
 // Flatten each pickable node separately. Geometry and material boundaries stay available for export.
 function prepare(){
   uvScales(car)
   car.updateMatrixWorld(true)
   for(const part of parts){
     const batches=new Map(),inv=part.matrixWorld.clone().invert()
     part.traverse(o=>{
      if(!o.isMesh||Array.isArray(o.material)||o.isInstancedMesh||o.parent.userData.movingStrut)return
      const g=o.geometry
      const k=(o.userData.underHelmet?'hood-':'')+o.material.uuid+'-'+!!g.index+'-'+Object.keys(g.attributes).sort().join(',')
      if(!batches.has(k))batches.set(k,[])
      batches.get(k).push(o)
     })
     for(let os of batches.values()){
       if(os.length<2)continue
       const geos=os.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)))
       let g=mergeGeometries(geos)
       if(g){let merged=mesh(part,g,os[0].material);if(os[0].userData.underHelmet)merged.userData.underHelmet=true;merged.name=part.name+' '+(merged.material.name||'detail');os.forEach(o=>o.removeFromParent())}
       geos.forEach(g=>g.dispose())
     }
     part.updateMatrixWorld(true)
     part.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();if(!isFinite(o.geometry.boundingSphere.radius))throw Error(part.name+' invalid geometry')}})
   }
 }
 return {T,part,parts,car,M,mat,mesh,box,cyl,tube,surf,tex,decal,label,row,prepare}
}
