import {atelier,mm,mix,turn} from './driver-shape.js'
import {uniform,stamp,cat,text,scarlet,quilt} from './driver-print.js'
import {gloves} from './driver-gloves.js'
import {boots} from './driver-boots.js'

// Positions follow the existing seat mould, wheel rake and helmet aperture.
// Separate panels preserve grain direction through the bent elbows and knees.
function suit(A,cloth){
  const {sleeve,trace,patch,thread,black}=A
  const trunk=sleeve(cloth.torso,[
    [0,-185,566,0,5,24,167],[12,-180,559,0,59,107,166],[28,-177,545,0,83,142,167],
    [58,-178,520,0,99,157,164],[102,-190,489,0,110,153,161],[155,-205,453,0,111,145,156],
    [197,-221,417,0,103,136,154],[238,-237,378,0,94,131,151],[285,-261,334,0,92,131,148],
    [325,-285,302,0,94,143,145],[367,-309,269,0,95,149,141],[401,-342,255,0,83,141,145],
    [426,-366,250,0,59,111,148],[440,-397,241,0,0,0,151]],
    {n:102,k:62,ex:.946,grain:1.13,creases:[
      [51,2.4,6,.69,.5,-35],[98,2.8,6,-.92,.6,42],[142,3,6,.58,.79,-16],
      [159,3.2,8,-.67,.56,-22],[216,4.1,8,.74,.44,38],[228,2.7,6,-.89,.59,-23],
      [253,2.7,5,.66,.83,-20],[264,3.9,7,-.56,.47,29],[282,4.2,7,.68,.59,65],
      [296,4,5,-.93,.58,-47],[314,3.6,9,.01,1.42,14],[325,3.45,7,.26,.5,-26],
      [342,5.4,8,-.73,.64,55],[359,3.2,9,.88,.66,-34],[370,4.2,5,.14,.6,-21],
      [388,2.7,7,.91,.64,-18],[401,2.1,7,-.65,.64,17],[275,3.08,9,3.1,.81,35]
    ]})
  // Concealed front zip and the raised, double-sewn placket.
  const zip=(u,v)=>trunk(49+324*u,(v-.5)*.105,1.45+.72*Math.sin(Math.PI*v))
  patch(thread,zip,91,5)
  trace(black,u=>zip(u,.926),1.05,88)
  for(const f of [-1,1])trace(thread,u=>trunk(54+311*u,f*.475,.7),.63,58)
  const arm=[
    [0,-167,546,113,0,0,146],[16,-169,540,144,31,38,143],
    [33,-174,528,148,53,55,145],[53,-181,507,151,63,63,147],
    [88,-198,478,159,62,65,148],[127,-219,445,165,59,63,149],
    [174,-247,410,173,60,58,145],[209,-272,381,179,53,53,140],
    [244,-299,348,185,51,49,129],[269,-319,333,188,49,46,115],
    [293,-341,325,189,49,44,85],[311,-358,329,188,47,46,61],
    [336,-386,348,185,48,47,46],[367,-408,373,181,49,45,41],
    [416,-443,419,174,41,40,35],[434,-454,432,171,34,32,34],
    [453,-467,450,168,21,20,31],[469,-475,459,164,0,0,30]]
  const leg=[
    [0,-222,264,66,0,0,92],[8,-239,253,68,42,48,92],
    [16,-264,249,70,55,60,93],[30,-293,253,71,66,70,96],
    [44,-329,258,72,77,72,99],[60,-370,263,73,83,73,105],
    [90,-408,273,75,88,76,110],
    [126,-442,285,77,88,77,111],[177,-489,306,80,85,77,111],
    [230,-542,329,83,82,75,111],[288,-599,355,85,78,69,111],
    [337,-646,377,86,75,66,109],[378,-684,393,86,73,64,101],
    [398,-705,399,86,71,63,95],[419,-726,402,86,69,61,90],
    [449,-753,402,85,69,60,83],[476,-782,395,84,67,57,79],[527,-829,382,85,65,58,74],
    [586,-885,364,86,67,64,74],[648,-945,348,86,65,62,79],
    [697,-996,341,86,60,55,84],[750,-1047,337,86,55,50,89],
    [794,-1093,338,86,46,44,91],[810,-1108,339,86,41,39,91],
    [827,-1127,341,86,34,34,92],[855,-1155,343,86,23,23,93]]
  for(const [i,side] of [-1,1].entries()){
    const f=sleeve(cloth.arms[i],arm,{side,n:106,k:36,grain:1.38,ex:.954,creases:[
      [40,3.4,7,1.05,.93,-8*side],[62,2.75,5,.38,.61,17],[110,3.4,6,-.06,.45,16,39],
      [137,2.6,6,1.9,.65,-25],[162,2.5,6,.7,.7,-34],[179,3.7,6,-.1,.7,18,-37],
      [199,3.9,7,.6,.77,27],[222,3.9,8,1.99,.59,-28],[225,4.86,6,.39,.72,-24],
      [247,5.81,7,-.02,.95,13,50],[261,3.56,5,1.54,.69,-8],
      [277,5.15,7,.32,.84,35*side],[295,4.5,7,2.26,.93,-15],[304,3.7,7,.62,.81,19],
      [325,4.37,6,.17,.9,-29,-15],[332,3.48,6,1.43,.71,-37],
      [360,3.5,6,2.31,.73,-17],[369,2.81,5,-.16,.97,14],[393,2.95,7,.88,.41,19],
      [401,2.4,5,2.1,.83,12],[430,3.74,7,.23,.78,-21]
    ]})
    for(const u of [48,296])trace(black,v=>f(u,v*turn,.35),.68,38)
    trace(thread,u=>f(298+126*u,2.27,.47),.71,31)
    // The red extraction loop is sewn over the black upper sleeve.
    const tab=A.fabric('Shoulder extraction tab',92,49,(c,w,h)=>{
      c.fillStyle=scarlet;c.fillRect(-w/2,0,w,h)
      text(c,'Snapdragon',7,14,64,10)
      stamp(c,cat,-18,34,30,16)
      quilt(c,w,45)
    },3.5)
    patch(tab,(u,v)=>f(13+40*u,1.01+(v-.5)*1.62*side,2.4+2*Math.sin(Math.PI*u)),14,14)
    const g=sleeve(cloth.legs[i],leg,{side,n:156,k:38,grain:1.25,ex:.934,creases:[
      [89,4,8,.5,.74,32*side],[108,4.15,8,-.5,.56,-28],[142,3.8,9,.3,.64,8],
      [153,2.67,7,1.21,.48,-24],[216,3.46,7,1.09,.73,52],[235,3.44,8,.28,.54,-17],
      [274,3.5,8,.88,.76,-35],[312,4.5,7,1.28,.49,39],[331,4,8,-.36,.63,-18,38],
      [350,4.5,9,1.27,.49,-19],[372,5.43,7,1.89,.77,31],[399,4,6,-1.43,.74,27],
      [413,5.52,8,1.85,.73,-27],[449,4.7,8,1.08,.76,43*side],[473,5.25,7,-.68,.96,25,19],
      [493,4.4,8,1.94,.9,-16],[529,4.18,8,.99,.93,-23],[566,3.1,6,-.26,.64,25],
      [574,3.93,7,1.51,.8,39],[621,2.78,7,1.34,.83,-40],[662,3.9,7,.25,.84,14],
      [690,3.79,6,1.32,.81,-36],[702,4.13,8,-1.14,.73,36*side],[720,3.52,6,1.45,.9,-19],
      [747,4.95,6,.21,.8,22],[751,4.5,7,1.26,.71,-26],[773,4.6,6,.35,.87,-15],
      [786,3.74,5,2.22,.81,-12],[797,4.93,6,.95,.87,17],[811,4.6,5,.07,.93,-12]
    ]})
    trace(thread,u=>g(81+723*u,1.46,.95),.8,94)
    for(const s of [788,792])trace(thread,u=>g(s,turn*u,.4),.7,28)
  }
}

