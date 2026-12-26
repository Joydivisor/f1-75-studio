// Project labelled surfaces with depth testing. Join only visible boundaries
// into polylines. No photographic input or AI segmentation is involved.
import {build as bundle} from 'esbuild'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {chromium} from 'playwright'
const poses=JSON.parse(readFileSync('src/angles.json','utf8'))
const args=process.argv.slice(2)
const chosen=args.length?args:Object.keys(poses)
const out='compare/geometry'
mkdirSync(out,{recursive:true})
function contourViewer(build){
 const K=build(),{T,car}=K
 const v=x=>new T.Vector3(...x),center=v([0,.36,0])
 const gfx=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'low-power'})
 const stage=new T.Scene()
 stage.add(car)
 const m=new Map()
 for(const p of K.parts){
   const n=p.name,cat=p.userData.cat
   let id=cat
   if(/^(tire|cover|nut|deflector|wingMain|wingSecond|wingThird|wingTop|wingEnd|wingDive|rearMain|rearEnd|drs|beamWing|nose|sensor|monocoque|airbox|helmet|bonnet|mirror|tcamera|halo|floorStay)/.test(n))id=n
   if(/^gills/.test(n))id='side-vents'
   if(/^cowlGill/.test(n))id='vertical-vents'
   if(!m.has(id)){
    let color=new T.Color().setRGB((m.size+1)/255,0,0)
    m.set(id,new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}))
   }
   p.traverse(o=>{
    if(!o.isMesh)return
    if(o.material.transparent&&o.material.map){o.visible=false;return}
    o.material=m.get(id)
   })
 }
 function lines(pix,w,h){
   const edges=[new Map(),new Map()],base=w+1
   function add(a,b,p,q){
    if(a===b)return
    const map=edges[a===0||b===0?0:1]
    if(!map.has(p))map.set(p,new Set())
    if(!map.has(q))map.set(q,new Set())
    map.get(p).add(q);map.get(q).add(p)
   }
   for(let j=0;j<h;j++){
    const offset=(h-j-1)*w
    for(let i=0;i<w;i++){
      const k=4*(offset+i),a=pix[k],start=j*base+i
      if(i+1<w)add(a,pix[k+4],start+1,start+base+1)
      if(j+1<h)add(a,pix[k-4*w],start+base,start+base+1)
    }
   }
   const x=p=>p%base,y=p=>Math.floor(p/base)
   function compress(path,lo,hi,output){
     if(hi<=lo+1){output.push(path[hi]);return}
     const a=path[lo],b=path[hi]
     const u=x(b)-x(a),v=y(b)-y(a),r=u*u+v*v
     let best=.92*.92,pivot=-1
     for(let j=lo+1;j<hi;j++){
       const dx=x(path[j])-x(a),dy=y(path[j])-y(a),t=r?Math.min(1,Math.max(0,(u*dx+v*dy)/r)):0
       const d=(dx-t*u)**2+(dy-t*v)**2
       if(d>best){best=d;pivot=j}
     }
     if(pivot===-1)output.push(path[hi])
     else {compress(path,lo,pivot,output);compress(path,pivot,hi,output)}
   }
   function series(map,k){
     let result='',used=0
     function trace(start){
      const path=[start]
      let a=start
      while(map.get(a)?.size){
        const b=map.get(a).values().next().value
        map.get(a).delete(b);map.get(b).delete(a)
        a=b;path.push(a)
        if(a===start||map.get(a).size!==1)break
      }
      if(path.length<(k?23:10))return
      const small=[path[0]]
      compress(path,0,path.length-1,small)
      if(small.length<=1)return
      used+=path.length
      result+='M'+small.map(p=>x(p)+' '+y(p)).join(' ')+(small[0]===small.at(-1)?'Z':'')
     }
     for(const [idx,all] of map)if(all.size!==2)while(all.size)trace(idx)
     for(const [idx,all] of map)while(all.size)trace(idx)
     return {d:result,used}
   }
   return edges.map(series)
 }
 window.contour=c=>{
   K.align(c)
   const d=c.pose[6],f=c.pose[3],h=c.window[0],width=3000,height=h*2
   const cam=new T.PerspectiveCamera(Math.atan(h*.5/(f*d))*360/Math.PI,1500/h,d-7,d+24)
   cam.position.copy(center).addScaledVector(v(c.axes[2]),d);cam.up.copy(v(c.axes[1]));cam.lookAt(center)
   cam.setViewOffset(1500,h,750-c.pose[4],h/2-c.pose[5],1500,h)
   const buffer=new T.WebGLRenderTarget(width,height,{depthBuffer:true,magFilter:T.NearestFilter})
   const data=new Uint8Array(width*height*4)
   gfx.setRenderTarget(buffer);gfx.render(stage,cam)
   gfx.readRenderTargetPixels(buffer,0,0,width,height,data)
   gfx.setRenderTarget(null);buffer.dispose()
   return lines(data,width,height)
 }
}
const script=await bundle({stdin:{contents:"import {build} from './src/model.js'\n;("+contourViewer.toString()+")(build)",resolveDir:process.cwd()},platform:'browser',write:false,bundle:true,format:'iife'})
const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true,args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({offline:true})
 await p.addScriptTag({content:script.outputFiles[0].text})
 for(const id of chosen){
   const c=poses[id]
   const [boundary,inner]=await p.evaluate(c=>window.contour(c),c)
   if(boundary.used<3000||inner.used<1000)throw Error('Empty silhouette '+id)
   const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1500" height="'+c.window[0]+'" viewBox="0 0 3000 '+(c.window[0]*2)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"><defs><path id="outer" d="'+boundary.d+'"/><path id="inner" d="'+inner.d+'"/></defs><g stroke="#09242f" opacity=".82"><use xlink:href="#outer" stroke-width="8.3"/><use xlink:href="#inner" stroke-width="4.6"/></g><use xlink:href="#inner" stroke="#fff9df" opacity=".85" stroke-width="2.14"/><use xlink:href="#outer" stroke="#42f5ec" stroke-width="4.55"/></svg>'
   writeFileSync(join(out,'o'+id+'.svg'),svg)
   console.log('Outline',id,boundary.used,inner.used,svg.length)
 }
}finally{await b.close()}
