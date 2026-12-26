// Maps are generated locally at build time or in the viewer. The weave
// occupies the same physical length on an endplate as on the upper floor.
export function finishes(T,tex,mat){
 const TAU=Math.PI*2
 let seed=0x7516
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const n=512,N=n*n,fract=x=>x-Math.floor(x)
 const clamp=x=>Math.min(1,Math.max(0,x))
 function tile(write,linear=false){
  const t=tex(n,n,c=>{
   const image=c.createImageData(n,n),pixels=image.data
   for(let k=0;k<N;k++){
    const v=write(k%n,Math.floor(k/n),k)
    pixels[4*k]=v[0];pixels[4*k+1]=v[1];pixels[4*k+2]=v[2];pixels[4*k+3]=255
   }
   c.putImageData(image,0,0)
  })
  if(linear)t.colorSpace=T.NoColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 const hills=new Float32Array(N),tones=new Float32Array(N),gloss=new Float32Array(N)
 // 2-over / 2-under twill. Filaments follow the two warp directions.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=y*n+x
  const a=16*(x+y)/n+.014*Math.sin(TAU*(x-3*y)/n)
  const b=16*(y-x)/n+.018*Math.sin(TAU*(2*x+y)/n)
  const ix=Math.floor(a),iy=Math.floor(b)
  const u=fract(a),v=fract(b),lane=(ix+iy+96)%4,horiz=lane<2
  const along=(horiz?u:v)+(lane%2),across=horiz?v:u
  const pillow=Math.sin(across*Math.PI)**.52*(.48+.52*Math.sin(Math.PI*along/2)**.72)
  const fiber=.45*Math.sin(TAU*across*8)+.32*Math.sin(TAU*across*6+.21)+.28*(random()-.5)
  const ramp=clamp(.96*Math.sin(Math.PI*across)**.4+.04)
  hills[k]=.78*pillow+.06*fiber
  tones[k]=(horiz?25:11)+ramp*(4+fiber*5)+pillow*9.35
  gloss[k]=(horiz?155:201)+25*(1-pillow)+fiber*16
 }
 const normal=(a,amount)=>tile((x,y,k)=>{
   const at=(x,y)=>a[((y+n)%n)*n+(x+n)%n]
   const u=(at(x-1,y)-at(x+1,y))*amount,v=(at(x,y+1)-at(x,y-1))*amount
   const unit=127.5/Math.hypot(u,v,1)
   return [127.5+unit*u,127.5+unit*v,127.5+unit]
 },true)
 const fiberAlbedo=tile((x,y,k)=>[tones[k],tones[k]+1.1,tones[k]+3.1])
 const fiberRough=tile((x,y,k)=>[255,gloss[k],255],true)
 const fiberNormal=normal(hills,.553)
 const peel=new Float32Array(N)
 let height=new Float32Array(N)
 for(let k=0;k<N;k++)height[k]=random()-.5
 for(let cycle=0;cycle<4;cycle++){
   const prev=height;height=new Float32Array(N)
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
     const k=y*n+x
     height[k]=(prev[k]*2+prev[y*n+(x+1)%n]+prev[y*n+(x+n-1)%n]+prev[(k+n)%N]+prev[(k+N-n)%N])/6
     peel[k]+=height[k]*(cycle+1)
   }
 }
 const paintNormal=normal(peel,.012)
 const paintRough=tile((x,y,k)=>[255,233+5*peel[k]+2*random(),255],true)
 // Satin lacquer rather than a fully glossed clear shell.
 const paint=(color,roughness)=>new T.MeshPhysicalMaterial({color,roughness,metalness:.065,side:T.DoubleSide,
   roughnessMap:paintRough,normalMap:paintNormal,normalScale:new T.Vector2(.67,.67),
   clearcoat:.072,clearcoatRoughness:.22,specularIntensity:.776})
 const red=paint(0xb9031e,.327),scarlet=paint(0xd8091e,.321),deep=paint(0x6a030d,.35)
 const carbon=new T.MeshPhysicalMaterial({color:0xfafafa,roughness:.509,metalness:.105,side:T.DoubleSide,
  normalMap:fiberNormal,normalScale:new T.Vector2(.615,.615),map:fiberAlbedo,roughnessMap:fiberRough,
  clearcoat:.129,clearcoatRoughness:.309,specularIntensity:.497})
 const dims=new WeakMap()
 function grid(g,nu,nv){dims.set(g,[nu,nv])}
 const mapped=new WeakSet()
 function uvScales(car){
  car.traverse(o=>{
    if(!o.isMesh||mapped.has(o.geometry))return
    const m=o.material,isCarbon=m===carbon
    if(!isCarbon&&m!==red&&m!==scarlet&&m!==deep)return
    const g=o.geometry,{position:p,uv}=g.attributes
    if(!uv)return
    mapped.add(g)
    const meter=isCarbon?.044:.11
    const dim=dims.get(g)
    if(!dim){
      g.computeBoundingBox()
      const sz=g.boundingBox.getSize(new T.Vector3()).toArray().sort((a,b)=>b-a)
      for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*sz[0]/meter,uv.getY(j)*sz[1]/meter)
      return
    }
    // Distances are averaged per grid line to avoid singularities at
    // tapered corners. The normals are tangent-space in the exported GLB.
    const [nu,nv]=dim,step=nv+1
    const U=new Float32Array(nu+1),V=new Float32Array(nv+1)
    const dist=(a,b)=>Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b))
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const k=i*step+j
      if(i)U[i]+=dist(k,k-step)/(nv+1)
      if(j)V[j]+=dist(k,k-1)/(nu+1)
    }
    for(let i=1;i<=nu;i++)U[i]+=U[i-1]
    for(let j=1;j<=nv;j++)V[j]+=V[j-1]
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)uv.setXY(i*step+j,U[i]/meter,V[j]/meter)
  })
 }
 return {red,scarlet,deep,carbon,uvScales,grid}
}
