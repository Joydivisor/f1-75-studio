// Generate view-independent light accessibility for the assembled model.
// Rasterise the scene along a Fibonacci sphere and accumulate the visible
// cosine-weighted solid angle per vertex, including both sides of thin skins.
import {build as bundle} from 'esbuild'
import {writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
function calculate({car,T},n){
 const items=[]
 car.updateMatrixWorld(true)
 let vertices=0,triangles=0
 car.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld)
  items.push({g,o})
  vertices+=g.attributes.position.count
  if(!o.material.transparent)triangles+=(g.index?.count||g.attributes.position.count)/3
 })
 let pts=new Float32Array(vertices*3),normals=new Float32Array(vertices*3)
 const faces=new Uint32Array(triangles*3)
 let base=0,index=0
 for(const {o,g} of items){
  const pos=g.attributes.position
  pts.set(pos.array,3*base);normals.set(g.attributes.normal.array,3*base)
  if(!o.material.transparent){
    if(g.index){const ids=g.index.array;for(let i=0;i<ids.length;i++)faces[index++]=base+ids[i]}
    else for(let i=0;i<pos.count;i++)faces[index++]=base+i
  }
  base+=pos.count
 }
 const w=1152,pixels=w/6.65,map=new Float32Array(w*w)
 let fields=Array.from({length:7},()=>new Float32Array(vertices))
 const [xs,ys,zs,l,r,ls,rs]=fields
 for(let j=0;j<n;j++){
  const yy=2*(j+.5)/n-1,rad=Math.sqrt(1-yy*yy),ang=j*2.39996323
  const sn=Math.sin(ang),cs=Math.cos(ang),xx=cs*rad,zz=sn*rad
  for(let i=0;i<vertices;i++){
   let x=pts[i*3]+.31,y=pts[i*3+1]-.48,z=pts[i*3+2]
   xs[i]=(x*sn-z*cs)*pixels+w*.5
   ys[i]=(y*rad-yy*(x*cs+z*sn))*pixels+w*.5
   zs[i]=x*xx+y*yy+z*zz
  }
  map.fill(-5)
  for(let i=0;i<index;i+=3){
   const a=faces[i],b=faces[i+1],c=faces[i+2]
   const ax=xs[a],ay=ys[a],bx=xs[b],by=ys[b],cx=xs[c],cy=ys[c]
   const x0=Math.ceil(Math.min(ax,bx,cx)),x1=Math.floor(Math.max(ax,bx,cx))
   const y0=Math.ceil(Math.min(ay,by,cy)),y1=Math.floor(Math.max(ay,by,cy))
   if(x1<x0||y1<y0)continue
   const u=bx-ax,v=by-ay,s=cx-ax,t=cy-ay
   const det=u*t-v*s
   if(!det)continue
   const inv=1/det,za=zs[a],zb=zs[b]-za,zc=zs[c]-za
   for(let yp=y0;yp<=y1;yp++)for(let xp=x0;xp<=x1;xp++){
    const i1=(t*(xp-ax)-s*(yp-ay))*inv
    const i2=(u*(yp-ay)-v*(xp-ax))*inv
    if(i1>=0&&i2>=0&&i1+i2<=1){
     let z=za+zb*i1+zc*i2,px=yp*w+xp
     if(z>map[px])map[px]=z
    }
   }
  }
  for(let i=0;i<vertices;i++){
    const cos=normals[3*i]*xx+normals[3*i+1]*yy+normals[3*i+2]*zz
    const wt=Math.abs(cos)*(.84+.28*yy)
    const a=Math.round(xs[i])+Math.round(ys[i])*w
    const dz=map[a]-zs[i]
    const shade=dz<.005/Math.max(.2,Math.abs(cos))?0:1/(1+dz*dz*2.2)
    if(cos>0){l[i]+=wt*shade;ls[i]+=wt}else{r[i]+=wt*shade;rs[i]+=wt}
  }
 }
 const result=new Uint8Array(vertices)
 for(let i=0;i<vertices;i++){
   const k=Math.min(l[i]/(ls[i]||1),r[i]/(rs[i]||1))
   result[i]=Math.round(255*(.255+.745*Math.pow(1-k,1.68)))
 }
 // Edge-aware smoothing in the one-ring of each vertex removes sampling noise.
 const sum=new Float32Array(vertices),total=new Float32Array(vertices)
 for(let pass=0;pass<2;pass++){
  sum.fill(0);total.fill(0)
  for(let i=0;i<index;i+=3)for(let k=0;k<3;k++){
    let a=faces[i+k],b=faces[i+(k+1)%3]
    let f=1/(1+.00036*(result[a]-result[b])**2)
    sum[a]+=result[b]*f;sum[b]+=result[a]*f;total[a]+=f;total[b]+=f
  }
  for(let i=0;i<vertices;i++)result[i]=Math.round((result[i]*2+sum[i])/(total[i]+2))
 }
 let str=''
 for(let i=0;i<vertices;i+=32000)str+=String.fromCharCode(...result.subarray(i,i+32000))
 return btoa(str)
}
const js=await bundle({stdin:{contents:"import {build} from './src/model.js';window.bake=n=>("+calculate.toString()+")(build(),n)",resolveDir:process.cwd()},write:false,bundle:true,format:'iife'})
const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
try{
 const p=await b.newPage({offline:true})
 await p.addScriptTag({content:js.outputFiles[0].text})
 const data=await p.evaluate(n=>window.bake(n),Number(process.argv[2]||48))
 writeFileSync('src/light.bin',Buffer.from(data,'base64'))
 console.log('Stored ambient lighting on',Buffer.from(data,'base64').length,'vertices.')
}finally{await b.close()}
