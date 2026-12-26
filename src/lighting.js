// Accessibility is baked on the assembled mesh. Release this term and
// the cached shadow map before the parts leave their home positions.
import light from './light.bin'
export function lighting(K,env,amount){
 const {car,T}=K
 let total=0
 car.traverse(o=>{if(o.isMesh)total+=o.geometry.attributes.position.count})
 const valid=total===light.length
 if(!valid)console.warn('Geometry changed. Update ambient lighting with npm run bake.')
 let start=0
 car.traverse(o=>{
   if(!o.isMesh)return
   const m=o.material
   o.castShadow=!m.transparent
   o.receiveShadow=true
   if(!valid)return
   const n=o.geometry.attributes.position.count
   o.geometry.setAttribute('accessibility',new T.Uint8BufferAttribute(light.subarray(start,start+n),1,true));start+=n
   m.onBeforeCompile=shader=>{
     shader.uniforms.assembled=amount
     shader.vertexShader='attribute float accessibility;varying float vLight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLight = accessibility;')
     shader.fragmentShader='uniform float assembled;varying float vLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       float access = clamp(vLight,0.045,1.0);
       outgoingLight *= mix(1.0, pow(access,1.22),assembled);
       #include <opaque_fragment>`)
   }
 })
 if(env.invalidate)env.invalidate()
}
