// Project only the structural carbon surfaces of the upper endplates.
// The shipped GLB uses uncompressed, car-space coordinates in each merged mesh.
// This independent check never updates camera poses or reads image pixels.
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const cameras=JSON.parse(readFileSync('src/angles.json','utf8'))
function meshPositions(file) {
 const buffer=readFileSync(file)
 assert.equal(buffer.toString('ascii',0,4),'glTF')
 const end=20+buffer.readUInt32LE(12)
 const model=JSON.parse(buffer.toString('utf8',20,end))
 const node=model.nodes.find(n=>n.extras?.id==='rearEnd')
 const vertices=[]
 for(const index of node.children){
   const o=model.nodes[index]
   for(const prim of model.meshes[o.mesh].primitives){
    if(model.materials[prim.material].name!=='carbon')continue
    assert(!o.matrix&&!o.rotation&&!o.translation&&!o.scale)
    const a=model.accessors[prim.attributes.POSITION],view=model.bufferViews[a.bufferView]
    assert(a.componentType===5126&&a.type==='VEC3')
    const offset=end+8+(view.byteOffset||0)+(a.byteOffset||0)
    for(let i=0;i<a.count;i++){
     const next=offset+i*(view.byteStride||12)
     const p=[0,4,8].map(k=>buffer.readFloatLE(next+k))
     assert(p.every(Number.isFinite))
     vertices.push(p)
    }
   }
 }
 assert(vertices.length>1000)
 return vertices
}
function project(point,shot) {
 const [x,y,z]=point
 const [u,v,w]=shot.axes.map(a=>a[0]*x+a[1]*(y-.36)+a[2]*z)
 const [,,,f,cx,cy,d]=shot.pose
 return [cx+f*u/(1-w/d),cy-f*v/(1-w/d)]
}
export function checkTips(file='Ferrari-F1-75.glb') {
 const mesh=meshPositions(file), result={views:{}}
 const span=mesh.map(p=>p[2])
 result.width=1000*(Math.max(...span)-Math.min(...span))
 let high=0,below=0,mid=0
 for(const pt of mesh){
   const Y=Math.abs(pt[2])*1000,Z=pt[1]*1000-65,X=pt[0]*1000-1800
   if(Z>=660)high=Math.max(high,Y-Math.min(615,555+60*(Z-660)/115))
   else below=Math.max(below,Y-(Z<515?460+30*(Z-325)/190:490+65*(Z-515)/145))
   if(X>555&&Z>685)mid=Math.max(mid,Math.min(580,480+Z-685)-Y)
 }
 result.extentOver={high,below,mid}
 const upper=mesh.filter(([x,y,z])=>y>=.800)
 for(const key of [1,2,8,12,3]){
  const projected=upper.map(p=>project(p,cameras[key])).sort((a,b)=>a[0]-b[0])
  const left=projected[0],right=projected.at(-1)
  result.views[key]={left,right,span:right[0]-left[0]}
 }
 return result
}
if(process.argv[1]?.endsWith('tips.mjs')){
 const list=process.argv.length>2?process.argv.slice(2):['Ferrari-F1-75.glb']
 for(const file of list){
  const r=checkTips(file)
  console.log(file,r.width.toFixed(1)+' mm',r.extentOver)
  for(const [id,v] of Object.entries(r.views)){
    console.log(id,[...v.left,...v.right,v.span].map(i=>i.toFixed(1)).join('  '))
  }
 }
}
