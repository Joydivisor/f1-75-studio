// This is a reduced kinematic field for teaching the direction of travel.
// It does not predict pressure coefficients, aero loads or a transient wake.
// Technical references for intake, wheel wake, diffuser and wing behaviour:
// https://www.formula1.com/en/latest/article/tech-tuesday-analysing-red-bull-and-ferraris-clever-floor-inlet-solutions.1J5fMIDq24tSE8N4qWhJ2o
// https://www.formula1.com/en/latest/article/10-things-you-need-to-know-about-the-all-new-2022-f1-%20car.4OLg8DrXyzHzdoGrbqp6ye
// https://www.formula1.com/en/latest/article/f1-glossary-a-e.1MFONigMlQSbSQtpP7YCy2.1MFONigMlQSbSQtpP7YCy2
// https://www.formula1.com/en/latest/article/analysis-ferrari-sidepods-hint-at-unique-direction-for-f1-75.7CoDEDU1HKSZHZmv6Ri3eM
// https://www.formula1.com/en/latest/article/why-have-the-f1-teams-taken-such-unique-design-routes-and-what-are-the-big.7rTu6ggQjukx0zHqsQC8fa
// https://www.f1technical.net/features/20279
// Flow visualisation precomputation. Read the actual assembled export. Units m.
import fs from 'node:fs'
import * as T from 'three'
const {min,max,floor,sqrt,sin,cos,exp,hypot,round} = Math
export function loadMesh(filename='Ferrari-F1-75.glb'){
  const d=fs.readFileSync(filename),body=d.readUInt32LE(12),g=JSON.parse(d.subarray(20,20+body)),offset=body+28
  const get=(index,arity)=>{
    const a=g.accessors[index],v=g.bufferViews[a.bufferView]
    if(v.byteStride&&v.byteStride!==arity*(a.componentType===5123?2:4))throw Error('Interleaved GLB positions')
    return new ({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType])(
      d.buffer,d.byteOffset+offset+(v.byteOffset||0)+(a.byteOffset||0),a.count*arity)
  }
  const list=[]
  function visit(index,parent,id){
    const n=g.nodes[index]
    id=n.extras?.movingStrut?n.name:n.extras?.id||id
    const m=new T.Matrix4().compose(
      new T.Vector3(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])),new T.Vector3(...(n.scale||[1,1,1]))).premultiply(parent)
    if(n.mesh!=null){
      for(const a of g.meshes[n.mesh].primitives){
        const p=get(a.attributes.POSITION,3),indices=a.indices!=null?get(a.indices,1):null
        const points=new Float32Array(p.length),v=new T.Vector3()
        for(let i=0;i<p.length;i+=3)v.fromArray(p,i).applyMatrix4(m).toArray(points,i)
        list.push({id,points,indices})
      }
    }
    if(n.children)for(const c of n.children)visit(c,m,id)
  }
  for(const child of g.scenes[0].nodes)visit(child,new T.Matrix4(),'')
  return list
}
export function triangles(mesh,fn){
  for(const {id,points:p,indices:j} of mesh){
    const n=j?j.length:p.length/3
    for(let i=0;i<n;i+=3){
      const a=3*(j?j[i]:i),b=3*(j?j[i+1]:i+1),c=3*(j?j[i+2]:i+2)
      fn(p[a],p[a+1],p[a+2],p[b],p[b+1],p[b+2],p[c],p[c+1],p[c+2],id)
    }
  }
}
// The actuator barrel pivots about the fixed root. The piston follows a
// pin rigidly attached to the DRS flap. Coordinates match src/wings.js.
const flapPivot=[2.342,.965],root=[2.126,.943],pin=[2.233,.913]
const angle0=Math.atan2(pin[1]-root[1],pin[0]-root[0])
const arm=hypot(pin[0]-flapPivot[0],pin[1]-flapPivot[1])
export function rate(point,id){
  const [x,y]=id==='drs'?flapPivot:id==='drsCylinder'?root:pin
  const r=hypot(point.x-x,point.y-y)
  if(id==='drs')return .46*r
  // Max. angular speed is bounded by pin speed / min. strut length.
  return .46*arm*(r/(flapPivot[0]-root[0]-arm)+(id==='drsCylinder'?0:1))
}
export function movePart(t,id,dst,src){
  const a=-.46*t,c=cos(a),s=sin(a)
  const [hx,hy]=flapPivot
  if(id==='drs')return dst.set(hx+c*(src.x-hx)-s*(src.y-hy),hy+s*(src.x-hx)+c*(src.y-hy),src.z)
  const [rx,ry]=root,[px,py]=pin
  const ox=hx+c*(px-hx)-s*(py-hy),oy=hy+s*(px-hx)+c*(py-hy)
  const arc=Math.atan2(oy-ry,ox-rx)-angle0,k=cos(arc),l=sin(arc)
  const fixed=id==='drsCylinder'
  const x=src.x-(fixed?rx:px),y=src.y-(fixed?ry:py)
  return dst.set((fixed?rx:ox)+k*x-l*y,(fixed?ry:oy)+l*x+k*y,src.z)
}
export const moving=id=>id==='drs'||id==='drsCylinder'||id==='drsPiston'
// Uniform finite volume grid, half domain with slip ground and car centre plane.
// Flow is +x, up is y, the driver's left is +z.
export function voxelise(mesh,h=.02,open=false){
  const nx=round(9.60/h),ny=round(2.24/h),nz=round(2.24/h),N=nx*ny*nz
  const stepY=nx,stepZ=nx*ny
  const blocked=new Uint8Array(N)
  const gills=new Uint16Array(nx*nz)
  function vent(x,y,z){
    const n=floor((x+4.8)/h)+nx*floor(Math.abs(z)/h)
    gills[n]=max(gills[n],floor(y/h)+1)
  }
  const scale=1/h
  // Long triangles are split along the longest axis. Their final AABBs
  // conservatively cover every touched cell, including thin wing skins.
  function cover(x,y,z,X,Y,Z,U,V,W){
    const a=floor(min(x,X,U)),b=floor(min(y,Y,V)),c=floor(min(z,Z,W))
    const A=floor(max(x,X,U)),B=floor(max(y,Y,V)),C=floor(max(z,Z,W))
    const n=(1+A-a)*(1+B-b)*(1+C-c)
    if(n>6){
      const l=(x-X)**2+(y-Y)**2+(z-Z)**2,m=(X-U)**2+(Y-V)**2+(Z-W)**2,t=(U-x)**2+(V-y)**2+(W-z)**2
      if(max(l,m,t)>.8){
        if(l>=m&&l>=t){
          const ox=.5*(x+X),oy=.5*(y+Y),oz=.5*(z+Z)
          cover(x,y,z,ox,oy,oz,U,V,W);cover(ox,oy,oz,X,Y,Z,U,V,W)
        }else if(m>=t){
          const ox=.5*(X+U),oy=.5*(Y+V),oz=.5*(Z+W)
          cover(x,y,z,X,Y,Z,ox,oy,oz);cover(x,y,z,ox,oy,oz,U,V,W)
        }else{
          const ox=.5*(U+x),oy=.5*(V+y),oz=.5*(W+z)
          cover(x,y,z,X,Y,Z,ox,oy,oz);cover(ox,oy,oz,X,Y,Z,U,V,W)
        }
        return
      }
    }
    for(let k=max(0,c);k<=C;k++)for(let j=max(0,b);j<=B;j++){
      let base=k*stepZ+j*stepY
      for(let i=a;i<=A;i++)blocked[base+i]=1
    }
  }
  const temp=new T.Vector3()
  triangles(mesh,(x,y,z,X,Y,Z,U,V,W,id)=>{
    if(id==='gillsL'||id==='gillsR'){
      vent(x,y,z);vent(X,Y,Z);vent(U,V,W)
    }
    if(open&&moving(id)){
      movePart(1,id,temp,temp.set(x,y,z));x=temp.x;y=temp.y
      movePart(1,id,temp,temp.set(X,Y,Z));X=temp.x;Y=temp.y
      movePart(1,id,temp,temp.set(U,V,W));U=temp.x;V=temp.y
    }
    // Include both halves, e.g. the offset pitot pipes.
    if(max(z,Z,W)>=0)cover((x+4.8)*scale,y*scale,z*scale,(X+4.8)*scale,Y*scale,Z*scale,(U+4.8)*scale,V*scale,W*scale)
    if(min(z,Z,W)<0)cover((x+4.8)*scale,y*scale,-z*scale,(X+4.8)*scale,Y*scale,-Z*scale,(U+4.8)*scale,V*scale,-W*scale)
  })
  // Mark air-connected cells. Internal powertrain cavities have no inflow.
  const queue=new Uint32Array(N)
  let count=1
  blocked[0]=2
  for(let q=0;q<count;q++){
    let i=queue[q],x=i%nx,y=floor(i/nx)%ny
    if(x>0&&!blocked[i-1]){blocked[i-1]=2;queue[count++]=i-1}
    if(x<nx-1&&!blocked[i+1]){blocked[i+1]=2;queue[count++]=i+1}
    if(y>0&&!blocked[i-nx]){blocked[i-nx]=2;queue[count++]=i-nx}
    if(y<ny-1&&!blocked[i+nx]){blocked[i+nx]=2;queue[count++]=i+nx}
    if(i>=stepZ&&!blocked[i-stepZ]){blocked[i-stepZ]=2;queue[count++]=i-stepZ}
    if(i<N-stepZ&&!blocked[i+stepZ]){blocked[i+stepZ]=2;queue[count++]=i+stepZ}
  }
  for(let i=0;i<N;i++)blocked[i]=+(blocked[i]!==2)
  return {nx,ny,nz,N,stepY,stepZ,h,blocked,open,gills}
}
// A radiator is a porous boundary, not a wall. The GLB closes the back
// of each duct with a heat-exchanger face at x=-.561. Remove flow in the
// last connected air cells ahead of it, then return the SAME amount just
// above the actual louvre meshes. The core and internal circuit are not
// resolved. There is no cooling source on levels too coarse for the duct.
function cooling(grid,rhs){
  const {nx,ny,nz,stepY:Y,stepZ:Z,h,blocked:b,gills}=grid
  if(h>.04)return
  const mouth=[],outlet=[]
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const x=(i+.5)*h-4.8,z=(k+.5)*h
    const top=gills[i+k*nx]
    if(top){
      for(let j=top;j<min(ny-2,top+3);j++){
        const n=i+Y*j+Z*k
        if(!b[n]&&!b[n+Y]&&b[n-Y]){outlet.push(n);break}
      }
    }
    if(x<-.641||x>=-.574||z<.341||z>.588)continue
    for(let j=0;j<ny;j++){
      const y=(j+.5)*h,n=i+Y*j+Z*k
      if(y>=.499&&y<.556&&!b[n]&&!b[n-1]&&b[n+1])mouth.push(n)
    }
  }
  if(!mouth.length||!outlet.length){
    if(h<=.02)throw Error('Cannot resolve the cooling circuit')
    return
  }
  // Dimensionless face flux for an assumed capture area of .006 m²
  // per side. This input controls the visualisation, not a measured rate.
  const flux=.006/(h*h)
  for(const n of mouth)rhs[n]-=flux/mouth.length
  for(const n of outlet)rhs[n]+=flux/outlet.length
}
const cubic=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
// Prescribe circulation around the inverted foils plus wake rotation,
// longitudinally accelerating floor flow, and wheel wakes. The magnitudes
// are chosen for legibility, not calibrated to race telemetry.
function initial(x,y,z,open,out){
  const g=r=>exp(-r*r)
  let u=1,v=0,w=0
  if(x<-.45){
    if(x>-3.65&&z<1.48&&y<1.25){
      const shift=.32*z,mid=.214-.048*g((z-.94)/.166),wy=y-mid
      const f=g((x+2.63-shift)/.46)*g((z-.438)/.664)
      // Upwash and pressure difference across the front-wing elements
      v+=.35*f*g(wy/.28)
      u-=.30*f*g((wy-.175)/.176);u+=.39*f*g((wy+.145)/.155)
      w+=.075*f*g((z-.692)/.338)*g((y-.183)/.223)
      // Front tyre wake stays close to the sides of the car.
      const tyre=g((x+1.3)/.73)*g((z-.841)/.23)*g((y-.365)/.40)
      u-=.19*tyre
      w+=.084*tyre
      v-=.06*tyre
    }
  }
  if(x>-1.8&&x<3.4&&z<.99&&y<.55){
    const under=(1-cubic(.05,.11,y))*g((z-.363)/.341)*cubic(-1.5,-.6,x)*(1-cubic(1.18,2.42,x))
    u+=.59*under
    // Diffuser entrainment
    const ramp=cubic(1,2.31,x)*(1-cubic(2.6,3.4,x))*g((z-.246)/.224)
    v+=.315*ramp*g((y-.14-.20*(x-2))/.171)
  }
  if(x>.3&&z<1.82&&y<2){
    const rear=cubic(1.26,2.46,x)*(1-cubic(3.41,5.03,x))
    const flap=open?.245:1
    const t=max(0,x-2.34)
    const neck=.876+min(.35,(x-2.18)*.31)*flap
    const wing=g((x-2.19)/.432)*g((z-.156)/.507)
    // Kutta-style velocity bias through wing and beam, unloaded when open
    u+=flap*wing*(.37*g((y-.696)/.126)-.31*g((y-1)/.119))
    v+=flap*wing*.443*g((y-neck)/.247)
    v+=.26*g((x-2.28)/.252)*g((z-.214)/.22)*g((y-.457)/.165)
    // Narrow twin rotating wakes convect upward: inner flow rises,
    // outboard tyre wakes roll towards the centre below each vortex.
    const gy=.698+t*(.228*flap+.054),gz=.57-.053*t
    const dy=y-gy,dz=z-gz,r2=dy*dy+dz*dz
    const roll=1.05*(.57+flap*.43)*rear*exp(-r2/.216)
    v-=roll*dz;w+=roll*dy
    const centre=g((z-.112)/.53)*g((y-gy)/.56)
    // With the flap unloaded, the beam wing and diffuser still turn the
    // lower wake. Do not flatten that flow together with the upper plume.
    v+=(.077+.391*flap)*rear*centre
    // Keep entrainment through the diffuser exit visible in the lower wake.
    v+=.252*rear*g((z-.154)/.348)*g((y-.28-.205*t)/.229)
    w-=.103*rear*g((z-.759)/.303)*g((y-.355-.108*t)/.327)
    u-=.243*g((x-2.41)/1.024)*g((z-.79)/.31)*g((y-.37)/.363)
  }
  out[0]=u;out[1]=v;out[2]=w
}
// Face-flux projection. Solve Lp=div(v*) with no-flow boundaries on
// occupied cells, centre plane and ground, p=0 on the far field.
// Coarser grids initialise the finer pressure to accelerate convergence.
export function solve(grid,coarse,iters=60){
  const {nx,ny,nz,N,h,stepY:Y,stepZ:Z,blocked:b,open}=grid
  const u=new Float32Array(N),v=new Float32Array(N),w=new Float32Array(N)
  const p=new Float32Array(N),f=new Float32Array(N)
  const inv=new Float32Array(N)
  let n=0
  const tmp=[0,0,0]
  const at=coarse&&sampler(coarse,[coarse.p])
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++,n++){
    if(b[n])continue
    const x=(i+.5)*h-4.8,y=(j+.5)*h,z=(k+.5)*h
    initial(x,y,z,open,tmp)
    u[n]=tmp[0];v[n]=tmp[1];w[n]=tmp[2]
    if(coarse&&i&&i<nx-1&&j<ny-1&&k<nz-1)p[n]=at(x,y,z)[0]*2
  }
  let count=0
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const n=k*Z+j*Y+i
    if(!i||i>=nx-1||j>=ny-1||k>=nz-1||b[n])continue
    const a=1-b[n-1],A=1-b[n+1],d=j?1-b[n-Y]:0,D=1-b[n+Y],e=k?1-b[n-Z]:0,E=1-b[n+Z]
    const deg=a+A+d+D+e+E
    // Negative face divergence.
    f[n]=.5*(a*(u[n-1]+u[n])-A*(u[n]+u[n+1])+(d?v[n-Y]+v[n]:0)-D*(v[n]+v[n+Y])+(e?w[n-Z]+w[n]:0)-E*(w[n]+w[n+Z]))
    if(!deg)throw Error("Isolated air cell")
    inv[n]=1/deg
    count++
  }
  cooling(grid,f)
  const relax=h>.07?1.82:h>.03?1.89:1.92
  let err
  for(let k=0;k<iters;k++){
    err=0
    for(let n=0;n<N;n++)if(inv[n]){
      const sum=(n%Z>=Y?p[n-Y]:0)+(n>=Z?p[n-Z]:0)+p[n-1]+p[n+1]+p[n+Y]+p[n+Z]
      const delta=(f[n]+sum)*inv[n]-p[n]
      err+=delta*delta
      p[n]+=relax*delta
    }
  }
  if(!Number.isFinite(err))throw Error('Diverged')
  console.log('mesh',h,'fluid cells',count,'RMS correction',sqrt(err/count).toPrecision(3))
  return {...grid,p,u,v,w}
}
export function velocities(field){
  const {nx,ny,nz,N,h,stepY:Y,stepZ:Z,blocked:b,p,u,v,w}=field
  const U=new Float32Array(N),V=new Float32Array(N),W=new Float32Array(N)
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const n=k*Z+j*Y+i
    if(b[n])continue
    const face=(a,m,l)=>(b[m]?0:.5*(a[n]+a[m])+l*(p[n]-p[m]))
    U[n]=.5*(face(u,n-1,-1)+face(u,n+1,1))
    V[n]=.5*((j?face(v,n-Y,-1):0)+face(v,n+Y,1))
    W[n]=.5*((k?face(w,n-Z,-1):0)+face(w,n+Z,1))
  }
  return {nx,ny,nz,N,h,stepY:Y,stepZ:Z,blocked:b,u:U,v:V,w:W}
}
export function sampler(grid,arrays=[grid.u,grid.v,grid.w]){
  const {nx,ny,nz,h,stepY:Y,stepZ:Z,blocked:b}=grid
  const out=new Float64Array(arrays.length)
  return function at(x,y,z){
    const rx=min(nx-1.00001,max(0,(x+4.8)/h-.5)),ry=min(ny-1.00001,max(0,y/h-.5)),rz=min(nz-1.00001,max(0,z/h-.5))
    const ix=floor(rx),iy=floor(ry),iz=floor(rz)
    out.fill(0)
    let den=0
    for(let k=0;k<2;k++)for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const n=ix+i+Y*(iy+j)+Z*(iz+k)
      if(b[n])continue
      const q=(i?rx-ix:1-rx+ix)*(j?ry-iy:1-ry+iy)*(k?rz-iz:1-rz+iz)
      den+=q
      for(let t=0;t<out.length;t++)out[t]+=arrays[t][n]*q
    }
    if(den>0)for(let t=0;t<out.length;t++)out[t]/=den
    return out
  }
}
