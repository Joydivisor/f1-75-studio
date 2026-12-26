import * as T from 'three'
import packed from './contact.bin'

// A visibility mask computed from the assembled car by tools/contact.mjs.
export function makeContact(){
 const header=new DataView(packed.buffer,packed.byteOffset)
 const w=header.getUint16(0,true),h=header.getUint16(2,true)
 const size=header.getFloat32(4,true),x=header.getFloat32(8,true),z=header.getFloat32(12,true)
 const alpha=new Uint8Array(w*h)
 let k=0
 for(let i=16;i<packed.length;){
   const code=packed[i++],n=(code&127)+1
   if(code&128)alpha.fill(packed[i++],k,k+n)
   else{alpha.set(packed.subarray(i,i+n),k);i+=n}
   k+=n
 }
 if(k!==w*h)throw Error('Invalid shadow size')
 const map=new T.DataTexture(alpha,w,h,T.RedFormat)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 const opacity={value:1},cut={value:1}
 const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{visibilityMap:{value:map},amount:opacity,disk:cut},
    vertexShader:`varying vec2 q;
      void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
      uniform sampler2D visibilityMap;
      uniform float amount,disk;
      void main(){
        float clearance=1.-disk*smoothstep(.395,.421,length((q-.5)*vec2(1.,.5)));
        float occ=texture2D(visibilityMap,q).r;
        gl_FragColor=vec4(.046,.051,.066,occ*amount*clearance);
      }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(size,size*h/w),material)
 mesh.position.set(x,-.0008,z)
 mesh.rotation.x=-Math.PI/2
 mesh.name='Ground contact'
 mesh.renderOrder=-44
 return {mesh,pose(value,stage){opacity.value=value;cut.value=stage}}
}
