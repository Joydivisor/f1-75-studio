import {ink} from './ink.js'
// An empty removable shell with an opaque visor. It is an accessory and
// provides a reference for the cockpit clearances, not a driver mesh.
export function buildHelmet(K){
 const {T,part,M,mat,tube,box,cyl,surf,decal,label,row}=K
 const p=part('cockpit','helmet','头盔与镜片','Helmet and visor',[-.31,.79,.14])
 const {shield,santander,number}=ink(K)
 const pi=Math.PI,mix=(a,b,t)=>a+(b-a)*t
 const shell=mat(0xc40715,.237,.107)
 const pearl=mat(0xf2ede7,.23,.19)
 const visor=new T.MeshPhysicalMaterial({color:0x486685,metalness:.8,roughness:.101,clearcoat:.84,clearcoatRoughness:.083,side:T.DoubleSide,iridescence:.47,iridescenceIOR:1.55})
 const trim=mat(0x1b1c24,.27,.56)
 shell.name='Helmet lacquer';pearl.name='Helmet pearl';visor.name='Visor mirror';trim.name='Helmet trim'
 const sections=[
  [.581,-.347,-.129,.087],[.595,-.37,-.11,.097],[.628,-.383,-.098,.104],[.669,-.389,-.088,.115],
  [.696,-.383,-.083,.123],[.733,-.374,-.082,.127],[.77,-.37,-.083,.129],[.803,-.367,-.087,.128],
  [.839,-.351,-.099,.12],[.865,-.322,-.117,.106],[.883,-.289,-.156,.077],[.894,-.244,-.195,.029],[.895,-.221,-.22,.001]]
 function point(t,h,d=0){
   const [front,back,w]=row(sections,h),c=Math.cos(t),z=Math.sin(t)
   const sharp=.93-.24*(1-T.MathUtils.smoothstep(h,.62,.77))
   return [(front+back)*.5-((back-front)*.5+d)*Math.sign(c)*Math.abs(c)**sharp,h,w*z+d*z]
 }
 const trimline=(fn,r,m=trim,n=80)=>tube(p,m,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n,8)
 surf(p,shell,96,61,(u,v)=>point((u-.5)*pi*2,mix(.581,.895,.5-.5*Math.cos(v*pi))))
 surf(p,M.carbon,92,24,(u,v)=>point((u-.5)*pi*2,mix(.581,.85,v),-.011))
 surf(p,trim,76,4,(u,v)=>point((u-.5)*pi*2,.581,-v*.011))
 trimline(u=>point(2*pi*u,.588,.001),.006)
 trimline(u=>point(2*pi*u,.603,.001),.002,pearl)
 const glass=(u,v,d=.0041)=>{
   const a=mix(-1.48,1.48,u),f=(2*u-1)**2
   return point(a,mix(.683+.049*f,.763+.007*f,v),d+.0034*Math.sin(v*pi))
 }
 surf(p,visor,78,20,glass)
 for(const v of [0,1])trimline(u=>glass(u,v,.005),.0036)
 const band=(u,v,d=.0048)=>{
   const a=mix(-1.658,1.658,u),f=(2*u-1)**2
   return point(a,.762+.031*v+.008*f,d)
 }
 surf(p,pearl,86,10,band)
 decal(p,label('RICHARD MILLE','#101014','bold 132px Arial'),(u,v)=>band(.185+.63*u,.15+.679*v,.0057),768,96,56,9)
 const side=(u,v,s,d=.00225)=>{
   const a=.35+u*2.552
   const y=.79+.056*u+.034*v-.0036*Math.sin(pi*u*2)
   const p=point(s*a,y,d)
   const sweep=T.MathUtils.smoothstep(u,.49,.985)
   p[0]+=sweep*(.032+.043*v)
   p[2]+=s*sweep*(.013+.027*v)
   return p
 }
 for(const s of [-1,1]){
  surf(p,pearl,52,8,(u,v)=>side(u,v,s))
  decal(p,(c,w,h)=>{
    santander(c,w,h)
    c.globalCompositeOperation='source-in';c.fillStyle='#b9040b';c.fillRect(0,0,1040,182)
  },(u,v)=>side(.127+.721*(s>0?u:1-u),.062+.81*v,s,.004),896,168,48,14)
  surf(p,shell,66,12,(u,v)=>{
   const z=side(u,0,s,.0016),a=point(s*(.35+2.552*u),z[1]-.027,.001)
   return [mix(a[0],z[0],v),mix(a[1],z[1],v),mix(a[2],z[2],v)]
  })
  decal(p,label('Snapdragon','#fff','bold 125px Arial'),(u,v)=>{
    const t=.398+.43*(s>0?u:1-u)
    const z=side(t,0,s,.0036)
    const a=point(s*(.35+2.552*t),z[1]-.027,.0032)
    return a.map((value,i)=>mix(value,z[i],.182+.688*v))
  },504,100,36,10)
  trimline(u=>side(u,1,s),.0013,M.silver,40)
  for(const t of [.19,.31,.64]){
   const r=(u,v)=>{
    const a=(.149+1.86*u)*s
    return point(a,.604+t*.107+.095*u+.01*v,.0024)
   }
   surf(p,t>.4?trim:pearl,44,4,r)
  }
  const z=s*.129
  cyl(p,trim,[-.239,.763,z],.014,.009,'z',24)
  cyl(p,M.silver,[-.239,.763,z+s*.005],.008,.004,'z',20)
  cyl(p,M.dark,[-.239,.763,z+s*.007],.004,.002,'z',6)
  cyl(p,M.dark,[-.296,.739,s*.12],.0045,.009,'z',16)
  for(let k=0;k<3;k++)box(p,trim,[-.353,.68+.0085*k,s*(.065-.004*k)],[.024,.004,.007],.0018).rotation.y=-s*.45
  decal(p,number,(u,v)=>point((1.825+.65*(s>0?u:1-u))*s,.744+.055*v,.0041),364,224,22,10)
  surf(p,pearl,54,9,(u,v)=>{
    const a=(.04+1.52*u)*s
    const h=.622+.083*u+.035*v-.013*Math.sin(pi*u)
    return point(a,h,.00173)
  })
  trimline(u=>point(s*(.67+.24*u),.862+.017*u,.004),.0026,trim,12)
  decal(p,label(s>0?'Jules':'Papa','#fdfbf5','italic bold 140px Georgia'),(u,v)=>point(s*(2.35+.739*(s>0?u:1-u)),.727+.044*v,.0051),432,168,34,15)
  // Abstract colour fields stand in for the personal photos on the helmet.
  for(const [lo,hi,a,b] of [[.8,2.94,.595,.739],[.415,2.56,.827,.89]]){
    decal(p,(c,w,h)=>{
      let seed=s>0?175:75
      const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
      const palette=['#eeede7','#98323a','#db4125','#b4766e','#beae9b','#642830','#a39280','#414865','#161720','#345782','#dec1a4']
      c.globalAlpha=.84
      for(let i=0;i<118;i++){
       const x=w*rnd(),y=h*rnd(),r=h*(.048+.136*rnd())
       c.fillStyle=palette[Math.floor(rnd()*palette.length)]
       c.save();c.translate(x,y);c.rotate(-.3+.42*rnd());c.fillRect(-r,-r,1.7*r,1.51*r);c.restore()
      }
      c.globalAlpha=1
    },(u,v)=>point(s*mix(lo,hi,u),mix(a,b,v),.00098),540,232,44,32)
  }
 }
 decal(p,shield,(u,v)=>point((u-.5)*.327,.814+.041*v,.0044),320,384,24,24)
 const crown=(u,v,d=0)=>{
   const a=(u-.5)*2.85
   const y=.787+.013*Math.abs(2*u-1)+v*(.064-.051*Math.abs(2*u-1)**1.55)
   return point(a,y,.0021+d)
 }
 surf(p,pearl,65,12,(u,v)=>crown(u,v))
 for(const side of [-1,1])for(let i=0;i<3;i++){
   const uv=(u,v)=>point(side*(.36+i*.252+.119*u),.812+i*.008+.02*v,.0036)
   surf(p,i===0?trim:i===1?M.dark:M.deep,12,10,uv)
 }
 trimline(u=>crown(u,0,.0013),.0017,M.silver)
 surf(p,M.white,52,10,(u,v)=>point((u-.5)*2.6,.812-.003*Math.cos(pi*u)+.003*v,.002))
 surf(p,trim,18,8,(u,v)=>point((u-.5)*.44,.656+.039*v-.008*Math.abs(u-.5),.0014))
 for(let i=0;i<5;i++)trimline(u=>point((u-.5)*.426,.658+.008*i,.0024),.0012,M.black,20)
 // A small raised aerodynamic extension along the back of the shell.
 for(const f of [-1,1])surf(p,shell,42,10,(u,v)=>{
   const a=(u-.5)*1.77+pi
   const q=point(a,.832+.017*v,.002)
   return [q[0]+.027*v,.834+.041*v-.0031*f,q[2]]
 })
}
