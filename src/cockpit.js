import { ink } from './ink.js'
import { buildSteering } from './steering.js'

// Modalities visible from outside use the same longitudinal datum as body.js.
// Controls, seat mould and attachment details are reconstructed teaching geometry.
const pi=Math.PI,mix=(a,b,u)=>a+(b-a)*u
export function buildCockpit(K){
  const {T,M,mat,part,box,cyl,tube,surf,decal,label,row}=K
  const make=(id,zh,en,shift)=>part('cockpit',id,zh,en,shift)
  const skin=mat(0x18191e,.35,.24)
  const graphite=mat(0x33343c,.26,.59)
  const suede=mat(0x202127,.91,.02)
  const recess=mat(0x07080a,.78,0)
  const belt=mat(0xb01521,.71,.06)
  const titanium=mat(0x827e77,.31,.72)
  const trace=(g,m,fn,r,n=28,sides=7)=>tube(g,m,Array.from({length:n+1},(_,i)=>fn(i/n)),r,n,sides)
  const fix=(g,x,y,z,r=.004)=>{
    cyl(g,titanium,[x,y,z],r,.0018,'y',12)
    cyl(g,recess,[x,y+.001,z],r*.51,.001,'y',6)
  }
  const halo=make('halo','Halo 头部保护架','Halo',[-.08,.53,0])
  const mount=make('haloMount','Halo 安装座','Halo attachments',[.09,.22,0])
  // Curve spacing is independent of the winding of either side.
  const rails=[[-.081,.718,.252],[-.112,.748,.263],[-.213,.786,.276],[-.365,.821,.279],
    [-.514,.857,.269],[-.622,.871,.247],[-.68,.871,.21],[-.723,.87,.157],
    [-.765,.865,.101],[-.79,.854,.038],[-.795,.852,0]]
  const loop=new T.CatmullRomCurve3([...rails,...rails.slice(0,-1).reverse().map(([x,y,z])=>[x,y,-z])].map(p=>new T.Vector3(...p)))
  const haloPt=(u,v,r=1)=>{
    const p=loop.getPointAt(u),t=loop.getTangentAt(u)
    const n=new T.Vector3(0,1,0).cross(t).normalize(),b=t.clone().cross(n).normalize()
    const a=2*pi*v, f=1+.24*Math.exp(-Math.pow(Math.min(u,1-u)*14,2))
    return p.addScaledVector(n,r*.0267*Math.cos(a)*f).addScaledVector(b,r*.0241*Math.sin(a)*f).toArray()
  }
  surf(halo,M.carbon,166,30,haloPt)
  trace(halo,graphite,u=>haloPt(.059+.882*u,.08,1.027),.0013,112)
  for(const s of [-1,1]){
    const q=t=>s===1?t:1-t
    const flick=(u,v)=>{
      const t=q(.13+.268*u),p=haloPt(t,.317+.091*v,1.02)
      const d=.009*Math.sin(pi*u)
      return [p[0]+d*v*1.39,p[1]+d*v,p[2]+s*.003*v]
    }
    surf(halo,M.carbon,38,7,flick)
    trace(halo,skin,u=>flick(u,1),.0014)
    for(let i=0;i<19;i++){
      const t=q(.297+.0099*i)
      const a=haloPt(t,.122,1.026)
      cyl(halo,titanium,a,.00124,.0012,'y',8)
    }
    // The central lip sweeps down into the forward pillar.
    const lip=(u,v)=>{
     const a=haloPt(q(.14+.16*u),.208,1.018)
     const height=.0069*Math.sin(pi*u)**.48*v
     return [a[0]+height*1.08,a[1]+height,a[2]+s*.0025*v]
    }
    surf(halo,M.carbon,30,7,lip)
    trace(halo,graphite,u=>lip(u,1),.0013,28)
    const letter=(u,v)=>haloPt(q(.19+.164*(s>0?1-u:u)),mix(.903,1.093,v),1.043)
    decal(halo,(c,w,h)=>{
       c.save();c.translate(w*.116,0);label('Snapdragon','#fdfdfc','bold 128px Arial')(c,w*.885,h);c.restore()
       c.save();c.translate(.064*w,.5*h);c.fillStyle='#fff';c.beginPath();c.arc(0,0,h*.43,0,pi*2);c.fill()
       c.fillStyle='#d21522';c.beginPath();c.ellipse(2,0,h*.212,h*.442,.24,0,pi*2);c.fill();c.restore()
    },letter,896,115,42,14)
    box(mount,M.red,[-.092,.714,s*.24],[.166,.057,.069],.023)
    box(mount,M.carbon,[-.088,.673,s*.231],[.134,.033,.075],.013)
    for(const x of [-.146,-.042])fix(mount,x,.742,s*.254,.004)
    for(const x of [-.179,-.038]){
      cyl(mount,titanium,[x,.696,s*.288],.004,.004,'z',12)
      cyl(mount,recess,[x,.696,s*.290],.002,.002,'z',6)
    }
    const fair=(u,t,d=0)=>{
      const x=mix(-.418,.14,u)
      const [y,w]=row([[-.418,.645,.211],[-.365,.677,.234],[-.317,.733,.25],[-.255,.748,.258],[-.161,.743,.266],[-.079,.759,.272],[.037,.758,.239],[.14,.733,.206]],x)
      const z=Math.cos(t*2*pi),a=Math.sin(t*2*pi)
      const k=.43+.57*smooth(u,0,.22)
      return [x,.608+(y-.608)*(.48+.52*Math.sign(z)*Math.pow(Math.abs(z),.47))+d*z,s*(w-.037+(.056*k+d)*Math.sign(a)*Math.pow(Math.abs(a),.48))]
    }
    function smooth(u,l,h){return T.MathUtils.smoothstep(u,l,h)}
    surf(mount,M.red,71,48,fair)
    decal(mount,ink(K).aws,(u,v)=>{
      const t=.411+.268*(s>0?u:1-u),h=fair(t,0)[1],y=.681+.0645*v
      const c=Math.min(.974,Math.max(-.974,((y-.608)/(h-.608)-.48)/.52))
      const p=fair(t,Math.acos(Math.sign(c)*Math.pow(Math.abs(c),1/.47))/(2*pi),.0023)
      return p
    },384,224,36,26)
    trace(mount,M.deep,u=>fair(u,.329,.00088),.00092,58,6)
    for(const u of [.32,.77]){
      const p=fair(u,.268,.0009)
      cyl(mount,graphite,p,.0035,.0028,'z',12)
    }
    surf(mount,M.red,48,16,(u,v)=>{
      const p=fair(u,.341)
      const q=K.rimEdge(p[0],s)
      return [p[0],mix(p[1],q[1]-.03,v)-.008*Math.sin(pi*v),mix(p[2],q[2],v)]
    })
  }
  const column=(u,v)=>{
    const a=2*pi*v,f=.79+.107*Math.pow(u,4)+.97*Math.pow(1-u,4)
    return [mix(-.974,-.794,u)+.043*Math.cos(a)*f-.0088*Math.sin(pi*u),.689+.164*u,.0169*Math.sin(a)*f]
  }
  surf(halo,M.carbon,38,24,column)
  surf(mount,M.red,12,28,(u,v)=>{const q=column(u*.246,v);q[0]+=.0014*Math.cos(v*pi*2);q[2]+=.0014*Math.sin(v*pi*2);return q})
  trace(halo,M.carbon,u=>column(u,.5),.0024)
  box(mount,M.red,[-.973,.689,0],[.159,.024,.082],.01)
  for(const x of [-1.022,-.933])for(const s of [-1,1])fix(mount,x,.699,.024*s)
  const visor=make('visor','座舱前导流片','Cockpit windscreen',[-.19,.27,0])
  const glass=mat(0x9baab4,.17,.12,{transparent:true,opacity:.41,depthWrite:false})
  const wind=(u,v)=>{
    const z=2*u-1
    return [-.919+.066*z*z+.011*v,.68-.016*z*z+.025*v*(1-.85*z*z),.171*z]
  }
  surf(visor,glass,40,3,wind)
  trace(visor,graphite,u=>wind(u,0),.0034)
  trace(visor,M.silver,u=>wind(u,1),.0008)
  const padding=make('padding','头枕与侧衬垫','Headrest and padding',[.05,.33,.065])
  const seat=make('seat','定制成形座椅','Removable seat',[.095,.085,-.115])
  const edge=K.rimEdge
  for(const s of [-1,1]){
    const padPt=(u,v)=>{
      const [x,y,z]=edge(mix(-.918,.041,u),s), a=2*pi*v
      const bulge=T.MathUtils.smoothstep(u,.275,.63)
      const f=.33+.67*Math.pow(Math.sin(pi*u),.33)
      const depth=(.014+.019*bulge)*f
      const curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.62)
      return [x,y-.009+.015*bulge+(.019+bulge*.021)*curve(Math.cos(a))*f,z-s*depth*(.8+curve(Math.sin(a)))]
    }
    surf(padding,suede,73,28,padPt)
    const pad=(u,v,d=0)=>{
      const x=mix(-.451,.065,u),t=v*2*pi
      const h=row([[-.451,.619],[-.382,.673],[-.308,.741],[-.205,.766],[-.108,.757],[.065,.719]],x)[0]
      const r=Math.sin(t),c=Math.cos(t)
      return [x,.581+(h-.581)*(.5+.5*Math.sign(c)*Math.pow(Math.abs(c),.55))+d*c,s*(.171+.036*Math.sign(r)*Math.pow(Math.abs(r),.504)+d*r)]
    }
    surf(padding,M.red,54,30,pad)
    decal(padding,ink(K).rayban,(u,v)=>pad(.246+.237*(s>0?u:1-u),.707+.171*v,.0041),456,224,34,16)
    trace(padding,M.black,u=>padPt(u,.121),.0019,48)
    trace(padding,graphite,u=>padPt(u,.931),.0015,48)
    for(const u of [.12,.38,.76]){
      const [x,y,z]=padPt(u,0)
      fix(padding,x,y+.001,z)
    }
    // Lower lining sits well below the upper carbon lip that belongs to body.js.
    surf(seat,recess,54,7,(u,v)=>{
      const [x,y,z]=edge(mix(-.926,.065,u),s)
      return [x,mix(y-.11,.129,v),z*(.93-.19*v)]
    })
  }
  box(padding,suede,[-.024,.653,0],[.086,.199,.341],.033)
  box(padding,M.leather,[-.061,.653,0],[.036,.188,.274],.017)
  box(seat,recess,[-.02,.394,0],[.073,.434,.374],.03)
  box(seat,recess,[-.379,.127,0],[.79,.036,.36],.014)
  box(seat,M.carbon,[-.786,.359,0],[.015,.492,.358],.006)
  const mould=[[-.774,.325,.152,.05],[-.688,.299,.161,.071],[-.563,.238,.169,.081],
    [-.443,.186,.177,.093],[-.337,.164,.187,.113],[-.24,.196,.194,.104],
    [-.178,.281,.191,.092],[-.112,.41,.182,.071],[-.071,.533,.178,.035]]
  const mouldPt=(u,v,off=0)=>{
    const x=mix(-.774,-.071,u),[h,w,r]=row(mould,x),z=2*v-1
    const raise=Math.pow(Math.abs(z),3.9)*r
    const lean=T.MathUtils.smoothstep(x,-.307,-.118)*1.33
    return [x-raise*Math.sin(lean),h+raise*Math.cos(lean)+off,w*z]
  }
  surf(seat,M.carbon,54,32,mouldPt)
  for(const v of [0,1])trace(seat,skin,u=>mouldPt(u,v),.007,50)
  for(const [a,b] of [[.08,.442],[.455,.715],[.724,.962]]){
    surf(seat,suede,19,22,(u,v)=>mouldPt(mix(a,b,u),.095+.81*v,.002+.009*Math.pow(Math.sin(pi*u)*Math.sin(pi*v),.58)))
  }
  const harness=make('harness','安全带与中央锁扣','Safety harness',[.17,.29,-.11])
  const ribbon=(pts,width)=>{
    const line=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
    const point=(u,v)=>{
      const p=line.getPointAt(u),d=line.getTangentAt(u)
      const cross=new T.Vector3(0,1,0).cross(d).normalize()
      return p.addScaledVector(cross,(v-.5)*width).toArray()
    }
    surf(harness,belt,23,2,point)
    for(const v of [.06,.94])trace(harness,M.deep,u=>point(u,v),.0015,18,5)
  }
  for(const s of [-1,1]){
    ribbon([[-.05,.529,s*.069],[-.098,.488,s*.084],[-.148,.393,s*.091],[-.191,.304,s*.089],[-.244,.241,s*.053],[-.319,.222,s*.012]],.044)
    ribbon([[-.304,.211,s*.183],[-.32,.242,s*.13],[-.326,.226,s*.03]],.04)
    ribbon([[-.455,.204,s*.064],[-.398,.207,s*.05],[-.339,.224,s*.011]],.035)
    const clamp=box(harness,titanium,[-.163,.358,s*.09],[.014,.043,.054],.004)
    clamp.rotation.z=-.49
    box(harness,recess,[-.171,.362,s*.09],[.005,.026,.042]).rotation.z=-.49
    cyl(harness,M.dark,[-.307,.22,s*.176],.011,.014,'y',10)
  }
  cyl(harness,titanium,[-.324,.229,0],.032,.018,'y',24)
  cyl(harness,skin,[-.324,.239,0],.026,.006,'y',24)
  box(harness,M.red,[-.324,.247,0],[.045,.013,.014],.004).rotation.y=.36
  for(const s of [-1,1]){
    const mirror=make('mirror'+(s>0?'R':'L'),(s>0?'右':'左')+'后视镜','Rear-view mirror',[-.123,.22,s*.23])
    const carrier=new T.Group()
    carrier.position.set(-.711,.739,s*.563)
    carrier.rotation.y=.19*s;mirror.add(carrier)
    const casing=(u,v)=>{
      const t=v*pi*2,k=Math.pow(Math.max(0,1-(2*u-1)**8),.27)
      const c=Math.cos(t),l=Math.sin(t)
      return [-.009-.042*k*Math.sign(c)*Math.pow(Math.abs(c),.76),.004+.0321*k*Math.sign(l)*Math.pow(Math.abs(l),.681)-.009*u*u,s*.178*(u-.5)]
    }
    surf(carrier,M.red,52,40,casing)
    const innerEdge=(u,v)=>{const a=casing(.025+.32*u,v);return [a[0]-.0017*Math.cos(2*pi*v),a[1]+.0017*Math.sin(2*pi*v),a[2]]}
    surf(carrier,M.carbon,27,40,innerEdge)
    decal(carrier,ink(K).shield,(u,v)=>{
     const q=innerEdge(.53+.396*(s>0?u:1-u),.956+.108*v);q[0]-=.0012;return q
    },256,320,23,18)
    box(carrier,skin,[.024,0,0],[.011,.056,.161],.005)
    box(carrier,M.carbon,[-.008,.003,s*.082],[.065,.052,.017],.007)
    box(carrier,M.red,[-.016,.002,s*.088],[.047,.046,.007],.0035)
    // Narrow lower wing and gap along the casing.
    surf(carrier,M.carbon,42,9,(u,v)=>{
     const a=casing(.043+u*.916,.83)
     return [a[0]-.011+.073*v,a[1]-.009-.0037*Math.sin(pi*v),a[2]]
    })
    surf(carrier,M.red,32,8,(u,v)=>{
     const t=2*u-1
     return [-.05+.042*v+.021*t*t,.008-.014*v-.027*u*u,s*(.148*(u-.43))]
    })
    surf(carrier,M.white,20,4,(u,v)=>[-.036+.054*u,-.005+.014*v-.0076*u,s*.0921])
    for(const sign of [-1,1])cyl(carrier,graphite,[.006,.017,sign*.088],.0025,.002,'z',8)
    for(const z of [-.069,0,.063])box(carrier,M.red,[-.011,-.035,z],[.021,.026,.005],.002)
    box(carrier,mat(0x8a9aaa,.082,.875),[.03,0,0],[.003,.05,.15],.0014)
    const span=(u,v)=>{
      const z=.193+.309*u
      return [-.832+.102*u+.05*v-.016*Math.sin(pi*u),.655+.057*u+.004*v-.006*Math.sin(pi*u),s*z]
    }
    surf(mirror,M.red,30,8,span)
    trace(mirror,M.deep,u=>span(u,0),.0023)
    trace(mirror,M.red,u=>span(u,1),.0036)
    surf(mirror,M.red,28,20,(u,v)=>{
      const t=v*pi*2,d=.71+2.15*Math.pow(1-u,5)+.57*u**4
      return [-.727+.026*Math.cos(t)*d-.009*Math.sin(pi*u),.639+.075*u,s*(.513+.003*u+.007*Math.sin(t)*d)]
    })
    for(const z of [-.023,.02])box(carrier,M.deep,[-.004,-.039,z],[.046,.033,.006],.002)
    for(const z of [-.062,.062])cyl(carrier,M.dark,[.024,.027,z],.002,.003,'x',8)
  }
  steering(K,make,graphite,skin,recess,titanium)
}