function hood(A){
  const {fabric,sleeve,patch,trace,binding,black,ivory,red,thread,body,K}=A
  const headStart=body.children.length
  const nomex=fabric('Balaclava',552,326,(c,w,h)=>{
    c.fillStyle='#eee8d8';c.fillRect(-w/2,0,w,h)
    for(const x of [-104,104,-187,187]){
      c.fillStyle='#ccc8b9';c.fillRect(x,0,2,h)
    }
    for(const y of [73,229,272])quilt(c,w,y,.46)
  })
  const mask=sleeve(nomex,[
    [0,-217,864,0,0,0,180],[8,-217,856,0,40,32,180],
    [28,-216,836,0,76,64,180],[54,-215,810,0,90,73,180],
    [79,-213,785,0,96,80,180],[111,-213,753,0,99,83,180],
    [137,-218,727,0,99,83,180],[170,-224,694,0,101,81,180],
    [195,-222,669,0,103,77,180],[228,-222,636,0,92,73,180],
    [252,-219,612,0,76,67,180],[271,-215,593,0,61,63,180],
    [289,-213,575,0,62,62,180],[317,-211,547,0,64,66,180],[326,-212,538,0,56,61,180]
  ],{n:58,k:44,grain:.31,creases:[
    [212,1.4,4,.65,.8,12],[229,2.41,5,-.84,.6,15],[249,2.4,5,1.29,.82,-15],
    [253,3.57,6,-.86,1.12,23],[263,3.35,5,.26,1.13,-13],[270,2.8,5,1.28,.8,8]
  ]})
  // The head inside the opaque visor is a blank, fabric-covered fit form.
  const opening=(u,v)=>{
    const x=u*2-1,t=Math.sqrt(Math.max(0,1-x*x))
    return mask(133+(v-.5)*49*t-7*x*x,1.08*x,1.26)
  }
  patch(black,opening,36,13)
  for(const v of [0,1])trace(ivory,u=>opening(u,v),2.36,44)
  for(const side of [-1,1])trace(ivory,u=>mask(13+293*u,side*1.17,.9),1.25,46)
  // Leave the suit collar and restraint in view in the onboard camera.
  for(const o of body.children.slice(headStart))o.userData.underHelmet=true
  const collar=(u,v)=>{
    const a=(v-.5)*turn,t=Math.cos(a)
    return [-205-(74+6*u)*t,544+37*u-9*t*t+6*Math.sin(a-.65),(74+9*u)*Math.sin(a)]
  }
  patch(red,collar,6,46,true)
  patch(red,(u,v)=>{
    const p=collar(1,v),a=(v-.5)*turn
    return [p[0]+24*u*Math.cos(a),p[1]-5*u,p[2]-22*u*Math.sin(a)]
  },3,46,true)
  trace(thread,u=>collar(.92,u),1.5,48)
  patch(thread,(u,v)=>{const p=collar(.22+.7*u,.486+(v-.5)*.117);p[0]-=2;return p},5,12)
  // Carbon yoke and two padded legs of the head-and-neck support.
  const yoke=(u,v,d=0)=>{
    const t=2*u-1
    return [-101+10*v-(8+9*v)*t*t+d,537+75*v-(5+35*v)*t*t,85*t]
  }
  for(const d of [-4,4])patch(K.M.carbon,(u,v)=>yoke(u,v,d),28,8)
  for(const h of [0,1]){
    patch(binding,(u,v)=>yoke(u,h,8*v-4),28,2)
    trace(black,u=>yoke(u,h),3.6,32,7)
    patch(black,(u,v)=>yoke(h,u,8*v-4),8,2)
  }
  for(const s of [-1,1]){
    const hans=(u,v,o=0)=>{
      const [x,h,z,w,t]=K.row([
        [0,-101,517,56,22,96],[.16,-107,555,81,26,69],
        [.41,-157,562,94,30,76],[.62,-219,559,96,30,102],
        [.78,-262,542,93,29,127],[.94,-286,510,88,27,144],[1,-292,494,86,22,152]],u)
      // Roll the inner edge up against the collar and the outer edge down
      // towards the shoulder, leaving room for the webbing on top.
      const arch=5.55*Math.exp(-(((u-.634)/.148)**2))
      const r=o+K.T.MathUtils.smoothstep(u,.394,.623)*(2.1+arch+7.15*(1-2*v))
      return [x+r*Math.cos(t*Math.PI/180),h+r*Math.sin(t*Math.PI/180),s*(z+(v-.5)*2*w)]
    }
    for(const [m,d] of [[black,-7],[K.M.carbon,2.2]])patch(m,(u,v)=>hans(u,v,d),28,7)
    for(const v of [0,1]){
      patch(binding,(u,t)=>hans(u,v,mix(-7,2.2,t)),28,2)
      trace(black,u=>hans(u,v,2.2),1.8,28)
    }
    for(const a of [0,1])patch(black,(u,v)=>hans(a,u,mix(-7,2.2,v)),6,2)
    trace(black,u=>[-109-48*u,574+60*u,s*(76-22*u)],2.6,12)
    K.cyl(body,K.M.titanium,mm([-157,634,54*s]),.0049,.006,'z',14)
  }
}
export function buildDriver(K){
  const body=K.part('cockpit','driver','赛车手与防火服','Driver and race suit',[.17,.81,-.22])
  const A=atelier(K,body)
  const clothes=uniform(A)
  suit(A,clothes)
  gloves(A,clothes.logos)
  boots(A)
  hood(A)
  return body
}
