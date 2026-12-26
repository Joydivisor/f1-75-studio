import {ink} from './ink.js'
import {finPrint} from './anniversary.js'
import {eyewear,freight,scudetto,jet,bearings,plugs} from './pod-ink.js'
import {santanderStacked,richardMille,mahle,pirelli150} from './livery-marks.js'
const pi=Math.PI, mix=(a,b,u)=>a+(b-a)*u, pow=(x,f)=>Math.sign(x)*Math.pow(Math.abs(x),f)
export function buildBody(K){
 const {T,M,mat,mesh,box,cyl,tube,surf,decal,label,part,row}=K
 const {number,shell,santander,aws,omr,velas,palantir}=ink(K)
 const obs=mat(0x090b0d,.9,.05),joint=mat(0x4c080d,.5,.07)
 const seam=(p,f,n=40,r=.0012,m=joint)=>tube(p,m,Array.from({length:n+1},(_,i)=>f(i/n)),r,n,5)
 const nose=part('chassis','nose','鼻锥','Nose cone',[-.34,.02,0])
 const tub=part('chassis','monocoque','碳纤维生存舱','Survival cell',[0,0,0])
 // Longitudinal sections fitted in the unrotated chassis frame. The curved
 // forebody is narrow where it picks up the first element, then flattens
 // progressively toward the survival cell and the top wishbone mounts.
 const sections=[
  [-3.093,.008,.158,.166],[-3.083,.030,.152,.171],[-3.061,.046,.15,.18],
  [-3.025,.065,.149,.194],[-2.978,.083,.151,.22],[-2.913,.097,.158,.254],
  [-2.82,.106,.181,.303],[-2.676,.113,.241,.377],[-2.505,.122,.298,.443],
  [-2.31,.134,.343,.502],[-2.14,.148,.323,.546],[-1.965,.164,.318,.579],
  [-1.78,.185,.312,.608],[-1.59,.206,.303,.639],[-1.42,.222,.274,.653],
  [-1.234,.235,.226,.669],[-1.079,.248,.154,.681],[-.966,.269,.122,.688],
  [-.86,.292,.088,.679],[-.68,.305,.088,.665],[-.43,.315,.088,.644],
  [-.12,.32,.088,.653],[.11,.309,.088,.686],[.316,.296,.095,.579]]
 const smooth=T.MathUtils.smoothstep
 function exponent(x){return .82-.31*smooth(x,-3.09,-1.89)-.042*smooth(x,-1.89,-1)}
 function point(x,a,offset=0){
   const [w,l,h]=row(sections,x),f=exponent(x)
   const c=Math.cos(a),r=Math.sin(a),span=pow(r,f)
   const hollow=.008*(1-span**2)**2*smooth(x,-1.83,-1.3)*(1-smooth(x,-1.22,-.945))*Math.max(c,0)
   return [x,(l+h)/2+((h-l)/2+offset)*pow(c,f)-hollow,(w+offset)*span]
 }
 const join=-1.59,open=-.926,back=.065
 const atZ=(x,z,off=0)=>point(x,Math.asin(pow(T.MathUtils.clamp(z/row(sections,x)[0],-.999,.999),1/exponent(x))),off)
 // Continuous rolled lip enclosing the real opening on the top of the nose.
 const X=[-3.093,-3.011,-2.949,-2.887,-2.68,-2.29,-1.94,join],N=[12,10,9,19,27,27,24]
 const stations=X.flatMap((x,i)=>i===0?[x]:Array.from({length:N[i-1]},(_,j)=>mix(X[i-1],x,(j+1)/N[i-1])))
 const slotHalf=x=>.0065+.0107*smooth(x,-3.011,-2.951)
 function noseAngle(x,t){
  const start=Math.asin(pow(slotHalf(x)/row(sections,x)[0],1/exponent(x)))*(1-smooth(x,-2.949,-2.879))+.10*smooth(x,-2.949,-2.879)
  const r=Math.abs(t)
  return Math.sign(t)*(r<.1?start*Math.pow(r*10,1.5):mix(start,pi,Math.pow((r-.1)/.9,1.13)))
 }
 const ns=surf(nose,M.red,stations.length-1,80,(u,v)=>{const x=stations[Math.round(u*(stations.length-1))];return point(x,noseAngle(x,2*v-1))})
 const ids=ns.geometry.index.array,remain=[]
 for(let i=0;i<stations.length-1;i++)for(let j=0;j<80;j++){
   if(i>=12&&i<22&&j>=36&&j<44)continue
   const k=(i*80+j)*6
   for(let l=0;l<6;l++)remain.push(ids[k+l])
 }
 ns.geometry.setIndex(remain)
 const port=(u,v,d=0)=>{
   const x=mix(-3.011,-2.949,u),p=atZ(x,slotHalf(x)*v)
   return [p[0]+.009*d,p[1]-.015*d,p[2]*(1-d*.24)]
 }
 for(const s of [-1,1]){
  surf(nose,M.deep,20,3,(u,v)=>port(u,s,v))
  surf(nose,M.deep,12,3,(u,v)=>port((s+1)*.5,u*2-1,v))
  seam(nose,u=>port(u,s),20,.0011,M.deep)
 }
 surf(nose,M.void,12,9,(u,v)=>port(u,v*2-1,1))
 surf(tub,M.red,74,76,(u,v)=>point(mix(join,open,u),v*pi*2))
 surf(tub,M.red,28,76,(u,v)=>point(mix(back,.316,u),v*pi*2))
 function lim(x){return .08+.52*Math.pow(Math.max(0,Math.sin(pi*T.MathUtils.clamp((x-open)/(back-open),0,1))),.19)}
 K.rimEdge=(x,s)=>point(x,s*lim(x))
 surf(tub,M.red,118,68,(u,v)=>{const x=mix(open,back,u),a=lim(x);return point(x,mix(a,2*pi-a,v))})
 for(const [p,x] of [[nose,join],[tub,join],[tub,.316],[nose,-3.093]]){
   surf(p,x<-3?M.red:M.carbon,76,2,(u,v)=>{let a=point(x,u*2*pi);return [x,mix(a[1],.5*(point(x,0)[1]+point(x,pi)[1]),v),a[2]*(1-v)]})
   if(x>-3)seam(p,v=>point(x,v*pi*2,.0005),76,.0011,M.black)
 }
 for(const x of [-2.673,-1.949,-1.09,-.936])seam(x<join?nose:tub,v=>point(x,(v-.5)*3.91,.0003),56,.00052)
 const top=(p,f,x0,x1,k)=>decal(p,f,(u,v)=>atZ(mix(x0,x1,v),(u-.5)*k,.00085),768,512,42,32)
 // Unroll the crown in millimetres. One table follows the rising spine,
 // the others run across it. Uniform angle steps stretch the outer glyphs.
 function arc(fn,count){
   const pts=[fn(0)],ds=[0]
   for(let i=1;i<=count;i++){
     const p=fn(i/count),q=pts[i-1]
     ds.push(ds[i-1]+Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]))
     pts.push(p)
   }
   return d=>{
     let a=0,b=count
     while(b-a>1){
       const m=(a+b)>>1
       if(ds[m]<d)a=m;else b=m
     }
     const t=T.MathUtils.clamp((d-ds[a])/(ds[b]-ds[a]),0,1)
     return pts[a].map((k,i)=>mix(k,pts[b][i],t))
   }
 }
 function crownPrint(draw,x0,width,height,w,h){
   const along=arc(u=>point(x0+height*u,0),72)
   const belts=Array.from({length:33},(_,i)=>{
     const [x]=along(i*height/32)
     const cap=point(x,0,.00106)[1]
     const slope=(point(x+.001,0)[1]-point(x-.001,0)[1])/.002
     const around=arc(u=>point(x,u*1.34,.00106),116)
     // Lay out each baseline in the tangent plane of the nose. Otherwise
     // the outer letters would run down the rolled edges in front view.
     return d=>{
       const p=around(d),dx=.91*(cap-p[1])*slope/(1+slope*slope)
       return atZ(x+dx,p[2],.00106)
     }
   })
   return decal(nose,draw,(u,v)=>{
     const p=belts[Math.round(v*32)](Math.abs(u-.5)*width)
     return [p[0],p[1],u<.5?-p[2]:p[2]]
   },w,h,42,32)
 }
 crownPrint((c,w,h)=>scudetto(c,w,h,true),-2.929,.036,.0574,384,612)
 crownPrint(santanderStacked,-2.819,.201,.1232,1024,628)
 crownPrint(mahle,-2.661,.210,.0471,896,202)
 crownPrint(pirelli150,-2.586,.198,.034,1024,176)
 crownPrint(richardMille,-2.506,.213,.0168,1080,86)
 top(nose,palantir,-2.442,-2.373,.213)
 top(nose,aws,-2.353,-2.227,.127)
 top(nose,shell,-2.212,-2.013,.226)
 top(nose,number,-1.898,-1.653,.315)
 top(tub,velas,-1.585,-1.43,.304)
 for(const s of [-1,1]){
   const sideLabel=(p,f,x0,x1,a0,a1)=>decal(p,f,(u,v)=>point(mix(x0,x1,s>0?u:1-u),s*mix(a1,a0,v),.0012),768,256,44,17)
   // The printed baseline on the nose rises more gently than the
   // top body line. Solve for each print point in its inclined plane.
   const sidePrint=(x,y,d)=>{
     const [w,l,h]=row(sections,x),f=exponent(x)
     const t=T.MathUtils.clamp((2*y-h-l)/(h-l),-.999,.999)
     return [x,y,s*(w*(1-Math.abs(t)**(2/f))**(f*.5)+d)]
   }
   decal(nose,santander,(u,v)=>{
     const a=(u-.5)*s*.381,b=(v-.5)*.0697
     const x=-2.411+.982*a-.17*b,y=.397+.173*a+.962*b
     return sidePrint(x,y,.00132)
   },1280,234,44,17)
   sideLabel(nose,(c,w,h)=>{
     c.scale(w/171,h/96);c.strokeStyle='#edeae5';c.lineWidth=5
     for(const x of [52,119]){c.beginPath();c.arc(x,48,41,0,pi*2);c.stroke()}
     c.font='900 63px Arial';c.fillStyle='#fbfbfc';c.fillText('FIA',33,72,114)
   },-2.045,-1.915,1.184,1.57)
   sideLabel(nose,(c,w,h)=>{c.fillStyle='#d5ef24';c.beginPath();c.ellipse(w/2,h/2,w*.465,h*.459,0,0,7);c.fill();c.fillStyle='#081010';c.fillRect(w*.34,h*.29,w*.32,h*.42)},-2.031,-1.982,.57,.94)
   const tubMark=(fn,x0,x1,y0,y1,dy=.014)=>decal(tub,fn,(u,v)=>{
    const x=mix(x0,x1,s>0?u:1-u)
    const yy=mix(y0,y1,v)+dy*((x-x0)/(x1-x0)-.5)
    return sidePrint(x,yy,.00115)
   },fn===scudetto?672:768,fn===scudetto?910:384,44,27)
   tubMark(richardMille,-1.568,-1.102,.557,.594,.012)
   tubMark(scudetto,-1.079,-.946,.416,.596,0)
   tubMark(omr,-1.39,-1.234,.444,.517)
   // Leave the bottom of the tub in exposed laminate.
   surf(tub,M.carbon,90,18,(u,v)=>{
    const x=mix(-1.59,-.62,u),[w,l,h]=row(sections,x)
    const a=Math.acos(pow(T.MathUtils.clamp((.407-(h+l)/2)*2/(h-l),-.95,.95),1/exponent(x)))
    return point(x,mix(a,pi,v)*s,.0009)
   })
   seam(tub,u=>point(mix(-1.59,-.95,u),s*.679,.0003),42,.00074)
   for(const x of [-1.535,-1.215,-1.17,-1.041,-.97]){let b=point(x,s*.64,.001)
     cyl(tub,M.dark,b,.00425,.002,'y',16);cyl(tub,M.black,[b[0],b[1]+.001,b[2]],.0021,.001,'y',6)}
   surf(tub,M.carbon,76,6,(u,v)=>{let p=K.rimEdge(mix(open,back,u),s);return [p[0],p[1]-.143*v,p[2]*(1-.07*v)]})
   surf(nose,M.carbon,56,10,(u,v)=>point(mix(-2.644,-1.59,u),s*mix(1.9+.56*(1-u),pi,v),.0007))
   // Faired wishbone attach covers
   surf(nose,M.carbon,29,24,(u,v)=>{
    const x=mix(-2.065,-1.865,u),[w]=row(sections,x),t=v*pi*2
    const h=Math.pow(Math.max(0,Math.sin(pi*u)),.57)
    return [x,.423+h*.019*Math.cos(t),s*(w-.007+.032*h*Math.sin(t))]
   })
   // The left and right housings travel with
   // the nose in the first stage, then pull out across the car.
   const unit=part('chassis','noseCam'+(s>0?'R':'L'),(s>0?'右':'左')+'鼻锥摄像机外壳','Nose camera housing',[-.47,.258,s*.49])
   const wing=(u,v,off=0)=>{
     const x=-2.246+.208*u,t=v*pi*2
     const r=.0011+.024*Math.pow(Math.sin(pi*(.054+.946*u)),.63)*(1-.569*u)
     const z=.236+.014*u
     return [x,.458-.008*u+(r+off)*pow(Math.cos(t),.78),s*(z+(.041+.014*Math.sin(pi*u)+off)*pow(Math.sin(t),.647))]
   }
   surf(unit,M.carbon,54,30,wing)
   for(const f of [0,1])surf(unit,M.black,34,3,(u,v)=>{const q=wing(f,u);return [q[0],mix(q[1],.458-.008*f,v),mix(q[2],s*(.236+.014*f),v)]})
   surf(unit,M.carbon,29,24,(u,v)=>{
     const t=v*pi*2,h=.0145*(1-.67*u)*Math.sin(u*pi)**.5
     const z=.126+.113*(.5+.5*pow(Math.sin(t),.69))
     return [-2.225+.166*u,.457-.004*u+h*pow(Math.cos(t),.58),s*z]
   })
   seam(unit,r=>wing(.187,r,.0004),34,.00084,M.dark)
   const lens=mat(0x1d2942,.117,.697)
   box(unit,M.black,[-2.241,.458,.236*s],[.013,.024,.072],.006)
   cyl(unit,M.dark,[-2.2476,.458,.246*s],.0093,.0016,'x',26)
   cyl(unit,lens,[-2.2486,.458,.246*s],.0073,.0007,'x',26)
   for(const k of [.1,.6]){
      const q=wing(k,.25,.00086);cyl(unit,M.dark,q,.0032,.002,'z',14)
      cyl(unit,M.void,[q[0],q[1],q[2]+s*.0012],.0016,.0013,'z',6)
   }
 }
 const probe=part('chassis','sensor','空速管与天线','Pitot probe & aerials',[0,.35,-.08])
 for(const [x,y,l] of [[-1.366,.674,.229],[-1.233,.681,.105],[-1.102,.686,.05]]){
   cyl(probe,M.dark,[x,y,0],.0105,.01,'y');tube(probe,M.black,[[x,y,0],[x-.003,y+l,0]],.00165)
 }
 const pipe=(x,y,len,r)=>{
   cyl(probe,M.silver,[x-len*.5,y,0],r,len,'x',16)
   cyl(probe,M.void,[x-len-.0002,y,0],r*.7,.0006,'x',16)
 }
 pipe(-1.369,.903,.046,.0027)
 tube(probe,M.dark,[[-1.951,.585,-.022],[-1.946,.688,-.022],[-1.943,.704,0],[-1.946,.688,.022],[-1.951,.585,.022]],.0024,22,8)
 tube(probe,M.dark,[[-1.943,.704,0],[-1.938,.81,0],[-1.944,.814,0]],.00225,10)
 for(const s of [0,1])pipe(-1.939,.814-.059*s,.097,.0032)
 for(const s of [-1,1])cyl(probe,M.dark,[-1.951,.586,.021*s],.007,.01,'y')
 // The outside of the radiator inlet is swept backwards. The upper wall
 // drops into a channel and returns to a separate, rounded outer shoulder.
 // x / inner,outer widths / lower edge / ridge / depth / lower cut-in.
 const sideShapes=[
  [-.91,.226,.704,.48,.647,.016,.044],[-.785,.222,.721,.447,.653,.023,.061],
  [-.68,.218,.736,.411,.654,.033,.079],[-.595,.216,.751,.375,.65,.044,.086],
  [-.531,.21,.762,.324,.645,.055,.083],[-.467,.206,.768,.253,.642,.064,.07],
  [-.411,.204,.772,.213,.639,.071,.054],[-.34,.20,.775,.191,.637,.078,.042],
  [-.179,.192,.777,.183,.633,.091,.033],[.02,.18,.774,.18,.621,.108,.034],
  [.24,.164,.762,.182,.6,.121,.04],[.42,.155,.743,.197,.576,.118,.048],
  [.611,.149,.716,.218,.549,.112,.063],[.83,.143,.655,.256,.506,.086,.067],
  [1.05,.139,.55,.307,.473,.049,.063],[1.24,.128,.443,.352,.483,.026,.045],
  [1.336,.126,.375,.375,.501,.018,.031],[1.382,.121,.339,.397,.504,.012,.025]]
 const start=-.91,finish=1.382,cache=new Map()
 function podSec(x){
   if(cache.has(x))return cache.get(x)
   const [a,w,b,h,d,k]=row(sideShapes,x),span=w-a,l=h-b
   const u=smooth(x,-.835,-.403),r=smooth(x,.405,1.372)
   const sec=[
    [0,a,h-d*.54-.015],[1,a+.18*span,h-d*.82-.008],
    [2,a+.434*span,h-d],[3,a+.633*span,h-d*.52],
    [4,a+.81*span,h],[5,w-.059*span-.017*(1-u),h-.043*l-.006],
    [6,w-.005-.008*(1-u),h-(.151+.057*(1-u))*l],[6.8,w,h-(.263+.143*(1-u))*l],
    [7.76,w-.009-.031*r-k*.228,h-.624*l],
    [8.23,w-.014-.037*r-k*.43,h-.753*l],[8.71,w-k*.92-.016,h-.826*l],
    [9.28,w-k-.04,b+l*.064],[10,w-.188*span-k,b+l*.016],
    [11,w-.328*span-k,b],[12,a+.282*span,b+.015*l],
    [13,a+.051*span,b+.09*l],[14,a-.017,b+.32*l],
    [15,a-.022,h-.279*l],[15.67,a-.012,h-d*.54-.032],[16,a,h-d*.54-.015]]
   if(cache.size<3900)cache.set(x,sec)
   return sec
 }
 // Inlet perimeter in the same section coordinates as the external skin.
 // Two rings, x/y/z in millimetres. The first rolls into the shoulder,
 // the second bounds the dark opening. Viewed from the side the upper lip
 // falls, while the lower lip stays level for most of the span.
 const intakeRings=[
  [0,-905,626,225,-892,609,251],[1,-904,626,312,-892,609,334],
  [2,-893,626,431,-882,607,433],[3,-856,629,531,-846,602,513],
  [4,-798,634,612,-788,595,582],[5,-725,618,669,-715,582,628],
  [5.7,-683,595,691,-673,569,648],[6.3,-659,576,699,-650,555,656],
  [6.8,-652,558,702,-642,543,659],[7.2,-655,539,695,-645,530,657],
  [7.76,-675,516,672,-665,516,638],[8.23,-700,501,647,-690,509,612],
  [8.71,-727,492,625,-717,503,582],[9.28,-764,482,593,-753,498,551],
  [10,-806,472,547,-796,492,507],[11,-857,464,466,-847,488,434],
  [12,-879,461,341,-868,486,354],[13,-884,469,256,-873,492,283],
  [14,-894,511,213,-884,518,248],[15,-903,594,205,-890,587,234],
  [16,-905,626,225,-892,609,251]]
 const lips=new Map()
 function intake(t){
   if(lips.has(t))return lips.get(t)
   const p=row(intakeRings,t).map(c=>c*.001)
   // The lip is set back slightly from the forward corner of the tub.
   p[0]+=.011;p[3]+=.011
   const [z,y]=row(podSec(start),t)
   p.push(p[0]-start,p[1]-y,p[2]-z)
   if(lips.size<1750)lips.set(t,p)
   return p
 }
 function podPt(x,t,s,d=0){
   let [z,y]=row(podSec(x),t)
   if(x<-.425){
     const k=1-smooth(x,start,-.425)
     const u=1-T.MathUtils.clamp((x-start)/.485,0,1)
     const f=u**1.55*(1+.2*(1-u)),p=intake(t)
     x+=f*p[6];y+=k*p[7];z+=k*p[8]
     // The pedestal of the removable mirror has a flared elliptical foot.
     // Raise its seating area out of the channel without bridging the duct.
     if(t<4.1&&x>-.85&&x<-.60){
       const r=Math.hypot((x+.727)/.07436,(z-.513)/.02002)
       y=mix(y,.6397,1-smooth(r,.97,1.58))
     }
   }
   const curl=.021*smooth(x,1.18,1.382)*Math.sin(pi*t/16)**2
   return [x+curl,y+d*Math.cos((t-3.05)*pi/7.8),s*(z+d*Math.sin((t-3.05)*pi/7.8))]
 }
 for(const s of [-1,1]){
  const code=s===1?'R':'L',name=s===1?'右':'左'
  const pod=part('sidepods','pod'+code,name+'侧箱外壳','Sidepod bodywork',[0,.04,s*.22])
  const vent=part('sidepods','gills'+code,name+'散热百叶','Cooling louvres',[0,.38,s*.11])
  const slots=[]
  const flapCount=17
  for(let j=0;j<flapCount;j++){
    const x=-.431+j*.052
    slots.push([x,x+.026,.038+j*.0014,1.18+j*.025,3.25-j*.025])
  }
  const stations=[]
  function add(a,b,n){for(let k=0;k<n;k++)stations.push(mix(a,b,k/n))}
  add(start,slots[0][0],46)
  const starts=[]
  slots.forEach(([a,b],i)=>{
    starts.push(stations.length)
    add(a,b,4)
    if(i<slots.length-1)add(b,slots[i+1][0],3)
    else add(b,finish,86)
  })
  stations.push(finish)
  const n=stations.length-1,nt=122
  function sectionT(j,r){
    const lo=1.18+.4*r,hi=3.25-.4*r
    return j<13?lo*j/13:j<39?mix(lo,hi,(j-13)/26):j<=49?mix(hi,4,(j-39)/10):mix(4,16,(j-49)/73)
  }
  function sectionPoint(i,j,d=0){
    const x=stations[i],r=smooth(x,-.431,.405)
    const t=sectionT(j,r)
    const sweep=(.038+.0224*r)*smooth(x,-.697,-.431)*(1-smooth(x,.43,.719))
    const move=j<13?0:j<=39?(j-13)/26:1-smooth(j,39,49)
    return podPt(x+sweep*move,t,s,d)
  }
  const skin=surf(pod,M.red,n,nt,(u,v)=>sectionPoint(Math.round(u*n),Math.round(v*nt)))
  const masks=new Set(starts.flatMap(i=>[i,i+1,i+2,i+3]))
  const idx=skin.geometry.index.array,keep=[]
  for(let i=0;i<n;i++)for(let j=0;j<nt;j++){
    if(masks.has(i)&&j>=13&&j<39)continue
    const k=(i*nt+j)*6
    for(let l=0;l<6;l++)keep.push(idx[k+l])
  }
  skin.geometry.setIndex(keep)
  for(const i of starts){
    for(const e of [0,4]){
      surf(pod,M.deep,26,2,(u,v)=>sectionPoint(i+e,13+Math.round(26*u),-.009*v))
      surf(pod,M.deep,4,2,(u,v)=>sectionPoint(i+Math.round(4*u),e?39:13,-.009*v))
    }
    const lid=(u,v)=>{
      const j=13+Math.round(v*26)
      const a=sectionPoint(i,j),b=sectionPoint(i+4,j)
      const h=Math.pow(Math.max(0,Math.sin(pi*v)),.56)
      return [mix(a[0],b[0],u*.727),mix(a[1],b[1],u*.727)+.0068*u*u*h,mix(a[2],b[2],u*.727)]
    }
    surf(vent,M.red,6,26,lid)
    seam(vent,v=>lid(1,v),26,.00087,M.deep)
    surf(vent,obs,4,26,(u,v)=>{
      const a=lid(1,v),b=sectionPoint(i+4,13+Math.round(v*26),-.017)
      return [mix(a[0],b[0],u*.64),mix(a[1],b[1],u),mix(a[2],b[2],u)]
    })
  }
  // The lip is rolled through 180 degrees all the way around the mouth.
  // Sample the same stations as the outer panel so their edges coincide.
  function duct(u,t){
    const a=sectionT(u*nt,0),p=intake(a)
    const d=.5-.5*Math.cos(pi*t)
    const roll=.0094+.0046*smooth(a,2,4)*(1-smooth(a,7,9))
    return [mix(p[0],p[3],d)-roll*Math.sin(pi*t),mix(p[1],p[4],d),s*mix(p[2],p[5],d)]
  }
  surf(pod,M.red,nt,16,duct)
  const throat=(u,v,d=0)=>{
    const q=duct(u,1),a=sectionT(u*nt,0)
    const lower=smooth(a,8,11)*(1-smooth(a,13,15))
    // Keep the inboard return clear of the survival cell.
    const z=mix(q[2]*s,.516,v*v*.218)
    const limit=.227+.086*smooth(v,0,.068)+.02*smooth(v,.068,.72)
    const edge=.5*(z+limit+Math.hypot(z-limit,.004*v))
    return [mix(q[0],-.561,v),mix(q[1],.476+lower*.014,v*v*.337),s*(edge+d)]
  }
  surf(pod,obs,nt,18,throat)
  // The exposed inner return is still red up to the carbon transition.
  surf(pod,M.deep,24,5,(u,v)=>{
    const a=((102+24*u)%nt)/nt
    return throat(a,v*5/18,.00084)
  })
  // Recessed heat-exchanger mesh. Avoid closing the duct just behind the
  // leading edge, which made the intake appear flat in lateral views.
  surf(pod,obs,nt,4,(u,v)=>{const q=throat(u,1);return [q[0],mix(q[1],.523,v),mix(q[2],s*.461,v)]})
  for(let j=0;j<48;j++){
    const z=.329+.00585*j
    const k=smooth(z,.535,.627)
    tube(pod,M.black,[[-.562,.504+k*.019,z*s],[-.562,.558-k*.026,z*s]],.00081,1,5)
  }
  for(const [a,b] of [[20,97],[32,87]]){
    const p=throat(a/nt,11/18),q=throat(b/nt,11/18)
    tube(pod,obs,[p,q],.0011)
  }
  surf(pod,M.deep,96,8,(u,v)=>{const p=podPt(finish,16*u,s);return [mix(p[0],finish-.006,v),mix(p[1],.461,v),mix(p[2],s*.2,v)]})
  seam(pod,t=>duct(t,.966),nt,.00077,M.deep)
  for(const x of [-.526,1.358])seam(pod,u=>podPt(x,4+u*6.55,s,.00024),64,.00056)
  // Orthographic wrap on the outside face. Invert the swept section as
  // well as its local height to avoid a kink across the radiator inlet.
  function onWall(x,y,d=.00155){
    let q,axis=x,t
    for(let k=0;k<(x<-.425?9:1);k++){
     let lo=4,hi=11
     for(let i=0;i<14;i++){t=(lo+hi)*.5;if(podPt(axis,t,s)[1]>y)lo=t;else hi=t}
     q=podPt(axis,t,s,d);axis-=q[0]-x
    }
    return q
  }
  const mark=(fn,a,b,y0,y1,slope=0)=>decal(pod,fn,(u,v)=>{
   const k=s>0?u:1-u,x=mix(a,b,k),y=mix(y0,y1,v)+slope*(k-.5)
   return onWall(x,y)
  },1024,640,70,54)
  // Flush quarter-turn receptacles follow the local panel normal.
  const fixing=(x,y)=>{
    const v=q=>new T.Vector3(...q)
    const a=v(onWall(x+.001,y,0)).sub(v(onWall(x-.001,y,0)))
    const b=v(onWall(x,y+.001,0)).sub(v(onWall(x,y-.001,0)))
    const n=a.cross(b).normalize().multiplyScalar(s),p=v(onWall(x,y,0))
    const f=(m,r,len,d,count)=>{
      const screw=cyl(pod,m,p.clone().addScaledVector(n,d).toArray(),r,len,'y',count)
      screw.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n)
    }
    f(M.deep,.0069,.0016,0,22)
    f(M.dark,.0045,.00135,.00035,22)
    f(M.black,.0022,.00052,.00102,6)
  }
  for(const [x,y] of [[-.498,.57],[-.298,.572],[.006,.565],[.249,.539],[.492,.509],[.727,.455],[.946,.418],[1.148,.392]])fixing(x,y)
  mark(shell,-.484,-.114,.207,.567)
  mark(freight,-.049,.315,.345,.449,-.007)
  mark(eyewear,.434,1.022,.23,.505,-.038)
  // Floor-to-sidepod return panel with an undercut and a narrow dark skirt.
  const sill=[[-.889,.256,.221,.462,.266],[-.757,.285,.23,.471,.394],[-.587,.397,.208,.408,.496],[-.48,.471,.16,.328,.558],[-.342,.538,.138,.254,.646],[-.17,.555,.12,.266,.676],[.06,.574,.11,.238,.673],[.34,.57,.106,.233,.641],[.63,.486,.1,.267,.565],[.9,.401,.11,.339,.462],[1.12,.291,.117,.406,.389],[1.35,.195,.122,.474,.291],[1.56,.128,.135,.318,.173],[1.673,.105,.152,.31,.13]]
  const returnPt=(x,v,off=0)=>{
    const [z,y,upper,shoulder]=row(sill,x)
    return [x,mix(y,upper,v),s*(mix(z,shoulder,v*v)+.013*Math.pow(1-v,9)+off)]
  }
  surf(pod,M.carbon,123,22,(u,v)=>returnPt(mix(-.889,1.673,u),v))
  surf(pod,M.black,123,6,(u,v)=>{const p=returnPt(mix(-.889,1.673,u),0);p[2]*=1-.19*v;return p})
  seam(pod,u=>returnPt(mix(-.504,1.55,u),.085,.0006),76,.002,M.black)
  for(const [print,x1,x2,y1,y2] of [[jet,-.114,.105,.123,.161],[bearings,.142,.276,.123,.157],[plugs,.309,.418,.123,.164],[label('brembo','#fff','900 144px Arial'),.45,.64,.119,.166]]){
    decal(pod,print,(u,v)=>{
      const x=mix(x1,x2,s>0?u:1-u),[,lo,hi]=row(sill,x)
      return returnPt(x,(mix(y1,y2,v)-lo)/(hi-lo),.00145)
    },574,194,32,10)
  }

 }
 buildCowling(K)
}
function buildCowling(K){
 const {M,mat,box,cyl,tube,surf,decal,label,part,row}=K
 const {number,santander,aws}=ink(K)
 const hood=part('chassis','bonnet','发动机罩','Engine cowling',[.14,.72,0])
 // X / fin / radius at upper shoulder / lower shoulder / belly /
 // narrow upper cross-section / blend with the roll hoop.
 const data=[
  [.008,.768,.18,.25,.385,.08,.9],[.047,.863,.216,.293,.376,.091,.94],
  [.102,.992,.244,.32,.352,.047,.545],[.165,1.021,.254,.347,.321,.059,.599],
  [.259,1.008,.248,.368,.32,.051,.514],[.276,1.007,.244,.37,.315,.052,.506],
  [.292,1.026,.241,.371,.309,.047,.467],[.313,1.028,.233,.375,.304,.041,.382],
  [.459,1.028,.212,.378,.289,.023,.19],[.578,1.027,.193,.371,.279,.016,.096],
  [.605,1.024,.189,.367,.266,.015,.08],[.659,1.009,.18,.357,.237,.013,.053],
  [.881,.951,.147,.335,.176,.010,.014],[1.184,.882,.104,.327,.158,.009,.006],
  [1.496,.816,.081,.265,.162,.008,.004],[1.584,.797,.068,.221,.174,.009,.012],
  [1.612,.777,.061,.208,.177,.011,.033],[1.725,.621,.078,.177,.186,.022,.22],
  [1.786,.584,.085,.161,.19,.035,.27],[1.931,.557,.084,.141,.224,.046,.28],[2.037,.539,.084,.112,.255,.046,.3]]
 const {smoothstep:smooth,clamp}=K.T.MathUtils
 const coverAt=new Map()
 function section(x){
  if(coverAt.has(x))return coverAt.get(x)
  const [h,shoulder,w,b,f,bulge]=row(data,x)
  const a=Math.min(.672-.048*smooth(x,.64,1.32),h-.062)
  const g=Math.min(.5-.074*smooth(x,.908,1.48),a-.048)
  const ns=1-smooth(x,1.29,1.77)
  const cs=[[b,0],[b+.011,w*.42],[mix(b,g,.48),w*.671],[g-.029,w*.939],[g,w],
     [mix(g,a,.42),mix(w,shoulder,.255+.225*smooth(x,.99,1.3))],[a,shoulder*(1-.563*smooth(x,.943,1.299))],
     [mix(a,h,.236),mix(shoulder,f,.67+.227*ns)],
     [mix(a,h,.519),f+.063*bulge],[h-.024,f+.008*bulge],[h-.007,f*.93],[h-.001,f*.54],[h,0]]
  const result={h,b,cs}
  if(coverAt.size<2450)coverAt.set(x,result)
  return result
 }
 function side(x,y,s,off=0){
   const {h,b,cs}=section(x)
   y=clamp(y,b,h)
   let z=row(cs,y)[0]
   // The upper return of the sidepod rolls into a much narrower flank.
   // The louvres and the printed panel must meet on the same surface.
   // Cameras 5, 6, 7 and 8 constrain the depth at both edges of the print.
   if(x>.545&&x<1.743&&y>.35&&y<.78){
     const strip=y+.033*(x-1.275)
     const eased=K.T.MathUtils.smootherstep
     const fade=eased(x,.545,.97)*(1-eased(x,1.58,1.743))
       *eased(strip,.366,.54)*(1-eased(strip,.635,.754))
     const roll=.174-.16*(x-1)-.642*(y-.55)-.87*(strip-.584)**2
     z=mix(z,Math.max(.0093,roll),fade)
   }
   return [x,y,s*(z+off)]
 }
 const hoodPoint=(x,t,s,d=0)=>{const {h,b}=section(x);return side(x,mix(h,b,t),s,d)}
 const first=.087,step=.095,last=first+9*step
 const limits=x=>{
   const t=clamp((x-first)/step,0,9)
   const upper=.631+.021*Math.sin(pi*t/10.4)-.012*smooth(t,6,9)
   const lower=.567-.091*smooth(t,0,5)+.019*smooth(t,7,9)
   return [upper,lower]
 }
 const dark=mat(0x0d0507,.69,.015)
 const portInterior=mat(0x08090d,.69,.058)
 const etch=(p,f,n=52,d=.00076,m=M.deep)=>tube(p,m,Array.from({length:n+1},(_,i)=>f(i/n)),d,n,6)
 for(const s of [-1,1]){
  const gills=part('chassis',s>0?'cowlGillR':'cowlGillL',(s>0?'右':'左')+'发动机罩散热鳃','Engine cover louvres',[.145,.39,s*.436])
  // The paired openings beneath the roll hoop reveal daylight in profile.
  // Split the cowl at the real aperture and carry a carbon lining through
  // the centre. The intake duct above and cooling gills below stay separate.
  const low=.038,high=.187,mid=(low+high)/2
  const slit=(x,f)=>.803+f*.0452*Math.max(0,1-Math.abs((x-mid)/(mid-low))**2.64)**.43
  const arch=(x,y)=>side(x,y,s)
  for(const [x0,x1,n] of [[low,first,22],[first,high,32]]){
    const along=u=>x0===low?mix(x0,x1,u*u):mix(x1,x0,(1-u)**2)
    for(const f of [-1,1]){
      surf(hood,M.red,n,f>0?34:x0<first?60:31,(u,v)=>{
        const x=along(u),{h,b}=section(x)
        const end=f>0?h:x0<first?b:limits(x)[0]
        return arch(x,mix(slit(x,f),end,.5-.5*Math.cos(pi*v)))
      })
      surf(hood,portInterior,n,8,(u,v)=>{
        const x=along(u),p=arch(x,slit(x,f))
        return [x,p[1]-f*.0023*Math.sin(.5*pi*v),p[2]*(1-v)]
      })
      etch(hood,t=>{const x=along(t);return arch(x,slit(x,f))},n,.0012,M.deep)
    }
  }
  for(const [x0,x1,n] of [[.008,low,12],[high,last,99],[last,2.037,134]]){
    surf(hood,M.red,n,x0===high?48:96,(u,v)=>{
      const x=mix(x0,x1,u),{h,b}=section(x)
      return x0===high?side(x,mix(h,limits(x)[0],v**1.39),s):side(x,mix(h,b,.5-.5*Math.cos(pi*v)),s)
    })
  }
  surf(hood,M.red,92,32,(u,v)=>{const x=mix(first,last,u);return side(x,mix(limits(x)[1],section(x).b,v),s)})
  for(let i=0;i<9;i++){
   const x0=first+step*i,x1=x0+step
   const edge=(x,v,off=0)=>{
     const [h,b]=limits(x);return side(x,mix(h,b,v),s,off)
   }
   const panel=(u,v,d=0)=>{
     const x=mix(x0,x1,u),r=Math.sin(pi*v)
     // Rolled, rear-facing outlet. The short return under the top edge
     // and the recessed front wall read as a slot at a grazing angle.
     const cut=(.0174+.0041*Math.sin(pi*(i+1)/10))*(1-v**4.8)
     const lift=-cut*(1-u)**2.32+.0024*Math.sin(pi*u)**2
     const q=edge(x,v,lift+d)
     q[0]+=.0052*(.67+.33*Math.max(0,r)**.43)*(1-u)**2
     q[1]-=(.0135+.0048*Math.sin(pi*i/8))*(1-u)**1.51*(1-v)**3.1+.0011*Math.sin(pi*u)*Math.max(0,r)**.6
     return q
   }
   surf(gills,M.red,16,27,panel)
   surf(gills,M.deep,3,27,(u,v)=>panel(0,v,-.0022*u))
   etch(gills,v=>panel(0,v),26,.00098,M.deep)
   surf(gills,dark,8,27,(u,v)=>{
     const a=panel(0,v,-.002),b=edge(x0,v)
     return [mix(a[0],b[0],u)-.006*Math.sin(pi*u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
   })
   surf(gills,dark,26,5,(u,v)=>{const p=panel(u,0),q=edge(mix(x0,x1,u),0);return [mix(p[0],q[0],v),mix(p[1],q[1],v)+.003*Math.sin(pi*v),mix(p[2],q[2],v)]})
   etch(gills,u=>panel(u,0),19,.00071,M.deep)
   if(i%2===1){
     const q=side(x0,limits(x0)[0]+.024,s,.0018)
     cyl(hood,M.dark,q,.004,.004,'z',14);cyl(hood,M.black,[q[0],q[1],q[2]+s*.0022],.002,.0015,'z',7)
   }
  }
  const paint=(fn,x0,x1,y0,y1,w,h,lift=.00145,lean=0)=>decal(hood,fn,(u,v)=>{
    let t=s>0?u:1-u,x=mix(x0,x1,t)
    return side(x,mix(y0,y1,v)+lean*(t-.5),s,lift)
  },w,h,86,45)
  finPrint(K,hood,side,section,s)
  paint(number,1.223,1.562,.641,.822,896,512,.0021,-.013)
  // Keep the wordmark square to the sloping flank. At the centre, U follows
  // the longitudinal baseline and V = normal × U. Project that metric grid
  // onto the rolled shoulder so oblique views retain the stroke widths.
  const normal=new K.T.Vector3(.16,.642,1).normalize()
  const across=new K.T.Vector3(1,-.033,-.16+.033*.642).normalize()
  const up=normal.cross(across).normalize()
  const logo=decal(hood,santander,(u,v)=>{
    const a=(u-.5)*s*.673,b=(v-.5)*.12306
    return side(1.275+across.x*a+up.x*b,.584+across.y*a+up.y*b,s,.0015)
  },1680,308,86,45)
  logo.material.name='Santander · '+(s>0?'port':'starboard')
  for(const x of [.285,1.619]){
   etch(hood,a=>hoodPoint(x,.049+a*.816,s,.001),64,.00077)
   for(let t of [.163,.66])cyl(hood,M.dark,hoodPoint(x,t,s,.0015),.0034,.0026,'z',12)
  }
  etch(hood,t=>{
   const x=mix(.064,1.604,t)
   return side(x,.703-.023*smooth(x,.65,1.1)-.031*smooth(x,1.116,1.49),s,.0007)
  },112,.0007)
  surf(hood,M.carbon,108,24,(u,v)=>{
    const x=mix(.961,2.037,u)
    return side(x,mix(.28+.088*smooth(x,1.14,1.489),section(x).b,v),s,.0012)
  })
  for(const x of [.008,2.037])surf(hood,x<1?M.deep:M.void,84,7,(u,v)=>{
    const q=hoodPoint(x,u,s)
    return [x+(x<1?.009:-.028)*v,q[1],q[2]*(1-v)]
  })
 }
 const inlet=part('chassis','airbox','顶置进气口','Airbox',[.03,.43,-.39])
 // Triangular roll-hoop entry. A spline through the rounded corners keeps
 // a flat sill without the circular mouth that read too wide in elevation.
 const contour=[[0,1.014],[.012,1.009],[.028,.974],[.058,.906],[.07,.868],[.063,.855],[0,.853],[-.063,.855],[-.07,.868],[-.058,.906],[-.028,.974],[-.012,1.009]]
 const rail=new K.T.CatmullRomCurve3(contour.map(([z,y])=>new K.T.Vector3(0,y,z)),true)
 const ring=(t,u,scale=1)=>{
   const q=rail.getPoint(t)
   return [.012+.009*(q.y-.873)+.178*u,.919+(q.y-.919)*scale+.004*u,q.z*scale*(1+u*.067)]
 }
 surf(inlet,M.red,108,21,(v,u)=>ring(v,u,1.11))
 surf(inlet,M.carbon,108,12,(v,u)=>ring(v,u,.926-.22*u))
 surf(inlet,M.void,102,4,(v,u)=>ring(v,.149,.902*(1-u)))
 surf(inlet,M.black,108,10,(u,v)=>{
  const q=ring(u,0,1.104-.178*v)
  q[0]-=.005*Math.sin(pi*v)
  return q
 })
 tube(inlet,M.black,Array.from({length:89},(_,i)=>ring(i/88,0,1.039)),.004,90,8)
 const collar=(u,v)=>{
   const t=v*2*pi,wr=.112+.114*(1-u)**2
   return [.12+(.106+.042*(1-u))*pow(Math.cos(t),.67),mix(.634,.758,u),wr*pow(Math.sin(t),.74)]
 }
 surf(inlet,M.red,36,54,collar)
 for(const f of [0,1])surf(inlet,M.deep,54,2,(u,v)=>{
   const p=collar(f,u)
   return [mix(p[0],.12,v),p[1],p[2]*(1-v)]
 })
 for(const [x,r] of [[.023,.015],[.213,.025]]){
   const brace=(u,v)=>{
     const t=v*2*pi
     return [x+.008*Math.sin(u*pi)+r*pow(Math.cos(t),.71),.742+.108*u,(.069+.041*(1-u)**1.5)*pow(Math.sin(t),.84)]
   }
   surf(inlet,M.red,26,42,brace)
   surf(inlet,M.deep,42,2,(u,v)=>{const p=brace(1,u);return [mix(p[0],x,v),p[1],p[2]*(1-v)]})
 }
 const ear=(u,v,s,f)=>{
   const x=.011+.268*u+.021*(1-v)+.018*(1-Math.cos(v*pi))-.005*Math.sin(u*pi)+.012*(1-u)**5*Math.pow(1-v,5)
   const y=mix(.739-.014*u,1.019-.014*smooth(x,.155,.237)-.246*smooth(x,.244,.317),v)
   const z=.124+.022*(1-v)-.023*u+.0038*f+.008*Math.sin(pi*u)*Math.sin(pi*v)-.004*v**6
   return [x,y,s*z]
 }
 for(const s of [-1,1]){
  // Roll the rim of the two outer fences into the open passage.
  const port=(a,r=1)=>{
    const t=a*2*pi
    return [.306+.185*r*pow(Math.cos(t),.69),.226+.112*r*pow(Math.sin(t),.74)]
  }
  const fairing=(a,v,f)=>{
    const [x,y]=port(a)
    const u=Math.cos(2*pi*a),w=Math.sin(2*pi*a),n=Math.max(Math.abs(u),Math.abs(w))
    const bx=.306+(u>0?.694:.306)*u/n,by=.226+(w>0?.774:.226)*w/n
    return ear(mix(x,bx,v),mix(y,by,v),s,f)
  }
  for(const f of [-1,1]){
    surf(inlet,f>0?M.red:portInterior,128,28,(u,v)=>fairing(u,v,f))
    surf(inlet,M.deep,40,2,(u,v)=>ear(u,(f+1)/2,s,v*2-1))
    surf(inlet,M.deep,23,2,(u,v)=>ear((f+1)/2,u,s,v*2-1))
  }
  // Tie the outer fence into the neck, with rolled lower and upper lips
  // that land on the fence rather than ending in space beside it.
  const bridge=(u,v,f)=>{
    const end=ear(.411*v,1,s,-.32)
    return [mix(.033+.105*v,end[0],u),mix(1.014-.008*v,end[1]-.004,u)+.0038*f,mix(.009*s,end[2],u)]
  }
  const sill=(u,v,f)=>{
    const end=ear(.406*v,.424,s,-.44)
    return [mix(.022+.122*v,end[0],u),mix(.851-.003*v,end[1],u)-.0023*Math.sin(u*pi)+f*.003,mix(.046*s,end[2],u)]
  }
  const heel=(u,v,f)=>{
    const p=ear(u,0,s,f)
    return [mix(p[0],.03+.213*u,v),p[1]-.065*v,p[2]*(1-.331*v*v)]
  }
  for(const f of [-1,1]){
    surf(inlet,M.carbon,25,11,(u,v)=>bridge(u,v,f))
    surf(inlet,M.black,25,3,(u,v)=>bridge(u,(f+1)/2,2*v-1))
    surf(inlet,M.red,22,12,(u,v)=>sill(u,v,f))
    surf(inlet,M.deep,22,3,(u,v)=>sill(u,(f+1)/2,2*v-1))
    surf(inlet,f>0?M.red:M.deep,34,11,(u,v)=>heel(u,v,f))
    surf(inlet,M.deep,12,3,(u,v)=>heel((f+1)/2,u,2*v-1))
  }
  surf(inlet,M.deep,34,3,(u,v)=>heel(u,1,2*v-1))
  tube(inlet,M.deep,Array.from({length:41},(_,i)=>ear(0,i/40,s,0)),.0038,43,9)
  tube(inlet,M.carbon,Array.from({length:37},(_,i)=>bridge(i/36,0,.35)),.0041,39,9)
  tube(inlet,M.red,Array.from({length:31},(_,i)=>sill(i/30,0,.18)),.0032,32,9)
  const tint=decal(inlet,(c,w,h)=>{
    const fill=c.createLinearGradient(0,0,0,h)
    fill.addColorStop(0,'rgba(54,4,27,.51)');fill.addColorStop(.54,'rgba(44,1,26,.64)');fill.addColorStop(1,'rgba(55,1,30,.57)')
    c.fillStyle=fill;c.fillRect(0,0,w,h)
  },(u,v)=>ear(.52+u*(.478-.18*smooth(v,.27,.922)),.008+.99*v,s,1.21),56,192,38,44)
  tint.renderOrder=-1
  // Squared R printed on the roll-hoop fence in the French GP photos.
  decal(inlet,(c,w,h)=>{
    c.scale(w/224,h/274);c.fillStyle='#fff'
    c.fill(new Path2D('M44 4H180L221 45V181L180 222H112L125 193H167L192 168V58L167 33H57L32 58V168L57 193H66V59H124Q161 59 161 101Q161 120 144 129Q160 135 160 159V175H130V158Q130 141 115 141H95V222H44L3 181V45Z M95 86V115H116Q131 115 131 100Q131 86 116 86Z'),'evenodd')
    c.font='900 34px Arial';c.fillText('RADIOBOOK',4,261,216)
  },(u,v)=>ear(.004+.296*(s>0?u:1-u),.504+v*.337,s,1.44),544,650,32,24)
  decal(inlet,(c,w,h)=>{
    c.scale(w/128,h/116);c.fillStyle='#ffbe00'
    c.fill(new Path2D('M4 110L64 6L124 110Z'))
    c.strokeStyle='#361808';c.lineWidth=4;c.stroke(new Path2D('M16 104L64 20L112 104Z'))
    c.fillStyle='#361808';c.fill(new Path2D('M62 43H74L66 61H77L53 96L60 70H51Z'))
  },(u,v)=>ear(.012+.079*(s>0?u:1-u),.89+v*.071,s,1.51),192,176,13,9)
  const emergency=(c,w,h)=>{
    c.scale(w/256,h/256);c.strokeStyle='#fff';c.lineWidth=5
    c.beginPath();c.ellipse(128,128,118,118,0,0,pi*2);c.stroke()
    c.stroke(new Path2D('M80 36H170V64H110V112H160V140H110V194H170V222H80Z'))
  }
  const fenceLabel=(x,y)=>{
    const h=1.019-.014*smooth(x,.155,.237)-.246*smooth(x,.244,.317)
    let a=.56,q
    for(let n=0;n<6;n++){
      const lo=.739-.014*a
      q=y>=lo?ear(a,clamp((y-lo)/(h-lo),0,.995),s,1):heel(a,(lo-y)/.065,1)
      a=clamp(a+(x-q[0])/.268,0,.994)
    }
    return [q[0],q[1],s*(Math.max(q[2]*s,side(q[0],q[1],s)[2]*s)+.00235)]
  }
  decal(inlet,emergency,(u,v)=>fenceLabel(.176+.114*(s>0?u:1-u),.753+.103*v),540,498,42,42)
  decal(inlet,ink(K).shell,(u,v)=>fenceLabel(.211+.082*(s>0?u:1-u),.715+.029*v),388,184,42,18)
  surf(inlet,M.deep,128,5,(u,v)=>{
    const [a,b]=port(u,1-.046*Math.sin(v*pi*.5))
    return ear(a,b,s,1-2*v)
  })
  surf(inlet,portInterior,128,9,(u,v)=>{
    const [a,b]=port(u,.968-.058*v)
    return ear(a,b,s,.67-9.5*v)
  })
  surf(inlet,M.dark,64,5,(u,v)=>{
    const [a,b]=port(.506+.476*u,.888+.072*v)
    return ear(a,b,s,-.131+.486*v)
  })
  const sensorWing=(u,v)=>{
    const t=v*2*pi,round=1-.24*u**5,h=pow(Math.cos(t),.94)
    return [.206+.0815*h*round,.911-.004*h+.0225*pow(Math.sin(t),.95)*round*(1-.478*h),s*(.047+.167*u)]
  }
  surf(inlet,M.carbon,35,48,sensorWing)
  surf(inlet,M.black,48,3,(u,v)=>{const p=sensorWing(0,u);return [mix(p[0],.206,v),mix(p[1],.911,v),p[2]]})
  surf(inlet,M.black,50,8,(u,v)=>{
    const t=u*2*pi,h=pow(Math.cos(t),.94),r=.76*(1-v)
    return [.206+.0815*h*r,.911-.004*h*(1-v)+.0225*pow(Math.sin(t),.95)*r*(1-.478*h),s*(.214+.005*v*(2-v))]
  })
  cyl(inlet,M.black,[.193,.912,s*.218],.0096,.0017,'z',24)
  cyl(inlet,M.dark,[.193,.912,s*.2195],.004,.0008,'z',8)
 }
 const cam=part('chassis','tcamera','车载摄像机','Onboard camera',[0,.68,.28])
 const lens=mat(0x172332,.13,.56)
 surf(cam,M.black,17,42,(u,v)=>{
   const t=2*pi*v
   return [.109+.019*u+(.077+.004*u)*pow(Math.cos(t),.49),1.008+.104*u,(.022-.007*u)*pow(Math.sin(t),.61)]
 })
 const crossbar=(t,u)=>{
   const a=t*2*pi,edge=1-.095*Math.abs(2*u-1)**12,k=pow(Math.cos(a),.72)
   return [.124+.085*edge*k,1.106+.021*edge*pow(Math.sin(a),.79)*(1-.14*k),.133*(2*u-1)]
 }
 surf(cam,M.carbon,44,50,crossbar)
 for(const s of [-1,1]){
  surf(cam,M.dark,44,3,(u,v)=>{
    const q=crossbar(u,(s+1)/2)
    return [mix(q[0],.124,v),mix(q[1],1.106,v),q[2]]
  })
  cyl(cam,M.dark,[.039,1.107,s*.101],.011,.005,'x')
  cyl(cam,M.void,[.036,1.107,s*.101],.009,.005,'x')
  cyl(cam,lens,[.033,1.107,s*.101],.006,.003,'x')
  cyl(cam,M.dark,[.097,1.124,s*.013],.0032,.005,'y',10)
  const x=.126+s*.027
  cyl(cam,M.black,[x,1.13,0],.0062,.021,'y',14)
  cyl(cam,M.dark,[x,1.141,0],.0044,.003,'y',12)
 }
 const tail=part('chassis','crash','后防撞结构与尾灯','Rear impact structure',[.56,.02,.05])
 box(tail,M.carbon,[2.142,.268,0],[.59,.126,.16],.024)
 box(tail,M.black,[2.44,.362,0],[.026,.102,.111],.006)
 surf(tail,M.carbon,44,18,(u,v)=>{
   const t=2*pi*u
   return [mix(2.176,2.431,v),mix(.274,.356,v)+mix(.061,.053,v)*pow(Math.cos(t),.56),mix(.078,.055,v)*pow(Math.sin(t),.56)]
 })
 const led=mat(0x4a0b0e,.14,.26,{emissive:0x120304})
 for(let i=0;i<5;i++)for(let j=-2;j<=2;j++)cyl(tail,led,[2.457,.326+.018*i,.018*j],.007,.007,'x',10)
 for(const s of [-1,1]){
   box(tail,M.dark,[2.13,.309,s*.071],[.21,.06,.021],.006)
   for(let i=0;i<3;i++)cyl(tail,M.silver,[2.064+.066*i,.307,s*.083],.008,.007,'z',6)
 }
}
