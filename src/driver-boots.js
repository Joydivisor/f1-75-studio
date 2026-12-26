import {mix,shape,turn} from './driver-shape.js'
import {cat,stamp,text,white} from './driver-print.js'

// Boot last, measured heel to toe. Each upper and sole share the same
// outline, with a narrower midfoot, a rounded heel and a turned-up toe.
export function boots(A){
  const {K,patch,sleeve,fabric,trace,binding,leather,black,ivory}=A
  const rubber=K.mat(0x151517,.83,0),foxing=K.mat(0xa20c1d,.5,.05)
  const rows=[
    [-11,0,20,10],[-8,18,42,8],[-2,28,73,5],[6,35,99,3],[21,38,114,1],
    [43,39,126,1],[65,39,126,2],[85,39,111,3],[103,40,96,5],[127,41,78,7],
    [152,44,67,5],[182,48,60,2],[202,48,57,2],[219,47,54,4],[235,43,52,7],
    [250,37,48,11],[260,30,43,15],[266,20,39,21],[269,0,32,25]
  ]
  for(const side of [-1,1]){
    const p=(s,t,b)=>[-1217-.395*s+.919*t,289+.919*s+.395*t,side*(86-.038*s+b)]
    const foot=(s,a,d=0)=>{
      const [w,h,r]=K.row(rows,s),c=Math.cos(a),k=shape(c,.71),v=shape(Math.sin(a),.695)
      const wrinkle=.9*Math.sin(.35*s+v*8)*Math.exp(-(((s-99)/40)**2))
      return p(s,mix(r+7,h,.5+.5*k)+(d+wrinkle)*c,v*(w*(1-.102*k)+d+wrinkle))
    }
    const tread=(s,v,d=0)=>{
      const [w,,r]=K.row(rows,s)
      const f=Math.min(1,w/18)
      return p(s,r+5.4+5.4*shape(Math.cos(v),.41)*f+d,1.013*w*shape(Math.sin(v),.62))
    }
    patch(leather,(u,v)=>foot(-11+280*u,(v-.5)*turn),48,32,true)
    patch(rubber,(u,v)=>tread(-11+280*u,turn*v),56,22,true)
    for(const f of [-1,1]){
      trace(black,u=>tread(1+259*u,f*1.47),1.19,38)
      // Racing-shoe formstrip and the fine white outline on each quarter.
      const ribbon=(u,v,d=1.1)=>{
        const s=36+u*155
        return foot(s,f*(1.06+1.046*u**1.6+(v-.5)*(.12+.764*u**2.2)),d)
      }
      patch(foxing,ribbon,29,5)
      for(const v of [0,1])trace(ivory,u=>ribbon(u,v,1.59),.78,34)
      for(let j=0;j<3;j++)trace(binding,u=>foot(76+j*14+19*u,f*(1.37+.41*u+.085*j),1),.67,10)
    }
    // Tongue, stitched lacing throat, ferrules and individual crossing laces.
    const tongue=(u,v)=>foot(84+u*135,(v-.5)*.756,2.1)
    patch(black,tongue,29,11)
    for(const f of [-1,1]){
      trace(ivory,u=>foot(86+u*127,f*(.49-.095*u),1.28),.92,27)
      trace(black,u=>foot(86+u*124,f*(.555-.095*u),1.2),1.21,26)
      trace(ivory,u=>foot(211+28*u,f*(.404+.835*u**1.81),1.53),.79,14)
      trace(ivory,u=>foot(239+17*u,f*(1.24-1.24*u),1.53),.73,12)
      for(let i=0;i<7;i++){
        const s=93+i*17.4
        const eye=u=>foot(s+2.8*Math.sin(turn*u),f*(.327+.066*Math.cos(turn*u)),3.4)
        trace(binding,eye,.86,10)
        if(i===6)continue
        trace(leather,u=>foot(s+17.4*u,f*.327*(1-2*u),3.6+(f>0?4.58:1.1)*Math.sin(Math.PI*u)),1.97,9,7)
      }
    }
    for(let i=0;i<16;i++){
      const s=7+i*15.7
      trace(binding,u=>tread(s+3.3*Math.sin(Math.PI*u),Math.PI-.865+1.73*u,-.49),.71,11)
    }
    const band=fabric('Boot ankle strap',285,63,(c,w,h)=>{
      c.fillStyle='#202025';c.fillRect(-w/2,0,w,h)
      c.save();c.translate(67,24);c.scale(side,1)
      text(c,'16',0,1,24,12,white,Math.PI,'italic bold 100px Arial')
      c.restore()
      stamp(c,cat,0,27,34,17,Math.PI)
      c.fillStyle='#ddded5';c.fillRect(-w/2,4,w,2.5)
      c.fillStyle='#c81e28';c.fillRect(-w/2,6.5,w,3.7)
    },3,.63)
    const cuff=sleeve(band,[
      [0,-1098,340,86,46.5,46,90],[4,-1102,340,86,51,48,90],[16,-1114,339,86,50,47,87],
      [36,-1135,339,86,49.5,45,82],[51,-1149,342,86,45,41,79],[63,-1161,344,86,40,38,74]
    ],{side,n:14,k:32,grain:.25})
    for(const t of [0,41])trace(black,v=>cuff(t,v*turn,.7),1.25,36)
  }
}
