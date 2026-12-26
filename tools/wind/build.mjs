// Run after exporting the assembled GLB, before building the offline site.
// node tools/wind/build.mjs [--check] [--model=path] [--output=path]
// --check validates the packed file against a fresh deterministic rebuild.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {loadMesh,voxelise,solve,velocities} from './grid.mjs'
import {pack,seeds,trace} from './paths.mjs'
import {verify,verifyPorts,checkFlow} from './check.mjs'

const option=(key,rel)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)||
 fileURLToPath(new URL('../../'+rel,import.meta.url))
const src=option('model','Ferrari-F1-75.glb'),output=option('output','src/wind-flow.bin')
const mesh=loadMesh(src)
if(!mesh.some(p=>p.id==='drs')||!mesh.some(p=>p.id==='floorMain'))throw Error('Expected the F1-75 export')
function field(open){
  console.log(open?'Open DRS':'Closed DRS')
  let result
  for(const [h,n] of [[.16,84],[.08,106],[.04,162],[.02,196]]){
    result=solve(voxelise(mesh,h,open),result,n)
  }
  return velocities(result)
}
console.time('Wind tunnel')
const generate=trace(field(false),field(true)),candidates=seeds.map(generate)
const index=new Map(seeds.map(([id],i)=>[id,i]))
function next(i){
  const item=candidates[i].next()
  if(item.done)throw Error('No unobstructed streamline for '+seeds[i][0]+'. Adjust its seed in tools/wind/paths.mjs.')
  return item.value
}
const selected=seeds.map((_,i)=>next(i))
const gap=.005
for(;;){
  const {tris,seg,bad}=verify(mesh,selected,gap)
  if(!bad.size){
    console.log(tris,'triangles,',seg,'segments. Minimum checked clearance',gap*1000,'mm.')
    break
  }
  for(const id of bad.keys()){
    const i=index.get(id)
    selected[i]=next(i)
  }
}
for(const [i,p] of selected.entries()){
  if(p.y!==seeds[i][2]||p.z!==seeds[i][3])console.log('Adjusted seed',p.id,p.y,p.z)
}
const ports=verifyPorts(mesh,selected)
console.log('Validated',ports.feeds,'intake pairs and',ports.jets,'slot pairs.')
const {shut,open}=checkFlow(selected)
console.log('Rear tracer rise, x=2.30 to 3.20 m, shut/open:',Math.round(shut*1000),Math.round(open*1000),'mm.')
for(const m of ['whole','front','side','floor','rear']){
  const count=2*selected.filter(p=>p[m]&&!p.slot).length
  const drs=2*selected.filter(p=>p[m]&&p.slot).length
  console.log(m,count,'traces and',drs,'extra DRS traces')
}
const data=Buffer.from(pack(selected).buffer)
if(process.argv.includes('--check')){
  if(!data.equals(fs.readFileSync(output)))throw Error('Wind data does not match model. Rebuild wind-flow.bin.')
  console.log('Verified',output)
}else{
  fs.writeFileSync(output,data)
  console.log('Saved',output,data.length,'bytes')
}
console.timeEnd('Wind tunnel')
