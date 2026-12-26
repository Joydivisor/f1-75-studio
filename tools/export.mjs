// node tools/export.mjs [--static] [--check]
// Build the car and its canvas textures entirely offline. --check performs
// the same glTF round trip without replacing the deliverable.
import {build as bundle} from 'esbuild'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root,'Ferrari-F1-75.glb')
import {chromium} from 'playwright'
const animation = existsSync(join(root,'src','motion.js')) && !process.argv.includes('--static')
const check = process.argv.includes('--check')

// This function is bundled into the browser, so it can use the exact same
// Canvas2D font rasterisation and path graphics as the interactive model.
async function exportCar({build,offset,GLTFExporter,GLTFLoader},save) {
  const {T,car,parts}=build()
  const names={
    frontWing:'前翼 · Front wing', rearWing:'后翼 · Rear wing',
    chassis:'车身与底盘 · Chassis', sidepods:'侧箱 · Sidepods',
    cockpit:'座舱 · Cockpit', floor:'底板 · Floor',
    wheels:'车轮 · Wheels', suspension:'悬挂与制动 · Suspension and brakes',
    power:'动力与传动 · Powertrain'
  }
  const categories=new Map()
  const tracks=[]
  const frames=168, duration=7
  const times=Array.from({length:frames+1},(_,i)=>i*duration/frames)
  const progress=times.map(t=>{
    const u=T.MathUtils.clamp((Math.min(t,duration-t)-.25)/2.5,0,1)
    return u*u*(3-2*u)
  })
  Object.assign(car.userData,{season:2022,grandPrix:'France',driver:'Charles Leclerc',
    carNumber:16,units:'metres',model:'F1-75',description:'Technical illustration • 弯道档案'})
  for (const p of parts) {
    const {cat,id,zh,en}=p.userData
    if (p.parent!==car || !id || !zh || !en) throw Error('Invalid car group: '+p.name)
    if (offset) {
      const values=progress.flatMap(t=>{
        const delta=offset(p,t)
        if (!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite)) {
          throw Error('Invalid offset: '+id)
        }
        return p.position.clone().add(new T.Vector3(...delta)).toArray()
      })
      if (values.some((v,i)=>Math.abs(v-values[i%3])>1e-6)) {
        tracks.push(new T.VectorKeyframeTrack(p.uuid+'.position',times,values))
      }
    }
    if (!categories.has(cat)) {
      const group=new T.Group()
      group.name=names[cat]||cat
      group.userData.category=cat
      categories.set(cat,group)
      car.add(group)
    }
    categories.get(cat).add(p)
    p.name=zh+' · '+en
    let count=0
    p.traverse(o=>{
      if (!o.isMesh) return
      const mat=o.material
      if(!Array.isArray(mat) && !mat.name) mat.name=mat.map ? id+' marking '+count : id+' finish '+count
      o.name=id+' '+(++count)
    })
  }
  const animations=tracks.length ? [new T.AnimationClip('Explode and assemble',duration,tracks)] : []
  const scene=new T.Scene()
  scene.name='F1-75 · France 2022'
  scene.add(car)
  scene.updateMatrixWorld(true)
  const data=await new GLTFExporter().parseAsync(scene,{
    binary:true,onlyVisible:false,trs:true,animations
  })
  const header=new DataView(data)
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||
     header.getUint32(8,true)!==data.byteLength) throw Error('Invalid GLB header')
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,header.getUint32(12,true))))
  if (!gltf.images?.length || gltf.images.some(i=>i.bufferView===undefined || i.uri) ||
      gltf.buffers.some(b=>b.uri)) throw Error('Missing or external GLB resources')
  const roundTrip=await new GLTFLoader().parseAsync(data.slice(0),'')
  function summary(root) {
    let triangles=0, textured=0, meshes=0
    root.traverse(obj=>{
      if (!obj.isMesh) return
      meshes++
      triangles+=(obj.geometry.index?.count??obj.geometry.attributes.position.count)/3
      if (obj.material.map?.image) textured++
    })
    return {triangles,meshes,textured}
  }
  const original=summary(scene), loaded=summary(roundTrip.scene)
  if (JSON.stringify(original)!==JSON.stringify(loaded)) {
    throw Error('Lost geometry or textures: '+JSON.stringify({original,loaded}))
  }
  const saved=new Map()
  roundTrip.scene.traverse(n=>{if(n.userData.id)saved.set(n.userData.id,n)})
  for(const p of parts) {
    const n=saved.get(p.userData.id)
    if (!n||n.parent.userData.category!==p.userData.cat||n.userData.zh!==p.userData.zh||
         n.position.distanceTo(p.position)>1e-5||n.quaternion.angleTo(p.quaternion)>1e-5) {
      throw Error('Part verification failed for '+p.name)
    }
  }
  if (roundTrip.animations.length!==animations.length ||
      (roundTrip.animations[0]?.tracks.length??0)!==tracks.length) throw Error('Clip verification failed')
  if (tracks.length) {
    const mixer=new T.AnimationMixer(roundTrip.scene)
    mixer.clipAction(roundTrip.animations[0]).play()
    for(const [t,progress] of [[0,0],[duration/2,1],[duration-.1,0]]) {
      mixer.setTime(t)
      for(const p of parts) {
        const expected=p.position.clone().add(new T.Vector3(...offset(p,progress)))
        if(saved.get(p.userData.id).position.distanceTo(expected)>1e-5) throw Error('Animation mismatch: '+p.name)
      }
    }
  }
  if(save) {
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
    link.download='Ferrari-F1-75.glb'
    link.click()
  }
  return {bytes:data.byteLength,categories:categories.size,parts:saved.size,images:gltf.images.length,
    materials:gltf.materials.length,...loaded,clips:animations.length,tracks:tracks.length}
}

const imports=[
  "import {build} from './src/model.js'",
  "import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'",
  "import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'",
  animation ? "import {offset} from './src/motion.js'" : 'const offset=null',
  'window.exportCar = save => ('+exportCar.toString()+')({build,offset,GLTFExporter,GLTFLoader},save)'
]
const {outputFiles}=await bundle({stdin:{contents:imports.join('\n'),resolveDir:root},
  bundle:true,format:'iife',platform:'browser',target:'es2021',write:false})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
try {
  const page=await browser.newPage({acceptDownloads:true,offline:true,serviceWorkers:'block'})
  page.on('console',event=>{if(event.type()==='error')console.error(event.text())})
  await page.addScriptTag({content:outputFiles[0].text})
  const [stats,file]=await Promise.all([
    page.evaluate(save=>window.exportCar(save),!check),
    check ? null : page.waitForEvent('download',{timeout:120000})
  ])
  if(file)await file.saveAs(output)
  console.log(check?'Verified in memory':output,stats)
} finally {
  await browser.close()
}
