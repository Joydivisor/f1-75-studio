import {sampler} from './grid.mjs'
const {round,max,min,abs,exp,hypot}=Math

// Bidirectional RK4 in x. Each candidate must connect the two limits of
// its assigned streamtube. Reject recirculating or stalled trajectories.
function setup(s){
  const a=sampler(s)
  return function trace(x,y,z,to=-4.44,end=4.5){
    const st=100
    const X=round(x*st)
    function d(x,y,z){
      const [u,v,w]=a(x,y,z)
      if(u<=.05||y<.003||z<-.001||z>2||!Number.isFinite(u+v+w)||hypot(v,w)>3.4*u)return null
      return [v/u,w/u,u]
    }
    let main=d(x,y,z)
    if(!main)return []
    const path=[[x,y,z,main[2]]]
    for(const dir of [-1,1]){
      let Y=y,Z=z
      const h=dir/st
      for(let i=X;i*dir<(dir>0?round(st*end):round(-st*to));i+=dir){
        const x=i/st
        const a=d(x,Y,Z)
        if(!a)break
        const b=d(x+h*.5,Y+h*.5*a[0],Z+h*.5*a[1])
        if(!b)break
        const c=d(x+h*.5,Y+h*.5*b[0],Z+h*.5*b[1])
        if(!c)break
        const t=d(x+h,Y+h*c[0],Z+h*c[1])
        if(!t)break
        Y+=h*(a[0]+2*b[0]+2*c[0]+t[0])/6
        Z+=h*(a[1]+2*b[1]+2*c[1]+t[1])/6
        const v=[(i+dir)/st,Y,Z,t[2]]
        if(dir>0)path.push(v);else path.unshift(v)
      }
    }
    return path
  }
}
const fade=t=>(t=min(1,max(0,t)),t*t*(3-2*t))
const mix=(a,b,t)=>a+t*(b-a)
// id, x (m), height and half-span (mm), overview gain, focus layer, focus
// gain, highlight, optional start/end x. Both sides use checked mirrors.
// The highlights are teaching cues, not a pressure or temperature scale.
const silver=0,cyan=1,venturi=2,jet=3,radiator=4
export const seeds=[
 ['spine',       0,1234,  54,.79],
 ['airbox',      0,1082, 157,.74],
 ['high',        0,1247, 499,.40],
 ['crest',       0,1065, 672,.36],
 ['shoulder',    0, 940, 612,.52],
 ['trough',      0, 632, 478,.93],
 ['pods',        0, 749, 697,.69],
 ['lip',         0, 553, 892,.62],
 ['tyre',        0, 713, 936,.64],
 ['upper',       0, 531,1090,.68],
 ['tyre_wake',   0, 282,1150,.46],
 ['outside',     0, 134,1290,.25],
 ['fence',       0, 160, 824,.94],
 ['edge',        0, 292, 851,.72],
 ['undercut',    0, 130, 680,.82],
 ['exit',        0, 185, 925,.61],

 // Front. Follow the two sides of the foil, then put three neighbouring
 // filaments just ahead of the inboard edge, crown and outside shoulder.
 ['frontA',  -2.7, 328, 321,.40,'front',.67,cyan, -4.44,-.99],
 ['frontB',  -2.7, 275, 508,.36,'front',.95,cyan, -4.44,-.94],
 ['frontC',  -2.61,257, 679,  0,'front',.82,cyan,-3.96,-.98],
 ['frontD',  -2.61,337, 828,.39,'front',.88,silver,-4.44,-.98],
 ['frontE',  -2.7, 395, 463,  0,'front',.42,silver,-3.94,-1.12],
 ['frontF',  -2.61,337, 635,  0,'front',.91,cyan, -3.94,-1.06],
 ['lowerA',  -2.7,  98, 256,  0,'front',.57,cyan, -3.94,-1.09],
 ['lowerB',  -2.7,  83, 433,  0,'front',.92,cyan, -3.94,-1.06],
 ['lowerC',  -2.7,  76, 575,  0,'front',.83,cyan, -3.94,-1.06],
 ['lowerD',  -2.61, 99, 635,  0,'front',.65,silver,-3.94,-1.06],
 ['tyreTop', -2.61,337, 761,  0,'front',.91,silver,-3.94,-1.06],
 ['tyreOut', -2.61,257, 895,  0,'front',.72,silver,-3.94,-1.06],
 ['tyreLip', -2.61,433, 895,  0,'front',.51,silver,-3.94,-1.06],

 // F1-75 scalloped shoulders. The short intake tracers terminate in the
 // recessed duct, in front of the radiator, not behind the car.
 ['channel',      0,578,437,0,'side',.88,silver,-1.46,1.66],
 ['shoulderIn',   0,603,380,0,'side',.54,silver,-1.46,1.66],
 ['shoulderMid',  0,603,521,0,'side',.94,silver,-1.46,1.66],
 ['shoulderOut',  0,654,584,0,'side',.79,silver,-1.46,1.66],
 ['ridge',        0,654,674,0,'side',.65,silver,-1.46,1.66],
 ['sill',      -.64,254,487,0,'side',.63,cyan,  -1.42,1.58],
 ['sill2',     -.64,254,583,0,'side',.91,cyan,  -1.42,1.58],
 ['sill3',     -.64,303,543,0,'side',.95,cyan,  -1.42,1.58],
 ['sill4',     -.64,303,658,0,'side',.84,cyan,  -1.42,1.58],
 ['sill5',     -.64,346,618,0,'side',.61,cyan,  -1.42,1.58],
 ['coolA',     -.63,540,361,0,'side',.53,radiator,-1.48,-.60],
 ['coolB',     -.63,515,447,0,'side',.77,radiator,-1.48,-.60],
 ['coolC',     -.63,540,528,0,'side',.80,radiator,-1.48,-.60],

 // Underbody. The floor camera colours the fast core continuously from
 // velocity (including the cross-stream component), not from x alone.
 ['low',         0,16,181,  0,'floor',.39,venturi],
 ['inboard',     0,22,229,.57,'floor',.65,venturi],
 ['bib',         0,37,288,  0,'floor',.83,venturi],
 ['intake',      0,32,362,.72,'floor',.97,venturi],
 ['intake2',     0,22,414,  0,'floor',.87,venturi],
 ['throat',      0,44,486,.79,'floor',.99,venturi],
 ['throat2',     0,29,551,  0,'floor',.82,venturi],
 ['expansion',   0,41,620,.73,'floor',.93,venturi],
 ['flick',       0,28,674,  0,'floor',.77,venturi],
 ['inner',       0,21,743,  0,'floor',.55,venturi],

 // Rear. The white tubes move with the field; the four new cyan ones are
 // only visible when the moving flap has really cleared the entire route.
 ['beam',        2,528,197,.51,'rear',.44,silver,.23,4.48],
 ['beam2',       2,534,343,  0,'rear',.32,silver,.48,4.48],
 ['suction',     2,627,321,.62,'rear',.67],
 ['suction2',    2,712,238,.78,'rear',1],
 ['suction3',    2,692,406,  0,'rear',.63,silver,.27,4.48],
 ['suction4',    2,745,308,  0,'rear',.91,silver,.21,4.48],
 ['pressure',    2,949,239,.80,'rear',.88],
 ['pressure2',   2,922,318,.53,'rear',.65],
 ['pressure3',   2,989,160,  0,'rear',.64,silver,.12,4.48],
 ['tip',         0,883,829,.51,null,0,silver,.19,4.48],
 ['slotA',    2.24,896,104,.62,'rear',.75,jet,1.20,4.22],
 ['slotB',    2.24,892,190,.79,'rear',1,  jet,1.20,4.22],
 ['slotC',    2.24,888,262,.61,'rear',.95,jet,1.20,4.22],
 ['slotD',    2.24,884,343,  0,'rear',.77,jet,1.20,4.22],
]
function smooth(path,x,r){
  const i=round((x-path[0][0])*100)
  const v=[0,0,0]
  let tot=0
  for(let k=max(0,i-r);k<=min(path.length-1,i+r);k++){
    const w=exp(-3.8*((k-i)/r)**2)
    for(let j=0;j<3;j++)v[j]+=w*path[k][j+1]
    tot+=w
  }
  return v.map(q=>q/tot)
}

