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
// mm seed, active layer weights (whole / floor / wing), tracing limits (m).
export const seeds=[
 ['spine',       0,1234,  54,.79,0,0],
 ['airbox',      0,1082, 157,.74,0,0],
 ['high',        0,1247, 499,.40,0,0],
 ['crest',       0,1065, 672,.36,0,0],
 ['shoulder',    0, 940, 612,.52,0,0],
 ['trough',      0, 632, 478,.93,0,0],
 ['pods',        0, 749, 697,.69,0,0],
 ['lip',         0, 553, 892,.62,0,0],
 ['tyre',        0, 713, 936,.64,0,0],
 ['upper',       0, 531,1090,.68,0,0],
 ['tyre_wake',   0, 282,1150,.46,0,0],
 ['outside',     0, 134,1290,.25,0,0],
 ['fence',       0, 160, 824,.94,.42,0],
 ['edge',        0, 292, 851,.72,.33,0],
 ['undercut',    0, 130, 680,.82,.32,0],
 ['exit',        0, 185, 925,.61,.52,0],
 ['inboard',     0,  22, 229,.57,.89,0],
 ['bib',         0,  37, 288,0,.74,0],
 ['intake',      0,  32, 362,.72,.93,0],
 ['intake2',     0,  22, 414,0,.83,0],
 ['throat',      0,  44, 486,.79,.94,0],
 ['throat2',     0,  29, 551,0,.86,0],
 ['expansion',   0,  41, 620,.73,.91,0],
 ['flick',       0,  28, 674,0,.86,0],
 ['low',         0,  16, 181,0,.53,0],
 ['inner',       0,  21, 743,0,.68,0],
 ['beam',        2, 528, 197,.51,0,.77,.23,4.48],
 ['beam2',       2, 534, 343,0,0,.77,.48,4.48],
 ['suction',     2, 627, 321,.62,0,.83,-4.44,4.48],
 ['suction2',    2, 712, 238,.78,0,1,-4.44,4.48],
 ['suction3',    2, 692, 406,0,0,.86,.27,4.48],
 ['suction4',    2, 745, 308,0,0,.74,.21,4.48],
 ['pressure',    2, 949, 239,.8,0,.97,-4.44,4.48],
 ['pressure2',   2, 932, 381,.53,0,.85,-4.44,4.48],
 ['pressure3',   2, 989, 160,0,0,.74,.12,4.48],
 ['tip',         0, 883, 829,.51,0,.67,.19,4.48],
 ['frontA',   -2.7, 328, 321,.40,0,.97,-4.44,-.55],
 ['frontB',   -2.7, 275, 508,.36,0,.94,-4.44,-.39],
 ['frontC',   -2.7, 323, 675,0,0,.83,-4.44,-.41],
 ['frontD',   -2.7, 315, 845,.39,0,.82,-4.44,-.52],
 ['frontE',   -2.7, 395, 463,0,0,.76,-4.44,-.67],
 ['lowerA',   -2.7,  98, 256,0,0,.87,-4.44,-.79],
 ['lowerB',   -2.7,  83, 433,0,0,.83,-4.44,-.74],
 ['lowerC',   -2.7,  76, 575,0,0,.79,-4.44,-.72],
 ['lowerD',   -2.7,  85, 755,0,0,.77,-4.44,-.83],
 ['lowerE',   -2.7,  49, 896,0,0,.70,-4.44,-1.41],
 ['slotA',    2.24, 888, 152,.73,0,.96,1.21,4.35,true],
 ['slotB',    2.24, 891, 278,.8,0,1,1.19,4.35,true],
 ['slotC',    2.24, 887, 361,.53,0,.87,1.19,4.35,true],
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
  return function *candidates([id,x,sy,sz,whole,below,wing,start=-4.44,end=4.48,slot=false]){
   for(const [dy,dz] of offsets){
    const y=sy+dy*(slot?1:sy<60?2:6),z=sz+dz*(slot?4:8)
    const off=(slot?next:first)(x,.001*y,.001*z)
    const on=end>.5?next(x,.001*y,.001*z):off
    if(!off.length||!on.length||off[0][0]>start||off.at(-1)[0]<end||on.at(-1)[0]<end||on[0][0]>max(start,.71))continue
    const path=[]
    let t0=0,t1=0,prevU=1,prevV=1,maxSlope=0
    const begin=round(start*100),finish=round(end*100)
    for(let i=begin;i<=finish;i+=2){
      const x=.01*i,r=slot?5:abs(x-2.16)<.54?7:11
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
    yield {id,whole,below,wing,slot,path,y,z}
   }
  }
}
// Signed origin stored as cm + 500, stations every 20 mm.
// y and z in 0.1 mm, elapsed time in 1/4096 freestream transit units.
export function pack(paths){
  const bytes=new Uint16Array(2+paths.reduce((s,p)=>s+6+p.path.length*6,0))
  let i=0
  function write(q){
    const n=Math.round(q)
    if(!Number.isFinite(n)||n<0||n>65535)throw Error('Invalid path sample '+q)
    bytes[i++]=n
  }
  write(0xf175);write(paths.length)
  for(const {whole,below,wing,slot,path} of paths){
    write(path.length);write(500+100*path[0][0])
    write(whole*1000);write(below*1000);write(wing*1000);write(slot?1:0)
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
