// Six-point belt set in its fitted position. Width, twist and lay are
// independent of the centre line where the webbing crosses the shoulders.
import {mm} from './driver-shape.js'

export function harnessBelts(K,part,belt,trim,titanium){
  const {T,M,mat,tex,surf,row,tube,box,cyl}=K
  const web=tex(96,128,c=>{
    c.fillStyle='#e1e1de';c.fillRect(0,0,96,128)
    for(let i=0;i<128;i+=3){
      c.fillStyle=i%2?'#b4b1b1':'#c5c4c3';c.fillRect(0,i,96,1)
    }
    for(const j of [5,90]){
      c.fillStyle='#616164';c.fillRect(j-1,0,3,128)
      c.fillStyle='#faf7e8'
      for(let i=0;i<128;i+=9)c.fillRect(j,i,1,6)
    }
  })
  web.wrapS=web.wrapT=T.RepeatWrapping
  web.repeat.set(6,1)
  belt.map=web;belt.name='Harness webbing'
  const edge=mat(0x610f18,.79,0)
  const strap=(path,side,n)=>{
    const pt=(u,v)=>{
      const [x,y,z,dx,dy,dz]=row(path,u),w=v*2-1
      return mm([x+w*dx,y+w*dy,side*(z+w*dz)])
    }
    const o=surf(part,belt,n,6,pt)
    const uv=o.geometry.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i))
    for(const v of [.02,.98]){
      tube(part,edge,Array.from({length:n+1},(_,j)=>pt(j/n,v)),.00124,n,5)
    }
  }
  const block=(m,pos,d,v=0,r=2)=>{
    const o=box(part,m,mm(pos),mm(d),r*.001);o.rotation.z=v;return o
  }
  for(const s of [-1,1]){
    strap([
      [0,-58,510,78,0,0,21],[.073,-90,550,83,0,2,22],
      [.113,-106,562,85,0,-1,22],[.242,-157,570,94,1,0,22],
      [.38,-218,573,96,1,-5.5,22],[.481,-273,553,92,3.7,-4.5,22],
      [.576,-296,519,87,5,-3.6,22],[.644,-308,492,82,4,-3,22],
      [.702,-314,468,79,5,-5,22],[.797,-322,439,68,7,-6,22],
      [.866,-336,411,56,8,-5,22],[.951,-358,383,34,10,-6,18],
      [1,-367,374,20,9,-6,14]],s,51)
    strap([
      [0,-310,206,181,20,0,0],[.194,-339,271,158,19,4,4],
      [.403,-363,323,140,15,8,7],[.558,-373,349,113,13,10,6],
      [.741,-380,358,81,14,13,0],[1,-382,360,22,14,13,0]],s,30)
    strap([
      [0,-486,228,25,3,2,11],[.295,-495,278,14,0,0,11],
      [.608,-452,307,12,0,0,10],[.83,-418,331,11,0,0,10],
      [1,-395,347,10,0,0,9]],s,19)
    const rot=-.313
    block(titanium,[-318,468,s*77],[7,41,54],rot)
    block(trim,[-322,469,s*77],[4,32,46],rot,1)
    block(belt,[-325,468,s*77],[3.5,25,40],rot,1)
    block(M.dark,[-329,468,s*77],[5,6,47],rot,1)
    cyl(part,titanium,mm([-311,214,s*177]),.011,.018,'z',16)
    block(M.dark,[-376,359,s*28],[16,11,21],.786)
  }
  const pivot=new T.Group();part.add(pivot)
  pivot.position.fromArray(mm([-382,360,0]));pivot.rotation.z=.85
  for(const [m,y,r,d,n] of [[M.dark,3,30,12,36],[titanium,10,29,5,36],[trim,13.5,24,4,36],[M.dark,16,16,3,24]]){
    cyl(pivot,m,mm([0,y,0]),r*.001,d*.001,'y',n)
  }
  box(pivot,M.red,mm([0,20,0]),mm([47,9,14]),.003).rotation.y=.43
  cyl(pivot,titanium,mm([0,25,0]),.004,.002,'y',8)
}
