// Recreate the registered reference viewports with local, unmodified
// photographs. Re-encodes only the displayed frame, without colour or
// perspective corrections. The source index is src/photos.json.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {photos}=require('../src/photos.json'),cameras=require('../src/angles.json')
const args=process.argv.slice(2)
const local=file=>pathToFileURL(path.resolve(file)).href
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
try{
 const p=await b.newPage({offline:true,viewport:{width:1500,height:1000}})
 for(const dir of ['photo','thumb'])fs.mkdirSync('compare/'+dir,{recursive:true})
 await p.goto(local('src/template.html'))
 for(const f of photos){
  if(args.length&&!args.includes(String(f.id)))continue
  const src=local('work/sources/original'+f.id+'.png')
  const [h,x,y,w]=cameras[f.id].window
  const [ow,oh]=f.original
  if(x<0||x+1500>w+.5||y<0||y+h>w*oh/ow+1)throw Error('Source boundary error '+f.id)
  await p.setContent('<style>body{margin:0;overflow:hidden}img{display:block;position:fixed;transform-origin:0 0;max-width:none;max-height:none}</style><img id="source" src="'+src+'">')
  const dim=await p.evaluate(async()=>{let i=document.querySelector('img');await i.decode();return [i.naturalWidth,i.naturalHeight]})
  if(dim[0]!==ow||dim[1]!==oh)throw Error('Reference dimensions do not match '+f.id)
  const width=Math.min(4160,Math.round(ow*1500/w))
  for(const k of [width,378]){
    const s=k/1500,thumb=k!==width
    await p.setViewportSize({width:k,height:Math.round(h*s)})
    await p.locator('img').evaluate((img,[s,x,y,w])=>Object.assign(img.style,{width:w*s+'px',left:-x*s+'px',top:-y*s+'px'}),[s,x,y,w])
    await p.screenshot({path:'compare/'+(thumb?'thumb/t':'photo/p')+f.id+'.jpg',type:'jpeg',quality:thumb?87:97})
  }
  console.log('Photo',f.seq,f.id,dim,width,f.code)
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
