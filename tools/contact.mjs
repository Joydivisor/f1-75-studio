// Ray visibility at the turntable, integrated separately from the paint.
// A low-discrepancy cosine hemisphere fills a broad studio key. Orthographic
// projection onto y=0 is exact for directional rays. No colour from photos.
import {loadMesh} from './wind/grid.mjs'
import {writeFileSync} from 'node:fs'
const argv=process.argv.slice(2)
const mesh=loadMesh()
const N=+(argv.find(x=>/^\d+$/.test(x))||192)
const {min,max,round,sqrt,cos,sin,floor,ceil,hypot}=Math
const W=1536,H=W/2
const km=mesh.reduce((n,{points:p})=>n+p.length/3,0)
const tri=mesh.reduce((n,{points:p,indices:j})=>n+(j?.length||p.length/3),0)
const X=new Float32Array(km),Y=new Float32Array(km),Z=new Float32Array(km)
const xp=new Float32Array(km),yp=new Float32Array(km)
const ids=new Uint32Array(tri)
let left=Infinity,right=-Infinity,front=Infinity,rear=-Infinity
let k=0,h=0
for(const {points:p,indices:j} of mesh) {
 const n=p.length/3,total=j?j.length:n
 for(let i=0;i<total;i++)ids[h++]=k+(j?j[i]:i)
 for(let i=0;i<n;i++,k++){
   X[k]=p[3*i];Y[k]=max(0,p[3*i+1]);Z[k]=p[3*i+2]
   left=min(left,X[k]);right=max(right,X[k]);front=min(front,Z[k]);rear=max(rear,Z[k])
 }
}
const cx=(left+right)/2,cz=(front+rear)/2,meters=hypot(right-left,rear-front)*1.26,scale=W/meters
const depth=new Float32Array(W*H),weight=new Float32Array(W*H)
function expose(dx,dz){
 for(let i=0;i<km;i++){
   xp[i]=W*.5-.5+(X[i]-cx+Y[i]*dx)*scale
   yp[i]=H*.5-.5-(Z[i]-cz+Y[i]*dz)*scale
 }
 depth.fill(20)
 for(let n=0;n<tri;n+=3){
    const a=ids[n],b=ids[n+1],c=ids[n+2]
    const ax=xp[a],ay=yp[a],bx=xp[b],by=yp[b],cx=xp[c],cy=yp[c]
    const x0=max(0,ceil(min(ax,bx,cx))),x1=min(W-1,floor(max(ax,bx,cx)))
    const y0=max(0,ceil(min(ay,by,cy))),y1=min(H-1,floor(max(ay,by,cy)))
    if(x1<x0||y1<y0)continue
    const u=bx-ax,v=by-ay,s=cx-ax,t=cy-ay
    const d=u*t-v*s
    if(!d)continue
    const inv=1/d,za=Y[a],zb=Y[b]-za,zc=Y[c]-za
    for(let y=y0;y<=y1;y++){
      for(let x=x0;x<=x1;x++){
        const q=(t*(x-ax)-s*(y-ay))*inv
        const m=(u*(y-ay)-v*(x-ax))*inv
        if(q>=0&&m>=0&&q+m<=1){
          const p=y*W+x,z=za+zb*q+zc*m
          if(z<depth[p])depth[p]=z
        }
      }
    }
 }
 const r=1+dx*dx+dz*dz
 for(let i=0;i<depth.length;i++){
   const z=depth[i]
   if(z<20)weight[i]+=1/(1+1.72*z*z*r)
 }
}
console.time('Ground occlusion')
const na=round(.68*N),nb=N-na
for(let i=0;i<N;i++){
 const ambient=i<na
 const t=ambient?(i+.5)/na:(i-na+.5)/nb
 const r=ambient?sqrt(t/(1.02-t)):sqrt(-Math.log(1-t))
 const a=2.399963229728653*i
 expose((ambient?0:.309)+(ambient?1:.48)*r*cos(a),
        (ambient?0:-.191)+(ambient?1:.42)*r*sin(a))
 if((i+1)%24===0)console.log(i+1,'/',N)
}
// Filter speckle without blurring the tyre footprints.
const p=new Uint8Array(W*H),tmp=new Float32Array(W*H)
for(const step of [1,W,2,2*W,4,4*W]){
 for(let y=5;y<H-5;y++)for(let x=5;x<W-5;x++){
    const i=y*W+x,a=weight[i],b=weight[i-step],c=weight[i+step]
    const s=step===1||step===W?.23:.075
    const beta=1/(s*N)
    tmp[i]=a+.28*((b-a)/(1+((b-a)*beta)**2)+(c-a)/(1+((c-a)*beta)**2))
 }
 weight.set(tmp)
}
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=y*W+x,s=min(1,max(0,weight[i]/N))
 const edge=min(1,min(x,y,W-1-x,H-1-y)/60)
 p[i]=round(255*(.67*s+.304*Math.pow(s,1.65))*edge*edge*(3-2*edge))
}
const header=Buffer.alloc(16)
header.writeUInt16LE(W,0);header.writeUInt16LE(H,2)
header.writeFloatLE(meters,4);header.writeFloatLE(cx,8);header.writeFloatLE(cz,12)
const encoded=[]
function count(i){
 let j=i+1
 while(j<p.length&&j-i<128&&p[j]===p[i])j++
 return j-i
}
for(let i=0;i<p.length;){
 const n=count(i)
 if(n>2){encoded.push(127+n,p[i]);i+=n;continue}
 let j=i+1
 while(j<p.length&&j-i<128&&count(j)<3)j++
 encoded.push(j-i-1,...p.subarray(i,j));i=j
}
const result=Buffer.concat([header,Buffer.from(encoded)])
writeFileSync('src/contact.bin',result)
console.timeEnd('Ground occlusion');console.log(tri/3,'triangles',result.length,'bytes')
