import {mix,turn} from './driver-shape.js'
import {cat,stamp,text,white,quilt} from './driver-print.js'
import {richardMille} from './livery-marks.js'

// Local coordinates are lateral distance to the steering column, height
// along the face and distance aft of the wheel. The column is raked 0.367 rad.
const co=Math.cos(.367),si=Math.sin(.367)
const wheel=([b,y,d],side=1)=>[-570+co*d-si*y,534+si*d+co*y,side*b]

export function gloves(A,logos){
  const {K,sleeve,trace,patch,fabric,black,ivory,binding}=A
  const {T}=K,V=T.Vector3
  const gloveMat=K.mat(0x222226,.72,.013)
  for(const side of [-1,1]){
    const gauntlet=fabric('Glove gauntlet',264,211,(c,w,h)=>{
      c.fillStyle='#242327';c.fillRect(-w/2,0,w,h)
      for(const y of [4,7,79,83])quilt(c,w,y)
      c.save();c.translate(w*.25,0);c.scale(side,1)
      stamp(c,cat,0,33,43,22,Math.PI)
      stamp(c,richardMille,0,64,59,5.4,Math.PI)
      stamp(c,logos.shell,0,100,35,35,Math.PI)
      stamp(c,logos.shield,1,155,30,39.6,Math.PI)
      c.fillStyle='#145fc5';c.fillRect(-50,14,8,38)
      text(c,'BIOTECH',-46,33,33,5,white,-Math.PI/2)
      c.restore()
      c.save();c.translate(-23,38);c.scale(side,1);c.rotate(-Math.PI/2)
      c.fillStyle='#d8d6ce';c.fillRect(-23,-14,46,28)
      c.lineWidth=.52;c.strokeStyle='#555454';c.strokeRect(-21.9,-12.9,43.8,25.8)
      c.fillStyle='#4c4b4a';c.fillRect(-20,-3,40,.62)
      text(c,'PUMA',-11,-8,15,5,'#282828')
      text(c,'MOTORSPORT',10,-8,19,3.3,'#282828')
      text(c,'RACING GLOVES',0,2,34,3.6,'#323232')
      text(c,'SCUDERIA FERRARI',0,8,29,2.65,'#383836')
      c.restore()
      c.save();c.translate(-67,51);c.scale(side,1)
      text(c,'16',0,0,40,19,white,Math.PI*.5)
      c.restore()
      for(let j=0;j<4;j++){
        c.lineWidth=2.9;c.strokeStyle='#dfdfd6';c.beginPath()
        c.moveTo(12,126+7*j);c.quadraticCurveTo(-51,127+6*j,-81,190+4*j);c.stroke()
      }
    },3.35,.75)
    const glove=sleeve(gauntlet,[
      [0,-440,413,175,47,46,35],[5,-443,418,175,48,47,35],
      [25,-456,433,172,44,43,32],[57,-476,458,167,38.3,37.3,29],
      [80,-491,478,162,33,32,34],[91,-498,485,161,33,32,49],
      [113,...wheel([157,-47,46]),36,28,71],[139,...wheel([155,-31,32]),39,23,91],
      [160,...wheel([156,-23,19]),40.7,18,102],[178,...wheel([156,-20,6]),41,16.9,109],
      [196,...wheel([152,-19,-6]),40,14.1,111],[206,...wheel([149,-19,-12]),36,11,111],
      [211,...wheel([145,-19,-15]),29,0,111]
    ],{side,n:50,k:32,grain:.48,ex:.81,creases:[
      [18,1.54,4,1.3,.65,21],[37,1.58,4,.2,.6,-17],[62,1.45,4,.83,.91,12],
      [76,2,4,1.7,.97,-10],[85,2.2,3,.33,.84,6],[94,1.65,4,1.1,.87,8],
      [113,1.7,6,2.1,.98,19],[162,1.25,4,.38,.71,-29],[188,1,4,1.5,.7,21]
    ]})
    for(const t of [.4,79,84])trace(black,u=>glove(t,turn*u,.19),t<1?1.63:.69,32)
    for(const a of [-.14,3.09])trace(binding,u=>glove(8+193*u,a,.45),.75,36)
    function finger(points,r,thumb=false){
      const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
      const steps=24
      // A stable transverse frame keeps the raised palm print on the
      // gripping side as the last phalanx curls under the carbon blade.
      function point(u,a,offset=0){
        const p=curve.getPointAt(u),dir=curve.getTangentAt(u)
        const inward=new V().crossVectors(thumb?new V(0,0,-1):new V(0,1,0),dir).normalize()
        const up=new V().crossVectors(dir,inward).normalize()
        const l=u*7,j=Math.min(6,Math.floor(l))
        const diam=[1.16,1.08,.97,.98,.93,.94,.91,.62]
        const soft=Math.sqrt(Math.max(0,1-Math.max(0,(u-.903)/.097)**2))
        const folds=(Math.cos(15*u)+.52*Math.cos(37*u))*.28
        const radius=(r*mix(diam[j],diam[j+1],l-j)+folds)*soft+offset
        p.addScaledVector(inward,radius*Math.cos(a)).addScaledVector(up,.973*radius*Math.sin(a))
        return wheel(p.toArray(),side)
      }
      patch(gloveMat,(u,v)=>point(u,(v-.5)*turn),steps,13,true)
      for(const a of [-1.73,1.73])trace(black,t=>point(.13+.831*t,a,.13),.68,19)
      for(const f of [-1,0,1]){
        trace(ivory,t=>point(.568+.329*t,.44*f,.27),.83,10,5)
      }
      for(const t of [.354,.445]){
        trace(ivory,v=>point(t,.48*(v*2-1),.21),1.1,6)
      }
    }
    finger([[153,10,5],[150,11,-12],[139,12,-23.5],[124,12,-26],[110,12,-20],[103,12,-9],[104,12,1]],10)
    finger([[154,-10,5],[149,-9,-13],[139,-8,-23],[123,-8,-28],[111,-7,-25],[102,-6,-22],[96,-5,-18]],10.4)
    finger([[155,-30,4],[150,-30,-12],[137,-29,-23.5],[124,-28,-28],[112,-28,-24.5],[103,-28,-20],[98,-29,-14]],10.1)
    finger([[151,-47,7],[147,-49,-9],[136,-49,-22],[124,-49,-24],[112,-50,-20],[104,-50,-11],[104,-50,-6]],8.87)
    finger([[147,-27,35],[137,-16,34],[124,-8,32.55],[113,3,27],[104,10,19],[98,15,11],[96,17,4]],12.25,true)
  }
}