function steering(K,make,graphite,skin,recess,titanium){
  const {T,M,box,cyl,tube}=K
  const wheel=make('steeringWheel','多功能方向盘','Steering wheel',[-.16,.41,.37])
  const column=make('steeringColumn','转向柱与快拆环','Steering column',[-.35,.12,.13])
  const angle=.367
  function aligned(parent){
    const node=new T.Group()
    node.position.set(-.57,.534,0);node.rotation.order='YXZ'
    node.rotation.y=pi/2;node.rotation.x=-angle;parent.add(node)
    return node
  }
  const panel=aligned(wheel),shaft=aligned(column)
  cyl(shaft,graphite,[0,0,-.204],.015,.297,'z',30)
  for(const [z,r,d,m] of [[-.105,.021,.074,M.carbon],[-.079,.026,.017,titanium],
    [-.065,.028,.011,graphite],[-.055,.035,.008,M.gold],[-.046,.025,.013,skin],[-.032,.019,.032,M.silver]]){
    cyl(shaft,m,[0,0,z],r,d,'z',24)
  }
  for(let j=0;j<20;j++){
    const a=j*pi/10
    box(shaft,graphite,[.023*Math.cos(a),.023*Math.sin(a),-.046],[.005,.002,.009]).rotation.z=a
  }
  const joint=[-.57-.351*Math.cos(angle),.534-.351*Math.sin(angle),0]
  cyl(column,titanium,joint,.026,.043,'z',20)
  tube(column,graphite,[joint,[-1.27,.364,0],[-1.68,.378,0],[-1.925,.418,0]],.013,30,12)
  box(column,graphite,[-1.925,.419,0],[.079,.064,.245],.012)
  cyl(column,titanium,[-1.944,.423,0],.017,.295,'z',24)
  buildSteering(K,panel,{graphite,skin,recess,titanium})
  // Apply a uniform scale to the complete detachable assembly about its
  // spindle. Local panel X points along world -Z, even with the fitted rake.
  const span=new T.Box3().setFromObject(panel,true).getSize(new T.Vector3()).z
  panel.scale.setScalar(.280/span)
}
