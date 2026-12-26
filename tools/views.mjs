// Generate pose-selector, assembly and editorial thumbnails with the same
// offline WebGL viewer used in index.html. Does not fetch any images.
import {build as bundle} from 'esbuild'
import {writeFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
function generate({build,viewer,tour,macros}){
 const K=build()
 const canvas=document.createElement('canvas')
 canvas.style.cssText='width:660px;height:370px;background:none;display:block'
 document.body.appendChild(canvas)
 const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:true,powerPreference:'high-performance',alpha:true})
 if(!gl)throw Error('WebGL 2 required to generate view previews')
 const no=()=>{}
 const context={panel:()=>false,disassembled:()=>false,scale:no,pose:no,photoSize:no,state:no,tip:no,spin:no,select:no,out:no,over:no}
 const v=viewer(K,canvas,context)
 const preview=document.createElement('canvas'),ctx=preview.getContext('2d')
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 async function capture(label,solid){
   await frame();await frame()
   preview.width=300;preview.height=168
   if(solid){ctx.fillStyle='#ecedf0';ctx.fillRect(0,0,preview.width,preview.height)}
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(canvas,0,0,preview.width,preview.height)
   const sample=ctx.getImageData(0,0,preview.width,preview.height).data
   let dark=0
   for(let i=0;i<sample.length;i+=4)if(sample[i+3]>100&&sample[i+1]<150)dark++
   if(dark<90)throw Error('Empty view: '+label+' ('+dark+')')
   return preview.toDataURL('image/webp',.91)
 }
 async function run(){
  const collection={}
  for(const name of ['iso','front','side','rear','top','floor','cut','driver']){
   if(name==='cut')v.skin()
   else if(name==='driver')v.driver()
   else v.pose(name,0)
   collection[name]=await capture(name,name==='driver')
  }
  v.reset()
  for(const cat of new Set(K.parts.map(p=>p.userData.cat))){
    v.group(cat)
    collection["group-"+cat]=await capture(cat,false)
  }
  for(const m of macros){
    v.macro(K.parts.find(p=>p.name===m.part),m)
    collection['macro-'+m.id]=await capture('macro-'+m.id,true)
  }
  for(let i=0;i<tour.length;i++){
    v.visit(tour[i])
    collection['story'+i]=await capture('story'+i,true)
  }
  return collection
 }
 window.viewProofs=run
}
const script=['import {build} from "./src/model.js"','import {viewer} from "./src/viewer.js"','import {tour} from "./src/tour.js"','import macros from "./src/macros.json"',';('+generate.toString()+')({build,viewer,tour,macros})'].join('\n')
const {outputFiles}=await bundle({stdin:{contents:script,resolveDir:process.cwd()},loader:{'.bin':'binary'},write:false,bundle:true,format:'iife'})
const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
try{
 const p=await b.newPage({offline:true,serviceWorkers:'block',viewport:{width:1024,height:720},reducedMotion:'reduce'})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('Geometry changed.'))console.log(m.text().slice(0,420))})
 p.on('pageerror',e=>console.log(e.message))
 await p.addScriptTag({content:outputFiles[0].text})
 const data=await p.evaluate(()=>window.viewProofs())
 const json=JSON.stringify(data)
 if(process.argv.includes('--review')){
  mkdirSync('work/tiles',{recursive:true})
  for(const [key,value] of Object.entries(data))writeFileSync('work/tiles/'+key+'.webp',Buffer.from(value.split(',')[1],'base64'))
 }
 writeFileSync('src/previews.json',json)
 console.log('Saved',Object.keys(data).length,'view previews',json.length,'bytes')
}finally{await b.close()}