// Try the nominal point first. A local, deterministic re-seed keeps
// small changes to mirrors, suspension or bodywork from blocking a tube.
// The slot and low-floor seeds get smaller offsets than body streamlines.
const offsets=[[0,0]]
for(const n of [1,2,3,4])for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]])offsets.push([n*u,n*v])
export function trace(shut,open){
  const first=setup(shut),next=setup(open)
  return function *candidates([id,x,sy,sz,whole,layer,gain=0,mark=silver,start=-4.44,end=4.48]){
   const slot=mark===jet,duct=mark===radiator
   for(const [dy,dz] of offsets){
    const y=sy+dy*(slot?1:duct||sy<60?2:6),z=sz+dz*(slot||duct?4:8)
    const off=(slot?next:first)(x,.001*y,.001*z)
    const on=end>.5?next(x,.001*y,.001*z):off
    if(!off.length||!on.length||off[0][0]>start||off.at(-1)[0]<end||on.at(-1)[0]<end||on[0][0]>max(start,.71))continue
    const path=[]
    let t0=0,t1=0,prevU=1,prevV=1,maxSlope=0
    const begin=round(start*100),finish=round(end*100)
    for(let i=begin;i<=finish;i+=2){
      const x=.01*i,r=duct?3:slot?5:abs(x-2.16)<.54?7:11
      const a=smooth(off,x,r)
      const k=slot?1:fade((x-.75)/1.05)
      const b=k?smooth(on,x,r):a
      const y0=a[0],z0=a[1],y1=mix(a[0],b[0],k),z1=mix(a[1],b[1],k)
      // Compress extreme speeds at stagnation points and use trapezoidal
      // quadrature for the transit time carried by the shader.
      const u=1/max(.42,min(2.38,a[2])),v=1/max(.42,min(2.38,mix(a[2],b[2],k)))
      if(i>begin){
        t0+=.01*(u+prevU);t1+=.01*(v+prevV)
        const q=path.at(-1)
        maxSlope=max(maxSlope,hypot(y0-q[1],z0-q[2])/.02,hypot(y1-q[3],z1-q[4])/.02)
      }
      prevU=u;prevV=v
      path.push([i*.01,round(y0*10000)*.0001,round(z0*10000)*.0001,round(y1*10000)*.0001,round(z1*10000)*.0001,round(t0*4096)/4096,round(t1*4096)/4096])
    }
    if(maxSlope>1.85)continue
    yield {id,whole,[layer||'none']:gain,mark,slot,duct,path,y,z}
   }
  }
}
// Signed origin stored as cm + 500, stations every 20 mm.
// y and z in 0.1 mm, elapsed time in 1/4096 freestream transit units.
export function pack(paths){
  const bytes=new Uint16Array(2+paths.reduce((s,p)=>s+8+p.path.length*6,0))
  let i=0
  function write(q){
    const n=Math.round(q)
    if(!Number.isFinite(n)||n<0||n>65535)throw Error('Invalid path sample '+q)
    bytes[i++]=n
  }
  write(0xf176);write(paths.length)
  for(const {whole,front=0,side=0,floor=0,rear=0,mark,path} of paths){
    write(path.length);write(500+100*path[0][0])
    for(const gain of [whole,front,side,floor,rear])write(gain*1000)
    write(mark)
    for(let j=0;j<path.length;j++){
      const [x,y,z,Y,Z,t,T]=path[j]
      if(Math.abs(x-path[0][0]-.02*j)>.000001)throw Error('Irregular stations')
      write(y*10000);write(z*10000);write(Y*10000);write(Z*10000)
      write(t*4096);write(T*4096)
    }
  }
  if(bytes.length!==i)throw Error('Invalid streamline size')
  return bytes
}
