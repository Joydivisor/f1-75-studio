// Suit sections and pattern pieces share the same millimetre coordinates.
// A station records distance, centre, two radii and the local panel normal.
export const rad=Math.PI/180,turn=2*Math.PI
export const mm=p=>p.map(k=>k*.001)
export const mix=(a,b,t)=>a+(b-a)*t
export const shape=(x,n)=>Math.sign(x)*Math.abs(x)**n
const bell=x=>Math.exp(-x*x)

// Trace the fine compression lines on the same curves that displace the
// panels. The broad fold is in the mesh, the narrow edge in the fabric dye.
function drape(map,length,creases){
  const canvas=map.image,c=canvas.getContext('2d')
  const W=canvas.width,H=canvas.height
  c.save();c.scale(H/length,H/length)
  const width=W*length/H
  for(const [at,amplitude,b,center,spread,slope,bend=0] of creases){
    const x0=(.5+center/turn)*width,reach=1.59*spread*width/turn
    for(const [shift,weight,color] of [[-.43,.91,'76,8,20,.085'],[-.45,.48,'64,8,12,.13'],
      [-.37,.112,'67,6,22,.14'],[.26,.58,'255,224,177,.067'],[.53,.14,'255,239,231,.06']]){
      const intensity=Math.min(1,amplitude/3.5)
      const fade=c.createLinearGradient(x0-reach,0,x0+reach,0)
      fade.addColorStop(0,'transparent');fade.addColorStop(.5,'rgba('+color+')');fade.addColorStop(1,'transparent')
      c.beginPath();c.lineWidth=b*weight;c.strokeStyle=fade;c.globalAlpha=intensity
      for(let i=-18;i<=18;i++){
        const x=i*reach/18,a=x*turn/width
        const y=at+slope*Math.sin(a)+bend*(1-Math.cos(a))+shift*b
        c[i===-18?'moveTo':'lineTo'](x0+x,y)
      }
      c.stroke()
    }
  }
  c.restore()
}

export function atelier(K,body){
  const {T,mat,surf,tube,row,tex}=K
  const knit=tex(64,64,c=>{
    for(let j=0;j<64;j++)for(let i=0;i<64;i++){
      const a=(i+j)*turn/8,b=(i-j)*turn/4
      const n=Math.round(128+27*Math.sin(a)+12*Math.sin(b))
      c.fillStyle='rgb('+n+','+n+','+n+')';c.fillRect(i,j,1,1)
    }
  })
  knit.wrapS=knit.wrapT=T.RepeatWrapping
  knit.colorSpace=T.NoColorSpace
  knit.repeat.set(34,25)
  function fabric(name,w,h,paint,scale=1.82,r=.79){
    const map=tex(Math.ceil(w*scale),Math.ceil(h*scale),(c,W,H)=>{
      c.scale(W/w,H/h);c.translate(w/2,0)
      paint(c,w,h)
      const fall=c.createLinearGradient(-w/2,0,w/2,0)
      for(const [pos,amount] of [[0,.07],[.22,.18],[.45,0],[.68,.09],[.8,.15],[1,.07]]){
        fall.addColorStop(pos,'rgba(25,7,18,'+amount+')')
      }
      c.fillStyle=fall;c.fillRect(-w/2,0,w,h)
    })
    const m=mat(0xffffff,r,0,{map,bumpMap:knit,bumpScale:.000156})
    m.name=name
    return m
  }
  const red=mat(0xce1422,.75,0),thread=mat(0x94121b,.82,0)
  const black=mat(0x141317,.8,.01),leather=mat(0x212126,.51,.03)
  const binding=mat(0x36363a,.63,.02),ivory=mat(0xe4e1d7,.72,.01)
  const trace=(m,fn,r=.84,n=30,k=5)=>tube(body,m,Array.from({length:n+1},(_,j)=>mm(fn(j/n))),r*.001,n,k)
  const patch=(m,fn,nu,nv,closed=false)=>{
    const o=surf(body,m,nu,nv,(u,v)=>mm(fn(u,v)))
    const {uv,normal}=o.geometry.attributes
    const N=new T.Vector3(),B=new T.Vector3()
    for(let i=0;i<=nu;i++){
      const a=i*(nv+1),b=a+nv
      if(closed){
        N.fromBufferAttribute(normal,a).add(B.fromBufferAttribute(normal,b)).normalize()
        normal.setXYZ(a,N.x,N.y,N.z);normal.setXYZ(b,N.x,N.y,N.z)
      }
      // The cutting pattern wraps around v, following the limb down u.
      for(let j=0;j<=nv;j++)uv.setXY(a+j,j/nv,1-i/nu)
    }
    return o
  }
  // Folds compress the inside of a joint. A shorter reverse slope on one
  // side of every fold catches the edge of the overhead studio strip.
  function sleeve(m,stations,{side=1,n=60,k=32,creases=[],grain=0,ex=.89}={}){
    const length=stations.at(-1)[0]
    if(m.map&&creases.length)drape(m.map,length,creases)
    const point=(s,a,off=0)=>{
      const [x,y,z,d,w,t,e=ex]=row(stations,s)
      const cos=Math.cos(a),sin=Math.sin(a),f=t*rad
      let ripple=grain*(.67*Math.sin(7*a+s*.046)+.41*Math.sin(13*a-.068*s)+.27*Math.sin(20*a+s*.147))
      for(const [at,amplitude,b,center,spread,slope,bend=0] of creases){
        const angle=a-center,j=2*Math.sin(angle/2)/spread
        if(Math.abs(j)>2.8)continue
        const p=(s-at-slope*Math.sin(angle)-bend*(1-Math.cos(angle)))/b
        if(Math.abs(p)>4)continue
        ripple+=amplitude*bell(j)*(bell(p-.71)-.93*bell((p+.49)*1.51))
      }
      const r=off+ripple*Math.min(1,d/18,w/18),u=(d+r)*shape(cos,e)
      return [x+u*Math.cos(f),y+u*Math.sin(f),side*(z+(w+r)*shape(sin,e))]
    }
    patch(m,(u,v)=>point(u*length,(v-.5)*turn),n,k,true)
    return point
  }
  return {K,body,fabric,patch,sleeve,trace,red,thread,black,leather,binding,ivory}
}
