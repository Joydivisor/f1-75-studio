// Project the website mesh at the pinhole cameras in src/angles.json.
// node tools/render-matches.mjs --width=2250 --ss=1.6 --output=compare/studio --prefix=s
import {build as bundle} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {chromium} from 'playwright'
const args=process.argv.slice(2)
const param=(name,fallback)=>args.find(s=>s.startsWith('--'+name+'='))?.split('=')[1]||fallback
const out=param('output','compare/studio'),src=param('src','src'),prefix=param('prefix','s'),width=Number(param('width',1500)),ss=Number(param('ss',1))
mkdirSync(out,{recursive:true})
let list=args.filter(s=>!s.startsWith('--'))
const cameras=JSON.parse(readFileSync('src/angles.json','utf8'))
if(!list.length)list=Object.keys(cameras)
function run({build,studio,lighting,light}){
 const K=build(),{T,car}=K,can=document.createElement('canvas')
 document.body.style.margin=0;document.body.appendChild(can)
 const env=studio(can),{cam,render,scene,shadow}=env
 const v=a=>new T.Vector3(...a)
 const ctr=v([0,.36,0])
 scene.add(car)
 if(env.present)env.present(car)
 let verts=0,tris=0
 car.traverse(o=>{if(o.isMesh){verts+=o.geometry.attributes.position.count;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}})
 console.log('Vertices',verts,'indices as triangles',tris,'bake',light.length)
 if(lighting)lighting(K,env,{value:1})
 else if(light.length===verts){
  let i=0
  car.traverse(o=>{
   if(!o.isMesh)return
   const n=o.geometry.attributes.position.count
   o.geometry.setAttribute('accessibility',new T.Uint8BufferAttribute(light.subarray(i,i+n),1,true));i+=n
   o.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float accessibility;varying float vLight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLight=accessibility;')
    shader.fragmentShader='varying float vLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=vLight;\n#include <opaque_fragment>')
   }
  })
 }
 window.draw=({c,width,ss,bg,isolated,plain})=>{
  const {window:[h],pose:[,,,f,cx,cy,d],axes:[right,up,view],tire}=c,w=1500
  const ww=Math.round(width*ss),hh=Math.round(ww*h/w)
  render.setSize(ww,hh)
  cam.position.copy(ctr).addScaledVector(v(view),d);cam.up.copy(v(up));cam.lookAt(ctr)
  cam.near=Math.max(.001,d-7);cam.far=d+24;cam.aspect=w/h
  cam.fov=Math.atan(h*.5/(f*d))*360/Math.PI
  cam.setViewOffset(w,h,w*.5-cx,h*.5-cy,w,h);cam.updateProjectionMatrix()
  if(K.setCompound)K.setCompound(tire)
  if(K.align)K.align(plain?null:c)
  if(isolated)for(let p of K.parts)p.visible=isolated.split(',').some(s=>s===p.name||s===p.userData.cat)
  shadow.visible=!isolated
  if(env.surface)env.surface(!isolated,0)
  if(env.invalidate)env.invalidate()
  scene.background=new T.Color(bg)
  render.render(scene,cam)
  let paper=document.createElement('canvas');paper.width=width;paper.height=Math.round(width*h/w)
  let g=paper.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(can,0,0,paper.width,paper.height)
  return paper.toDataURL('image/jpeg',.98).split(',')[1]
 }
}
const has=existsSync(src+'/lighting.js')
const contents=`import {build} from './${src}/model.js'
import {studio} from './${src}/studio.js'
import light from './${src}/light.bin'
${has?"import {lighting} from './"+src+"/lighting.js'":"const lighting=null"}
;`+'('+run.toString()+')({build,studio,lighting,light})'
const js=await bundle({stdin:{contents,resolveDir:process.cwd()},loader:{'.bin':'binary'},write:false,bundle:true,format:'iife'})
const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
try{
 const p=await b.newPage({offline:true,viewport:{width:1500,height:1000}})
 p.on('console',m=>{if(m.type()!=='warning'||!m.text().includes('ReadPixels'))console.log(m.text())})
 p.on('pageerror',e=>console.error(e))
 await p.addScriptTag({content:js.outputFiles[0].text})
 for(const id of list){
  const a=await p.evaluate(o=>window.draw(o),{c:cameras[id],width,ss,bg:parseInt(param('bg','eef0f3'),16),isolated:param('parts',''),plain:args.includes('--plain')})
  writeFileSync(join(out,prefix+id+'.jpg'),Buffer.from(a,'base64'));console.log(id)
 }
}finally{await b.close()}
