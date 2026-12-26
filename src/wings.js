import {ink} from './ink.js'
// F1-75 · France, July 2022. Dimensions in metres. The wing sections are
// illustrative lofts, not recovered mould coordinates or measured CFD data.
export function buildWings(K) {
  const {part, M, surf, row, box, cyl, tube, decal} = K
  const {PI, sin, cos, abs, sqrt, exp} = Math
  const paint=ink(K)
  const mix = (a,b,t) => a+(b-a)*t
  const smooth=(lo,hi,x)=>{const u=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));return u*u*(3-2*u)}
  const both = [-1,1]
  const F = (...args) => part('frontWing', ...args)
  const R = (...args) => part('rearWing', ...args)

  // Cosine spacing resolves the small leading edge radii. Both the chord
  // and section thickness turn through the curved wing/endplate junction.
  const chord = u => .5-.5*cos(PI*u)
  const halfProfile=(h,t)=>h*5*(.2969*sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4)+.00054*t
  function profile(a,b,h,k,t,face,normalY=1,normalZ=0) {
    const bend = -4*k*t*(1-t)+face*halfProfile(h,t)
    return [mix(a[0],b[0],t), mix(a[1],b[1],t)+bend*normalY, mix(a[2],b[2],t)+bend*normalZ]
  }
  function foil(p, fn, n=40, m=M.carbon, count=18) {
    for (const side of both) {
      surf(p,m,n,count,(u,v)=>fn(u,chord(v),side))
      surf(p,M.black,count,1,(u,v)=>fn((side+1)/2,chord(u),2*v-1))
    }
    surf(p,M.black,n,1,(u,v)=>fn(u,1,2*v-1))
  }
  function screw(p,x,y,z,s,r=.0036) {
    cyl(p,M.dark,[x,y,z],r*1.35,.0016,'z',12)
    cyl(p,M.silver,[x,y,z+s*.0009],r,.0017,'z',12)
    cyl(p,M.black,[x,y,z+s*.0019],r*.49,.0005,'z',6)
  }

  // Type and vector marks are wrapped onto the actual skins.
  function type(c,word,font,x,y,w,h) {
    c.save()
    c.font=font+' 120px Arial'
    c.textBaseline='alphabetic'
    const f=c.measureText(word)
    c.translate(x,y)
    c.scale(w/f.width,h/(f.actualBoundingBoxAscent+f.actualBoundingBoxDescent||90))
    c.fillText(word,0,f.actualBoundingBoxAscent)
    c.restore()
  }
  function livery(name) {
    if (name==='aws') return paint[name]
    if (name==='flame') return paint.santanderIcon
    return (c,w,h)=>{
      c.save()
      c.scale(w/1000,h/200)
      c.fillStyle='#fff'
      if(name==='rearText'||name==='velas'){
        // France's rear wordmark has an open A, straight terminals and
        // a separate inverted-triangle mark on the outer panel only.
        if(name==='velas'){
          c.fill(new Path2D('M3 24H206L191 46H18Z M34 63H176L105 183Z M72 84L105 142L138 84Z'),'evenodd')
          c.translate(261,21);c.scale(.736,.79)
        }
        const bold=name==='rearText'
        for(const path of bold?[
          'M0 14H42L99 139L155 14H198L117 186H80Z',
          'M223 14H388V46H260V82H375V113H260V154H391V186H223Z',
          'M427 14H465V153H580V186H427Z',
          'M603 186L682 14H722L803 186H762L702 56L645 186Z',
          'M819 156L840 130Q868 155 915 155C945 155 960 150 960 136S943 117 909 112C859 105 828 96 828 63C828 30 858 11 908 11Q955 11 987 36L967 62Q943 43 907 43C881 43 867 49 867 61Q867 76 917 82C973 90 999 103 999 135C999 169 968 189 914 189Q855 189 819 156Z'
        ]:[
          'M0 14H35L99 149L164 14H198L115 186H83Z',
          'M223 14H390V41H254V85H376V111H254V160H393V186H223Z',
          'M427 14H458V159H580V186H427Z',
          'M603 186L687 14H719L803 186H769L703 49L637 186Z',
          'M818 157L836 135Q870 162 916 162C948 162 967 155 967 137S949 114 910 109C859 103 829 93 829 61C829 31 860 11 907 11Q955 11 988 36L971 58Q944 37 907 37C879 37 861 46 861 59Q861 76 918 83C969 90 999 100 999 136C999 170 968 189 916 189Q855 189 818 157Z'
        ])c.fill(new Path2D(path))
      } else {
        c.save();paint.shell(c,199,199);c.restore()
        type(c,'V-Power','700',225,34,754,136)
      }
      c.restore()
    }
  }
  function wrap(p,mark,fn) {decal(p,livery(mark),fn,mark==='rearText'?1536:1024,mark==='rearText'?320:208,44,16)}

  // Front plane section stations. Each pair is x,y at a successive edge.
  // The curled tip meets the tapered end plate ahead of the front wheels.
  // Compound curvature is easiest to see against the shadow beneath
  // the leading edge in the low front view. Heights are road coordinates.
  const stations = [
    [0,   -3.129,.158, -2.911,.158, -2.781,.168, -2.684,.195, -2.605,.216],
    [.091,-3.096,.159, -2.904,.160, -2.774,.176, -2.677,.213, -2.595,.253],
    [.16, -3.072,.162, -2.89,.169,  -2.764,.194, -2.66,.234, -2.566,.277],
    [.275,-3.031,.185, -2.86,.189,  -2.733,.214, -2.631,.254, -2.531,.300],
    [.43, -2.977,.187, -2.817,.193, -2.684,.221, -2.583,.259, -2.477,.306],
    [.59, -2.922,.183, -2.759,.188, -2.622,.216, -2.521,.253, -2.418,.299],
    [.72, -2.876,.175, -2.711,.18, -2.579,.202, -2.478,.237, -2.361,.281],
    [.838,-2.832,.163, -2.661,.17, -2.536,.19, -2.439,.213, -2.322,.246],
    [.931,-2.801,.155, -2.622,.162, -2.501,.174, -2.407,.19, -2.297,.207],
    [.974,-2.791,.153, -2.608,.161, -2.489,.171, -2.393,.184, -2.29,.197],
    [1,   -2.775,.155, -2.60,.163, -2.475,.173, -2.387,.187, -2.283,.199]
  ]
  const front = [
    F('wingMain','前翼主翼面','Mainplane',[-.28,-.08,0]),
    F('wingSecond','前翼第二翼面','Second element',[-.13,.065,0]),
    F('wingThird','前翼下襟翼','Lower flap',[.01,.20,0]),
    F('wingTop','前翼上襟翼','Upper flap',[.15,.34,0])
  ]
  const end=F('wingEnd','前翼端板','Front endplates',[.27,.02,0])
  const dive=F('wingDive','端板外侧小翼','Diveplanes',[.3,.28,0])
  const adj=F('wingAdjust','翼缝支架与调节器','Flap adjusters',[-.25,.35,0])
  // The outboard rolls, the AWS mark and the inner wall all reference the
  // same skin. Inverting its X,Y avoids treating the endplate as a flat sheet.
  const outline=[
    [0,.187,.206],[.028,.158,.246],[.11,.148,.313],[.25,.146,.406],
    [.36,.145,.475],[.394,.145,.488],[.56,.145,.491],[.945,.151,.494],
    [.971,.153,.481],[.986,.154,.439],[.996,.156,.271],[1,.157,.188]]
  const plateInside=(x,y)=>{
    let u=(x+2.783)/.507,v
    for(let i=0;i<3;i++){
      const [lo,hi]=row(outline,u)
      v=Math.min(1,Math.max(0,(y-lo)/(hi-lo)))
      u=(x+2.783)/(.507-.004*v)
    }
    return .961+.0048*u+.003*v-.0044
  }
  function fw(i,s,r,t,f) {
    const a=i*2, inset=[0,.073,.072,.074][i]
    const run=inset+(.959-inset)*r
    const q=row(stations,run/.959)
    // Wide, deep inner two sections taper outside the inboard 300 mm.
    // The short stagger at their joint keeps the slot open at the nose.
    const root=1-smooth(.304,.556,run)
    const thick=[.024,.014,.011,.009][i]*(1-.24*r)
    const depth=i<2?mix(thick,i?.0259:.0266,root):thick
    const step=i?.0096+.0028*sin(PI*r)+[0,.0072,.001,.0004][i]*root:0
    const lead=i?q[a]-.0026:-3.129+.368*(sqrt(run*run+.000016)-.004)
    const p=profile([lead,q[a+1]+step,s*run],[q[a+2],q[a+3],s*run],
      depth,[.0075,.004,.003,.003][i]*(1-.51*r),t,f)
    if(run<=.900)return p
    // A Hermite sweep becomes vertical as the foils roll into the wall.
    // The local section normal turns inboard. Taper the ends into the
    // receiving skin instead of allowing them to protrude through its paint.
    const k=(run-.900)/.059
    const turn=k*PI*.5,close=smooth(.68,1,k)
    const half=halfProfile(depth,t)
    p[1]+=(.048+.00035*i)*k*k*(1.18-.18*k)+f*half*(cos(turn)-1)
    const target=plateInside(p[0],p[1])+.00086
    p[2]=s*(run+(target-.959)*smooth(0,1,k)+.059*k*k*(1-k)
      -f*mix(half,.00019,close)*sin(turn))
    return p
  }
  for (const s of both) {
    front.forEach((p,i)=>foil(p,(r,t,f)=>fw(i,s,r,t,f),111,M.carbon,28))
    // The French GP front plane is exposed carbon, with a fine metallic lip.
    for(let i=0;i<4;i++){
      const near=(i===0)?0:.007
      tube(front[i],M.titanium,Array.from({length:88},(_,j)=>fw(i,s,j/87,near,.58)),i?.00108:.00154,90,8)
      tube(front[i],M.black,Array.from({length:76},(_,j)=>fw(i,s,j/75,.998,.2)),.00078,80,6)
    }
    const span=(i,z)=>(z-[0,.073,.072,.074][i])/(.959-[0,.073,.072,.074][i])
    const place=(i,z,t)=>fw(i,s,span(i,z),t,1)
    // The small Shell V-Power marks sit on the front element, alongside
    // the split lines and the two slotted adjustment brackets.
    decal(front[0],livery('power'),(u,v)=>{
      let p=place(0,.62+s*.336*(u-.5),.053+.629*v);p[1]+=.0007;return p
    },896,186,40,11)
    for(const z of [.196,.41,.641,.812]) {
      for(let i=0;i<4;i++){
        if(i>1&&z===.196)continue
        const p=front[i]
        tube(p,M.black,Array.from({length:19},(_,j)=>place(i,z,.022+.968*j/18)),.00086,20,6)
      }
    }
    // Eight low-profile slot separators on each side. Two of the rows
    // almost line up when viewed from the front. Each strap stops on the
    // next foil instead of cutting through a third one.
    const stays=[[.157,.362,.684,.883],[.367,.686],[.371,.689]]
    for(let i=0;i<3;i++)for(const z of stays[i]){
      const near=z>.32&&z<.4,outer=z>.83
      const m=near?M.titanium:M.black
      const a=place(i,z,i?.808:.883), b=place(i+1,z,i?.182:.122)
      const y0=a[1]-.00062,y1=b[1]-.00062
      const h=near?.0082:outer?.0048:.0058
      const section=(u,v,f)=>{
        const bend=sin(PI*u)
        const k=smooth(.077,.682,u)
        const y=mix(y0,y1,k)+h*bend**.96
        const dz=.00108+.00133*Math.abs(cos(PI*u))**3
        return [mix(a[0],b[0],u),y-v*(.002+.0032*bend),s*(z+f*dz)]
      }
      for(const sign of both){
        surf(adj,m,12,2,(u,v)=>section(u,v,sign))
        surf(adj,m,12,2,(u,v)=>section(u,(sign+1)/2,v*2-1))
      }
      for(const pt of [a,b]){
        cyl(adj,m,[pt[0],pt[1]+.00026,pt[2]],.00293,.00125,'y',12)
        cyl(adj,near?M.silver:M.dark,[pt[0],pt[1]+.00103,pt[2]],.00188,.00077,'y',8)
      }
    }
    // The flap adjuster is driven by a small exposed hex socket. Its
    // paired cheeks are just over the final slot on the silver row.
    {
      const z=.371,a=place(2,z,.787),b=place(3,z,.235)
      const x=mix(a[0],b[0],.533),y=b[1]+.0083
      for(const side of both){
        const q=s*(z+.0048*side)
        const shell=(u,v,f)=>{
          const mid=sin(PI*u)
          const bottom=mix(a[1],b[1],smooth(.13,.71,u))-.001
          const peak=mix(bottom,y+.0034,mid**.72)
          return [mix(a[0]-.0024,b[0]+.0024,u),mix(bottom,peak+.0011,v),q+f*.00092]
        }
        for(const f of both){
          surf(adj,M.dark,16,2,(u,v)=>shell(u,v,f))
          surf(adj,M.titanium,16,1,(u,v)=>shell(u,(f+1)/2,2*v-1))
        }
      }
      cyl(adj,M.titanium,[x,y,s*z],.0051,.014,'z',18)
      for(const side of both)screw(adj,x,y,s*z+side*.007,side,.0025)
      cyl(adj,M.gold,[x,y+.004,s*z],.0042,.008,'y',12)
      cyl(adj,M.silver,[x,y+.0084,s*z],.0041,.0024,'y',20)
      cyl(adj,M.black,[x,y+.0096,s*z],.0028,.00062,'y',6)
      for(const pos of [a,b])box(adj,M.titanium,pos,[.009,.0025,.014],.0011)
    }
    // A tiny pair of recessed fasteners can still be seen at the outer
    // ends of the rear flap. They sit flush with the upper skin.
    for(const z of [.127,.865]){
      const p=place(3,z,.91)
      cyl(adj,M.dark,p,.0041,.0024,'y',14)
      cyl(adj,M.titanium,[p[0],p[1]+.0012,p[2]],.00265,.001,'y',12)
      cyl(adj,M.black,[p[0],p[1]+.00175,p[2]],.00144,.0003,'y',6)
    }
    const side=(u,v,f)=>{
      const [lo,hi]=row(outline,u)
      return [-2.783+.507*u-.004*v*u,mix(lo,hi,v),s*(.961+.0048*u+.003*v+.0044*f)]
    }
    for(const f of both){
      surf(end,M.carbon,120,17,(u,v)=>side(u,v,f))
      surf(end,M.carbon,120,1,(u,v)=>side(u,(f+1)*.5,2*v-1))
      surf(end,M.carbon,8,1,(u,v)=>side((f+1)*.5,u,2*v-1))
    }
    decal(end,livery('flame'),(u,v)=>side(.629+.445*(u-.5)*s,.378+.534*v,1.18),640,640,24,20)
    decal(end,livery('aws'),(u,v)=>side(.659-.497*(u-.5)*s,.415+.461*v,-1.19),768,432,26,20)
    // Thin, inboard sensor blister visible just ahead of the AWS artwork.
    // Terminate the lens in the back of the fairing, facing the tyre.
    const sensor=(u,v)=>{
      const radius=.0071*(.30+.70*sin(PI*.683*u)**.57)
      const x=-2.628+.046*u,y=.391+.006*u
      return [x,y+radius*cos(v*2*PI),s*(plateInside(x,y)-.0044+radius*sin(v*2*PI))]
    }
    surf(end,M.carbon,19,12,sensor)
    for(const u of [0,1]){
      const [x,y,z]=sensor(u,.25)
      const z0=s*(plateInside(x,y)-.0044)
      cyl(end,M.black,[x,y,z0],u?.00678:.0025,.0019,'x',18)
      if(u){
        cyl(end,M.titanium,[x+.001,y,z0],.0046,.0012,'x',16)
        cyl(end,M.void,[x+.0017,y,z0],.00382,.0008,'x',16)
      }
    }
    for(const t of [.1,.315,.52,.75,.933]) {
      const p=side(t,.17,1)
      screw(end,...p,s,.00194)
    }
    const fin=(u,t,f)=>{
      const x=-2.739+.032*u
      const p=profile([x,.231+.003*u,0],[-2.28-.007*u,.311+.001*u,0],
        .0069-.0024*u,.0178,t,f)
      p[2]=s*mix(plateInside(p[0],p[1])+.00745,.997,u)
      return p
    }
    foil(dive,fin,13,M.red,31)
    tube(dive,M.scarlet,Array.from({length:29},(_,i)=>fin(1,i/28,0)),.00245,31,8)
    tube(dive,M.white,Array.from({length:29},(_,i)=>fin(.895,i/28,1)),.00098,31,8)
    for(const k of [0,1])tube(end,M.dark,Array.from({length:77},(_,i)=>side(i/76,k,0)),.00165,84,6)
  }

  buildRear()
  function buildRear() {
    const main=R('rearMain','后翼主翼面','Rear mainplane',[-.21,.15,0])
    const flap=R('drs','减阻系统活动襟翼','DRS flap',[.14,.32,0])
    // 65 mm from road to reference plane.
    const pivot=[2.342,.965,0]
    flap.userData.hinge={pivot,axis:[0,0,1],angle:-.46}
    const plate=R('rearEnd','后翼端板与翼尖','Rear endplates',[.33,.055,0])
    const mount=R('wingPylons','后翼支柱','Rear wing pylons',[-.24,-.09,0])
    const beam=R('beamWing','双层梁翼','Beam wing',[.21,-.2,0])
    const actuator=R('drsDrive','后翼执行器','DRS actuator',[0,.52,0])

    const mainFoil=(r,t,f)=>{
      const z=.48*(2*r-1),w=(abs(z)/.48)**2
      const scoop=.073*w*(1.13-.13*w)
      return profile([1.944+.015*w,.771+scoop,z],[2.216,.857+.001*w,z],
        .036-.014*w,.0135-.0041*w,t,f)
    }
    foil(main,mainFoil,64,M.carbon,28)
    const flapFoil=(r,t,f)=>{
      const z=.48*(2*r-1), w=(abs(z)/.48)**3
      const notch=.006*exp(-((z/.021)**2))
      return profile([2.205+.006*w,.8705+.0026*w,z],[2.347-notch,.965-notch*.52,z],
        .017-.004*w,.0115-.002*w,t,f)
    }
    foil(flap,flapFoil,94,M.carbon,31)
    wrap(flap,'rearText',(u,v)=>{
      const p=flapFoil(.5+.582*(.5-u),.022+.962*v,-1)
      p[1]-=.0007;return p
    })
    const rim=Array.from({length:69},(_,i)=>flapFoil(i/68,1,1))
    tube(flap,M.titanium,rim,.0011,68,8)

    // France specification. Use the rear three-quarter and head-on views
    // jointly: a narrower radius made the outboard panels look edge-on
    // from the front. The body and the two rolled profiles now share the
    // same top boundary. The reference plane lies 65 mm above the road.
    const section=[
      [.390,.434],[.465,.445],[.535,.460],[.580,.4765],
      [.660,.510],[.725,.542],[.801,.5775],[.838,.594]]
    const plateWidth=y=>row(section,y)[0]
    const bez=(a,b,c,d,t)=>a*(1-t)**3+3*b*t*(1-t)**2+3*c*t*t*(1-t)+d*t**3
    for(const s of both){
      // Lower walls. The aft projection is part of the endplate skin,
      // not a separate sheet sticking through the rolled upper corner.
      const bottom=u=>.397+.0434*(u-.507+Math.hypot(u-.507,.08))
      const top=u=>.801+.037*smooth(.635,.945,u)
      const lower=(u,v,f)=>{
        const x=mix(2.072-.134*v+.007*v*v,2.4696-.019*(1-v),u)
        const y=mix(bottom(u),top(u),v)
        const half=.0046*(.66+.34*sin(PI*u)**.44)
        const z=plateWidth(y)+.0027*sin(PI*u)-.0017*(1-u)+f*half
        return [x,y,s*z]
      }
      const divider=.592
      const rolledBase=(active,u,t,f)=>{
        const base=active?flapFoil:mainFoil
        const q=base(1,t,f),qIn=base(.997,t,f)
        const seam=active?.002:0
        const xi=active?mix(divider,1,t):divider*t
        const end=lower(xi,1,f)
        const z0=q[2]+seam
        const z1=s*end[2]
        // Cubic curves meet with a vertical tangent at the widest point.
        // They start with the derivative of the spanwise wing profile and
        // end along the outward slope of the endplate. Positions are metres.
        const tilt=(q[1]-qIn[1])/.00288
        const ctrl=q[1]+tilt*.064
        const peak=active?.6035+.003*t:.601+.0025*t
        const zMid=peak+f*(.0045+.002*sin(PI*t))
        const yMid=active?.855+.045*t:.843-.003*t
        const c2=active?.876+.064*t:.869-.006*t
        const split=.625
        let y,z
        if(u<=split){
          const a=u/split
          y=bez(q[1],ctrl,c2+f*.004*sin(PI*t),yMid,a)
          z=bez(z0,z0+.064,zMid,zMid,a)
        }else{
          const a=(u-split)/(1-split)
          const lip=(yMid-end[1])*.35
          y=bez(yMid,yMid-lip,end[1]+lip,end[1],a)
          z=bez(zMid,zMid,z1+.45*lip,z1,a)
        }
        const dx=(q[0]-qIn[0])/.00288
        const x=mix(q[0]+dx*.06*sin(PI*u)*.57,end[0],smooth(0,1,u*u)**2)
        return [x,y,s*z]
      }
      // The fixed ends of the slot merge into one continuous wall.
      // Blend the two trailing/leading curves into a common boundary
      // before their vertical tangents would create a double skin.
      const n=52,m=42,stop=33
      const rolled=(active,u,t,f)=>{
        const p=rolledBase(active,u,t,f)
        const d=active?t:1-t
        if(u<=.27||d>=.29)return p
        const scale=.5*smooth(.27,stop/n,u)*(1-smooth(0,.29,d))*(active?-1:1)
        const a=rolledBase(false,u,1,f),b=rolledBase(true,u,0,f)
        return p.map((v,i)=>v+scale*(b[i]-a[i]))
      }
      const mainTip=(u,t,f)=>rolled(false,u,t,f)
      const flapTip=(u,t,f)=>rolled(true,u,t,f)
      // Cosine-spaced samples are identical at the joins between the tip
      // and both lower walls. Keep the outboard light rail on the rear edge.
      const smoothJoin=(g,i,h,j)=>{
        const x=g.attributes.normal,y=h.attributes.normal
        const a=new K.T.Vector3().fromBufferAttribute(x,i),b=new K.T.Vector3().fromBufferAttribute(y,j)
        const sign=a.dot(b)<0?-1:1
        a.addScaledVector(b,sign).normalize()
        x.setXYZ(i,a.x,a.y,a.z)
        y.setXYZ(j,a.x*sign,a.y*sign,a.z*sign)
      }
      const edgeSurfaces=new Map()
      for(const [fn,a,b] of [[mainTip,0,divider],[flapTip,divider,1]]){
        const wall=(u,v,f)=>lower(mix(a,b,chord(u)),v,f)
        for(const f of both){
          const roll=surf(plate,M.carbon,n,m,(u,v)=>fn(u,chord(v),f)).geometry
          const panel=surf(plate,M.carbon,m,41,(u,v)=>wall(u,v,f)).geometry
          for(let j=0;j<=m;j++)smoothJoin(roll,n*(m+1)+j,panel,42*j+41)
          if(fn===mainTip)edgeSurfaces.set(f,roll)
          else for(let i=stop;i<=n;i++)smoothJoin(edgeSurfaces.get(f),i*(m+1)+m,roll,i*(m+1))
          const limit=(fn===mainTip)===(f>0)?stop:n
          surf(plate,M.carbon,limit,2,(u,v)=>fn(u*limit/n,(f+1)/2,2*v-1))
        }
        surf(plate,M.black,m,2,(u,v)=>fn(0,chord(u),2*v-1))
        surf(plate,M.carbon,m,2,(u,v)=>wall(u,0,2*v-1))
      }
      for(const f of both)surf(plate,M.carbon,41,2,(u,v)=>lower((f+1)/2,u,2*v-1))
      for(const u of [.12,.26,.421]){
        const a=mainTip(u,.984,1),b=flapTip(u,.063,1)
        tube(plate,M.dark,[a,b],.0039,3,7)
        cyl(plate,M.silver,a,.0039,.003,'y',10)
      }
      const sideMark=(u,y)=>lower(u,(y-bottom(u))/(top(u)-bottom(u)),1.29)
      wrap(plate,'power',(u,v)=>sideMark(.529+.803*s*(u-.5),.727+.075*(v-.5)))
      wrap(plate,'velas',(u,v)=>sideMark(.543+.815*s*(u-.5),.645+.065*(v-.5)))
      tube(plate,M.deep,Array.from({length:36},(_,i)=>lower(i/35,.061+.031*(i/35)**3,1.09)),.00246,39,7)
      for(const t of [.23,.69,.88]) screw(plate,...lower(t,.19,1),s,.0031)
      for(const t of [.22,.72]) screw(plate,...lower(t,.94,1),s,.0026)
      // Separate pin, clevis, carbon pad and the flap's end rib.
      cyl(plate,M.dark,[pivot[0],pivot[1],s*.48],.0065,.02,'z',14)
      screw(plate,pivot[0],pivot[1],s*.49,s,.0045)
      const edge=s===1?1:0
      for(const [p,fn] of [[flap,flapFoil],[main,mainFoil]]) {
        const a=fn(edge,.04,1), b=fn(edge,.95,1)
        tube(p,M.dark,[a,fn(edge,.32,1),b],.002,10,7)
      }
      // Thin carbon reinforcement at the outer corner of the DRS flap.
      // The titanium washers are most visible against the lacquer.
      surf(flap,M.carbon,7,22,(u,v)=>{
        const p=flapFoil(.5+s*(.454+u*.022)/.96,.026+.948*v,1)
        return [p[0],p[1]+.00079+.00035*sin(PI*u),p[2]]
      })
      for(const z of [.058,.392,.461]){
        const t=.5+s*z/.96
        for(let v of (z===.392?[.86]:[.094,.902])){
          const a=flapFoil(t,v,1)
          const bolt=cyl(flap,M.titanium,[a[0]-.00165,a[1]+.0029,a[2]],z>.4?.0067:.0055,.0021,'y',20)
          bolt.rotation.z=.616
          const head=cyl(flap,M.silver,[a[0]-.0025,a[1]+.00413,a[2]],.0036,.0016,'y',10)
          head.rotation.z=.616
        }
      }
      for(const z of [.121,.471]) {
        const t=.5+s*z/.96
        const a=mainFoil(t,.91,1)
        tube(main,M.black,[a,[2.205,.857,s*z],[2.226,.861,s*z]],.0041,7,7)
        const b=flapFoil(t,.145,-1)
        for(const f of [.08,.898]){
          const q=flapFoil(t,f,1)
          cyl(flap,M.silver,[q[0],q[1]+.0014,q[2]],.0052,.0027,'y',14)
          cyl(flap,M.dark,[q[0],q[1]+.003,q[2]],.0026,.0012,'y',6)
        }
        tube(flap,M.dark,[b,[2.216,.863,s*z],[2.213,.858,s*z]],.0032,7,7)
        screw(flap,...b,s,.002)
      }
      // Rear-facing lenses above Z=500 mm, with the FIA
      // reference plane 65 mm off the road in the assembled model.
      const light=(t,off=0)=>{
        const [x,y,z]=lower(1,t,0)
        return [x+off,y,z]
      }
      tube(plate,M.dark,Array.from({length:9},(_,j)=>light(.46+.515*j/8)),.008,24,10)
      for(let j=0;j<14;j++){
        const a=light(.485+j*.036,.0075)
        cyl(plate,M.deep,a,.0048,.003,'x',12)
        cyl(plate,M.scarlet,[a[0]+.0018,a[1],a[2]],.0037,.002,'x',12)
      }

      // Two tapering swan-neck supports clear the exhaust either side.
      const support=[
        [0,2.175,.284,.128,.132],[.19,2.107,.382,.087,.11],
        [.46,2.009,.565,.069,.091],[.72,1.926,.698,.064,.084],
        [.81,1.908,.774,.038,.084],[.88,1.939,.805,.03,.085],
        [.95,1.997,.808,.023,.086],[1,2.05,.785,.018,.086]]
      function pylon(u,v,f){
        const [x,y,w,z]=row(support,u)
        const turn=PI*.5*Taper(u,.76,.92)
        const delta=(v-.5)*w
        return [x+cos(turn)*delta,y-sin(turn)*delta,s*(z+f*(.0012+.008*sqrt(v)*(1-v)*2.7))]
      }
      for(const f of both){
        surf(mount,M.carbon,36,14,(u,v)=>pylon(u,chord(v),f))
        surf(mount,M.black,36,1,(u,v)=>pylon(u,(f+1)/2,2*v-1))
      }
      for(const u of [.05,.16,.87]) screw(mount,...pylon(u,.52,1),s,.0039)
      box(mount,M.dark,[2.167,.297,s*.092],[.135,.035,.099],.009)
      for(const x of [2.133,2.197])cyl(mount,M.silver,[x,.315,s*.097],.0065,.005,'y',6)
      const beamSections=[]
      for(const i of [0,1]){
        const beamFn=(r,t,f)=>{
          // Both beam elements stop outboard of the central exhaust.
          // Its bore, weld bead and the free jet occupy this cutout.
          const z=mix(.094,i ? .45 : .44,r)
          const relief=.048*exp(-((z/.136)**2))
          const tip=.013*r**3
          const p=i===0 ?
            profile([2.095,.414-.063*relief,s*z],[2.261,.475-relief-tip,s*z],.02,.011,t,f):
            profile([2.246,.495-relief-tip,s*z],[2.345-.009*r,.558-tip-relief,s*z],.013,.008,t,f)
          // Trim each section into the inside skin of the curved endplate.
          p[2]+=s*(plateWidth(p[1])-.003-(i ? .45 : .44))*smooth(.78,1,r)
          return p
        }
        foil(beam,beamFn,30)
        beamSections.push(beamFn)
      }
      // Short links between the two beam elements share their actual
      // attachment points, including the changing span at the outer end.
      for(const u of [.28,.81]){
        const a=beamSections[0](u,.903,1),b=beamSections[1](u,.158,-1)
        const mid=a.map((x,j)=>mix(x,b[j],.52))
        mid[1]+=.0026
        tube(beam,M.dark,[a,mid,b],.0024,8,8)
        for(const [p,f] of [[a,1],[b,-1]])cyl(beam,M.titanium,[p[0],p[1]+.00039*f,p[2]],.0031,.00175,'y',12)
      }
    }
    // Central hydraulic fairing with a tapered nose and the linkage bearing.
    const upright=[[0,1.968,.766,.048,.014],[.17,1.984,.809,.039,.014],[.6,1.999,.89,.037,.012],[1,2.01,.93,.051,.017]]
    surf(actuator,M.carbon,30,26,(u,v)=>{
      const [x,y,w,d]=row(upright,u),a=v*2*PI
      return [x+w*cos(a),y,d*sin(a)]
    })
    const cap=[[0,1.944,.931,.002,.003],[.067,1.951,.929,.024,.022],[.192,1.975,.929,.032,.032],
      [.51,2.037,.931,.035,.035],[.83,2.109,.938,.029,.026],[.974,2.135,.944,.016,.019],[1,2.14,.944,.001,.001]]
    surf(actuator,M.carbon,56,38,(u,v)=>{
      const [x,y,h,w]=row(cap,u)
      return [x,y+h*cos(2*PI*v),w*sin(2*PI*v)]
    })
    // A trunnion on the hydraulic casing and a moving pin on the flap
    // define the two ends. The barrel and piston stay rigid and telescope.
    const V=K.T.Vector3,root=new V(2.126,.943,0),rest=new V(2.233,.913,0)
    const centre=new V(...pivot),hingeAxis=new V(0,0,1)
    function strut(name){
      const group=new K.T.Group()
      group.userData.movingStrut=true
      group.name=name
      actuator.add(group)
      return group
    }
    const barrel=strut('drsCylinder'),ram=strut('drsPiston')
    barrel.position.copy(root)
    cyl(barrel,M.dark,[.0285,0,0],.00545,.057,'x',28)
    cyl(barrel,M.titanium,[.056,0,0],.00635,.0058,'x',28)
    cyl(barrel,M.black,[.0589,0,0],.00464,.0009,'x',28)
    cyl(ram,M.silver,[-.034,0,0],.00348,.068,'x',26)
    cyl(ram,M.titanium,[-.009,0,0],.00425,.006,'x',24)
    cyl(ram,M.dark,[0,0,0],.00846,.0118,'z',32)
    cyl(ram,M.titanium,[0,0,0],.0049,.0227,'z',28)
    K.setRearActuator=amount=>{
      const p=ram.position.copy(rest).sub(centre)
      p.applyAxisAngle(hingeAxis,flap.userData.hinge.angle*amount).add(centre)
      barrel.rotation.z=ram.rotation.z=Math.atan2(p.y-root.y,p.x-root.x)
    }
    K.setRearActuator(0)
    for(const s of both) {
      screw(ram,0,0,s*.0118,s,.00325)
      for(const x of [1.99,2.067])screw(actuator,x,.935,s*.033,s,.0027)
      // A pair of ears with a curved heel bears against the actual flap
      // surface. The pin seats between them instead of floating above it.
      const ear=(u,v,t)=>{
        const z=s*(.0061+.0047*t+.001*(1-v))
        const x=2.225+.065*u
        const span=.5+z/.96
        const a=flapFoil(span,0,1),b=flapFoil(span,1,1)
        const floor=flapFoil(span,(x-a[0])/(b[0]-a[0]),1)[1]
        const top=mix(.9216+.0045*sin(PI*u)-.008*(1-smooth(0,.115,u)),
          floor+.0013,smooth(.214,1,u))
        return [x,mix(floor-.00126,top,v),z]
      }
      for(const f of [0,1]){
        surf(flap,M.black,36,8,(u,v)=>ear(u,v,f))
        surf(flap,M.dark,36,4,(u,v)=>ear(u,f,v))
        surf(flap,M.dark,7,4,(u,v)=>ear(f,u,v))
      }
    }
    function Taper(x,a,b){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
  }
}
