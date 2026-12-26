import {prancingHorse} from './anniversary.js'

// The face, paddles and grips all share the quick release as origin.
// The driver's right is +X here. Dimensions are in mm until projection.
const pi=Math.PI,tau=pi*2
const P=(x,y,z)=>[x*.001,y*.001,z*.001]
const mirror=right=>right.concat(right.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
const white='#fffdf5',black='#101014',yellow='#ffdc1e',violet='#602c91',orange='#ff9623'

function print(c,str,x,y,size,color=white,w=size*String(str).length,angle=0){
  c.save();c.translate(x,y);c.rotate(angle)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=color;c.font='bold 80px Arial'
  const m=c.measureText(String(str))
  c.scale(w/Math.max(1,m.width),size/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
  c.fillText(str,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);c.restore()
}

// One shared print atlas, with separate islands on the moving switch caps,
// recessed legends, annular scales and rotary drums.
function markings(K,panel){
  const {T,tex,mat,mesh}=K
  const W=1536,H=1536,pad=5
  let c,px=pad,py=pad,next=pad
  const atlas=tex(W,H,ctx=>{c=ctx})
  const ink=mat(0xffffff,.46,.06,{map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.18})
  ink.name='Printed scales'
  function apply(object,w,h,draw){
    const width=Math.ceil(10*w),height=Math.ceil(10*h)
    if(px+width+pad>W){px=pad;py=next}
    if(py+height+pad>H)throw Error('Steering wheel print atlas is full')
    c.save();c.translate(px+width/2,py+height/2);c.scale(width/w,height/h)
    c.fillStyle=black;c.fillRect(-w/2-.45,-h/2-.45,w+.9,h+.9)
    draw(c,w,h)
    c.restore()
    const uv=object.geometry.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(px+uv.getX(i)*width)/W,1-(py+(1-uv.getY(i))*height)/H)
    }
    px+=width+2*pad;next=Math.max(next,py+height+2*pad)
    return object
  }
  function face(x,y,z,w,h,draw,circle=false,a=0){
    const g=circle?new T.CircleGeometry(w*.0005,w>20?48:32):new T.PlaneGeometry(w*.001,h*.001)
    const o=mesh(panel,g,ink)
    o.position.fromArray(P(x,y,z));o.rotation.z=a
    return apply(o,w,h,draw)
  }
  const legend=(str,x,y,z,w,h,angle=0,col=white)=>
    face(x,y,z,w,h,c=>print(c,str,0,0,h*.69,col,w*.88),false,angle)
  return {apply,ink,face,legend}
}

// Plain-weave surface on the flat electronics case. The UV pitch stays
// constant from the main laminate to the narrow paddle edges.
function laminate(K){
  const {T,tex,mat}=K
  const weave=tex(128,128,c=>{
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      c.save();c.translate(i*16+8,j*16+8)
      const warp=(i+j)%2===0
      if(warp)c.rotate(pi/2)
      const g=c.createLinearGradient(0,-8,0,8)
      g.addColorStop(0,warp?'#363539':'#19191b')
      g.addColorStop(.42,warp?'#66615d':'#2d2b2b')
      g.addColorStop(1,warp?'#3a3839':'#1b1a1c')
      c.fillStyle=g;c.fillRect(-8,-8,16,16)
      for(let k=-8;k<8;k+=3){
        c.fillStyle='rgba(0,0,0,.18)';c.fillRect(k,-8,1,16)
      }
      c.restore()
    }
  })
  weave.wrapS=weave.wrapT=T.RepeatWrapping
  const m=mat(0xffffff,.31,.08,{map:weave,bumpMap:weave,bumpScale:.00005})
  m.name='Wheel laminate'
  return m
}

// Representative values laid out like the 2022 helmet-camera display.
function dash(c,w,h){
  c.scale(w/446,h/248)
  c.fillStyle='#080d12';c.fillRect(0,0,446,248)
  const green='#74da98',aqua='#62d6df',grey='#c7d1d2'
  for(const [str,x,y,n,t,col] of [
    ['103',44,79,32,64,white],['16',52,134,40,51,white],['90',51,193,38,58,green],
    ['2',218,108,87,57,white],['0.272',209,199,22,79,grey],
    ['Δ',292,24,18,17,grey],['+0.13',368,25,24,103,green],
    ['-1.0',379,85,30,69,white],['100',379,202,25,62,grey]
  ])print(c,str,x,y,n,col,t)
  for(const [x,tyre] of [[91,'-24'],[261,'-31']]){
    for(const [j,val] of [tyre,'14','+2'].entries()){
      const y=53+56*j
      c.fillStyle=[aqua,green,'#a099de'][j];c.fillRect(x,y,j===2?61:78,54)
      print(c,val,x+(j===2?30:39),y+26,j===0?26:23,black,[59,42,38][j])
    }
  }
  c.fillStyle='#223234';c.fillRect(89,224,338,17);c.fillRect(420,51,18,165)
  c.fillStyle='#5ac28f';c.fillRect(89,224,303,17)
  c.fillStyle='#54cbbd';c.fillRect(420,51,18,136)
  c.fillStyle='rgba(0,0,0,.115)'
  for(let y=0;y<248;y+=1.5)c.fillRect(0,y,446,.49)
  const glass=c.createLinearGradient(0,0,140,248)
  glass.addColorStop(0,'rgba(218,223,229,.095)');glass.addColorStop(.29,'rgba(208,225,255,.028)')
  glass.addColorStop(1,'rgba(0,0,0,.025)')
  c.fillStyle=glass;c.fillRect(0,0,446,248)
}

export function buildSteering(K,panel,{graphite,skin,recess,titanium}){
  const {T,M,tex,mat,mesh,box,cyl,surf,row}=K
  const carbon=laminate(K),rubber=mat(0x48484b,.57,.025),anodised=mat(0x29292c,.25,.38)
  const nylon=mat(0x48484a,.42,.09)
  const {apply,ink,face,legend}=markings(K,panel)
  const hardware=(m,x,y,z,r,d,n=20)=>cyl(panel,m,P(x,y,z),r*.001,d*.001,'z',n)
  const block=(m,x,y,z,w,h,d,b=0)=>box(panel,m,P(x,y,z),P(w,h,d),b*.001)
  function layer(pts,z,d,b=1.3,m=carbon){
    const path=new T.Shape()
    pts.forEach(([x,y],i)=>path[i?'lineTo':'moveTo'](x*.001,y*.001));path.closePath()
    const geo=new T.ExtrudeGeometry(path,{depth:d*.001,bevelSize:b*.001,bevelThickness:b*.001,bevelSegments:2,steps:1})
    const {position:p,uv,normal:n}=geo.attributes
    for(let i=0;i<uv.count;i++){
      const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
      uv.setXY(i,(X+Z*n.getX(i))/.0112,(Y+Z*n.getY(i))/.0112)
    }
    const o=mesh(panel,geo,m);o.position.z=z*.001
    return o
  }
  function collar(m,x,y,profile,n=24){
    const o=mesh(panel,new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r*.001,z*.001)),n),m)
    o.rotation.x=pi/2;o.position.fromArray(P(x,y,0))
    return o
  }
  function fastener(x,y,z,r,m=titanium){
    hardware(recess,x,y,z+.18,r*1.22,.55,16)
    hardware(m,x,y,z+.44,r,.67,16)
    hardware(recess,x,y,z+.79,r*.42,.16,6)
  }
  // Main casing and the stepped flange underneath the upper screen pod.
  layer(mirror([[0,83],[30,82.6],[59,81],[86,78.1],[101,76.2],[110,74.4],[115,72],[120,66],[126,57],[132,46],
    [136,35],[137,24],[117,18],[110,30],[105,37],[100,41],[94,42.8],[89,42],[75,35.8],[72,33.4],[71,29],
    [71,2],[73,-1],[77,-2.4],[85,-2.8],[85,-36],[79,-40],[77,-46],[76,-56],[74,-62],[70,-66],[66,-68.5],
    [55,-71.9],[38,-75.1],[18,-77.1],[0,-77.6]]),-12,19,1.6)
  layer(mirror([[0,83],[34,82.5],[57,81.2],[68,80.2],[70,76],[70,-.2],[69,-2.1],[66,-3.1],[16,-3.1],
    [12,-2.4],[8,-1],[4,-.2],[0,.1]]),7,4,1)
  for(const s of [-1,1]){
    // The rubber sweeps over the thumb bridge and ends in a free lower tip.
    // Sections are specified along a downwards grip datum, then cut on a rake.
    const hand=[[0,125,23.8,0,0],[2,125,22.4,11.5,9],[5,125,20.3,13.3,15],[16,125,13.5,13.4,17],
      [30,124,0,14,19],[48,125,-18,15,19],[66,126,-36,14,18],[78,124.5,-48,13.6,17],
      [91,121,-61,13.7,16.8],[107,115,-77,13.8,16.9],[111,113.7,-81,13.4,16.5],
      [113,113.1,-83,12.4,15.4],[114,112.8,-84,10.6,13.5],[115,112.5,-85,0,0]]
    surf(panel,rubber,60,24,(u,v)=>{
      const [x,y,rx,rz]=row(hand,u*115),a=tau*(v-.5),dx=rx*Math.sin(a)
      return P(s*(x+dx),y+dx*(.32*(1-u)**4-.39*u**3),2.4+rz*Math.cos(a))
    })
    const bridge=[[0,78,-17,15.5,12],[5,83,-17,18,14],[15,93,-17,16,14],
      [24,102,-16,14.3,14.5],[31,109,-16,15.6,16],[37,115,-16,20,16.8],[46,124,-16,22,17]]
    surf(panel,rubber,22,22,(u,v)=>{
      const [x,y,ry,rz]=row(bridge,u*46),a=tau*(v-.5)
      return P(s*x,y+ry*Math.sin(a),2.4+rz*Math.cos(a))
    })
    collar(rubber,96*s,-17,[[7.5,15.7],[6.6,17.4],[4.8,18.6],[0,19]])
    // Two independent paddle blades with captive pivot bolts and rear shaft.
    for(const h of [-1,1]){
      const points=h>0?[[35,11],[62,10],[78,3],[85,-9],[96,-9],[101,-5],[99,5],[97,9],[80,17],[65,25],[41,24]]
        :[[34,-13],[61,-17],[80,-23],[86,-35],[93,-37],[94,-39],[94,-54],[93,-56],[85,-56],[76,-51],[69,-31],[40,-27]]
      layer(points.map(([x,y])=>[s*x,y]),h===1?-32:-38,3,.8)
      hardware(graphite,s*46,18*h,-21,7,24)
      hardware(titanium,s*46,18*h,h===1?-33:-39,4.8,2,16)
      hardware(recess,s*46,18*h,h===1?-34:-40,2.2,1,6)
      hardware(graphite,s*39,18*h,-20,3.8,20,16)
    }
    for(const y of [54,-50])hardware(titanium,53*s,y,-12.9,2.8,2.5,14)
  }
  legend('R',-91.9,-1.85,-28.05,5.95,8,0,'#e23e2f')
  block(skin,-53,-73,-1,12,15,12,1.1)
  block(graphite,-53,-79,-1,13,1.2,12)
  hardware(anodised,0,0,-14,29,6,42)
  hardware(titanium,0,0,-17.6,23,2.2,42)
  hardware(recess,0,0,-19,19,1.8,42)
  for(let j=0;j<6;j++){
    const a=tau*j/6
    hardware(titanium,26*Math.cos(a),26*Math.sin(a),-17.5,2,2,8)
  }
  // Recessed LCD, shift strip and three auxiliary optical windows per side.
  block(anodised,0,39.5,11.7,98,57.4,2.3,1)
  block(recess,0,39.5,12.2,96.5,55.4,2,.75)
  const display=mesh(panel,new T.PlaneGeometry(.0945,.05255),
    new T.MeshBasicMaterial({map:tex(892,496,dash),toneMapped:false}))
  display.position.fromArray(P(0,39.5,13.36))
  block(skin,0,73.35,12.3,95,9.6,2.2,1)
  const light=[0x304135,0x531816,0x292741,0xf92f12,0x75fc75,0xefeccd].map(color=>
    new T.MeshBasicMaterial({color,toneMapped:false}))
  for(let i=0;i<15;i++){
    const x=(i-7)*6.1,y=73.55-.00046*x*x
    hardware(anodised,x,y,13.5,2.72,.54,16)
    hardware(light[i<2?5:i<5?3:Math.floor(i/5)],x,y,13.84,2.05,.43,16)
  }
  for(const s of [-1,1]){
    block(skin,s*56.5,58.2,12,8,19,2.5,1.2)
    for(let j=0;j<3;j++){
      hardware(anodised,s*56.5,64.4-j*6.2,13.3,2.6,.8,16)
      hardware(s<0&&j===0?light[4]:graphite,s*56.5,64.4-j*6.2,13.8,2.05,.58,16)
    }
    for(const y of [5.5,74.1])fastener(s*60.8,y,12,2.94)
  }
  legend('DRS  K2',-38,80.55,12.12,19,4.45,.028)
  for(const [i,ch] of [...'SOC'].entries())legend(ch,-51.2,24.7-i*3.6,12.13,4.9,3.6)
  for(const [i,ch] of [...'EB'].entries())legend(ch,50.9,22.9-i*3.6,12.13,4.9,3.6)
  // Machined pushbutton bezels, white flags and coloured pilot lamps.
  const keys=[
    [-103.8,65.4,6.94,'N','#d2ef00',black],[104.5,64.8,6.94,'P',orange,black],
    [-86,58.5,4.58,'PC',white,'#ef4329'],[-71,49.5,4.58,'RADIO','#fd5b21',black],
    [-111.5,42,2.73,'OK',violet,white],[111.4,41.8,2.73,'K2',yellow,'#dc241d'],
    [-63.2,19.4,4.62,'CHR','#b6d32b',black],[64,19.4,4.62,'OIL',white,'#e94821'],
    [86.7,57,4.55,'1',violet,white],[72.1,48.4,4.55,'10',violet,white]
  ]
  for(const [x,y,r,key,bg,fg] of keys){
    const big=r>5,top=big?19:18,br=r+(big?4.7:3.8)
    collar(anodised,x,y,[[br,8.1],[br,12.5],[br-.7,13.7],[r+1.8,14.3],[r+1,14.2],[r+.15,13.1]])
    collar(graphite,x,y,[[r+1.4,13],[r+1.4,top-1],[r+.75,top-.04],[0,top-.04]],28)
    face(x,y,top+.05,2*r,2*r,c=>{
      c.fillStyle=bg;c.fillRect(-r-.4,-r-.4,2*r+.8,2*r+.8)
      if(key==='1'||key==='10'){
        c.fillStyle=yellow;c.fillRect(-r-.3,0,2*r+.6,r+.3)
        print(c,key,0,-r*.44,r*.72,fg,key==='1'?r*.54:r*1.19)
        print(c,key==='1'?'+':'−',0,r*.4,key==='1'?r*.67:r*.2,black,r*.89)
      }else if(key==='RADIO'){
        for(const [j,ch] of [...key].entries()){
          const a=(j-2)*.53
          print(c,ch,3.1*Math.sin(a),-3.1*Math.cos(a),1.6,black,1.31,a)
        }
      }else print(c,key,0,0,key.length>2?r:r*1.1,fg,key.length>2?r*1.65:r*1.4)
    },true)
    if(key==='N'||key==='P'||key==='RADIO'){
      const rr=key==='RADIO'?1.88:.91
      collar(titanium,x,y,[[rr,top],[rr,top+1.1],[rr*.7,top+1.72],[0,top+1.92]],14)
    }
  }
  for(const [x,y,str,bg] of [[-69.5,76.2,'RF',white],[69.65,75.8,'K1',yellow]]){
    hardware(skin,x,y,11.2,4.1,2.1)
    face(x,y,12.33,7.6,7.6,c=>{
      c.fillStyle=bg;c.fillRect(-4,-4,8,8);print(c,str,0,0,3.7,'#de3520',6.1)
    },true)
  }
  for(const [x,y,color] of [[-88,70.9,'#598654'],[-69.6,62.7,'#f7ca00'],[-61.3,33.5,'#2780da'],
    [87.7,70.6,'#f7ca00'],[70.4,62.2,'#59a761'],[61.6,33.5,'#f7ca00']]){
    hardware(anodised,x,y,10.7,3.78,3.35)
    face(x,y,12.49,6.45,6.45,c=>{
      c.fillStyle=color;c.fillRect(-4,-4,8,8)
      const g=c.createRadialGradient(-.63,.53,.22,0,0,2.96)
      g.addColorStop(0,'rgba(0,0,0,.19)');g.addColorStop(.35,'rgba(0,0,0,.49)')
      g.addColorStop(.72,'rgba(0,0,0,.71)');g.addColorStop(1,'rgba(0,0,0,.38)')
      c.fillStyle=g;c.beginPath();c.arc(0,0,2.72,0,tau);c.fill()
    },true)
  }

  // Six transverse thumbwheels. A central live section has a raised detent
  // between numbers, with the same axis as the polished supporting spindle.
  function drum(x,y,z,r,width,a,values,brass=false){
    const s=Math.sign(x)
    const world=(u,v,d)=>P(x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a),z+d)
    const inner=!brass
    cyl(panel,graphite,world(inner?-s*4:0,0,0),.0037,inner?.017:(width+1.3)*.001,'x',16).rotation.z=a-pi/2
    for(const side of [-1,1]){
      cyl(panel,anodised,world(side*(width*.5+.34),0,0),r*.00101,.0007,'x',24).rotation.z=a-pi/2
    }
    const m=brass?M.yellow:skin
    cyl(panel,m,world(0,0,0),r*.00098,width*.001,'x',28).rotation.z=a-pi/2
    const count=values.length,arc=2.36
    const strip=surf(panel,ink,1,count*8,(u,v)=>{
      const a=(v-.5)*arc,d=r+.67*Math.pow(Math.cos(v*count*pi),12)
      return world((u-.5)*width,Math.sin(a)*d,Math.cos(a)*d)
    })
    apply(strip,width,r*arc,(c,w,h)=>{
      c.fillStyle=brass?'#ffc609':'#17161b';c.fillRect(-w/2-.4,-h/2-.4,w+.8,h+.8)
      const dh=h/count
      values.forEach((value,j)=>{
        const yp=(j+.5)*dh-h/2
        c.fillStyle=brass?'#b98907':'#48474c';c.fillRect(-w*.5,yp-dh*.47,w,dh*.13)
        c.fillStyle=brass?'#fff78f':'#07080a';c.fillRect(-w*.5,yp+dh*.33,w,dh*.12)
        const color=brass?(j===1?white:'#ffe65e'):s<0?'#242429':['#c44c37','#70bc6d','#8f83c6','#aca1e1'][j]
        c.fillStyle=color;c.fillRect(-w*.445,yp-dh*.275,w*.89,dh*.56)
        print(c,value,0,yp,dh*.4,brass||s>0?black:white,Math.min(w*.73,dh*.55*value.length))
      })
    })
  }
  for(const s of [-1,1]){
    drum(s*82,19.5,6.8,12.8,8.35,s*-.03,s<0?['5','6','7','8']:['+4','+3','+2','+1'])
    block(skin,s*77,-15.4,10.5,11.9,26,5,1.6).rotation.z=-s*.096
    drum(s*76.95,-15.4,10.6,11.65,8.9,-s*.096,s<0?['+3','0','−3']:['1','2','3'],true)
    drum(s*125.2,29.15,10.45,5.25,8.6,s*.36,s<0?['1','2','3']:['2','3','4'],true)
    legend(s<0?'DIF IN':'D MID',s*124.2,40.2,8.77,12,5.15,s*.36)
    legend(s<0?'BS':'TRQ',s*62,-12.8,8.77,s<0?11:14,4.9,-s*.09)
  }

  // The main mode switch has a detented cylindrical grip. Its five smaller
  // neighbours use the tapered thumb tabs of the 2022 steering assembly.
  const numbers='1 2 3 4 5 6 7 8 9 10 11 12'
  const hot=['#f24824','#ff742b','#ff992a','#ffb92e','#ffc235','#ffd534']
  const scales=[
    [-37.45,-27.4,13.5,'A B C D DD STR TYR MIX SPK GX TUR BM',
      ['#bbefff','#c6ecff','#bee9fc','#c6efff',white,'#fd4f20','#35bafa','#ffef6e','#d1fe62',orange,white,'#f65928']],
    [38.25,-27.4,13.5,'CHG BB KC FM WG UX FC MOT DG ERS LT REC',
      [white,white,white,white,'#e5ec27','#eff338','#c9e12c','#e3e937','#ff5a2d','#fd7d43',orange,'#ffb135']],
    [-54.75,-56.3,13.55,numbers,[...hot,'#ffd036','#ffc039','#ffce27','#ffef31','#ffed38','#fff04e']],
    [0,-62.65,13.45,'1 2 3 4 5 6 7 8 9 S 11 12',[violet,'#328b41','#f6e534',orange,'#ff6335',white,white,white,white,white,'#ff702c','#ee512c']],
    [54.75,-56.3,13.55,numbers,[...hot.slice(0,3),'#ffdb42','#ffee39','#effa4a','#e8ef40','#d9f639','#b5eb41',violet,violet,violet]],
    [0,-27.1,21.25,'RACE Fs2 Fs4 Fs6 PW SLO PSH WU FL FOR X BOX',
      [white,'#ffc153','#ff9930','#fc7a27',white,violet,white,'#01bdf1',violet,'#ff792b',black,yellow]]
  ]
  for(const [index,[x,y,r,labels,colors]] of scales.entries()){
    const major=index===5,dark=index===0
    hardware(anodised,x,y,9.1,r+.48,1.4,48)
    face(x,y,9.93,r*2,r*2,c=>{
      c.fillStyle=black;c.fillRect(-r-1,-r-1,r*2+2,r*2+2)
      labels.split(' ').forEach((value,j)=>{
        const a=j*pi/6,col=colors[j],d=r*(major?.841:index===1?.808:.841)
        let fg=dark?col:col===violet?white:black
        if(major&&(j===5||j===10))fg=yellow
        c.save();c.rotate(a-pi/12)
        if(dark){
          c.fillStyle=col;c.fillRect(-.16,-r-.3,.32,r)
        }else{
          c.fillStyle=col;c.beginPath();c.moveTo(0,0)
          c.arc(0,0,r+.6,-pi/2-.008,-pi/3+.008);c.fill()
        }
        c.restore()
        const single=value.length===1,n=major?3.83:index<2?(single?3.19:2.63):3.45
        const width=major?Math.min(8.3,2.04*value.length):Math.min(4.81,(index<2?1.65:1.84)*value.length)
        print(c,value,Math.sin(a)*d,-Math.cos(a)*d,n,fg,width,dark?(j>3&&j<10?a+pi:a):0)
      })
    },true)
    if(major){
      collar(graphite,x,y,[[13.94,9.9],[13.94,14.6],[12.7,17.6],[12.1,18.6],[0,18.6]],48)
      const flutes=[[10.1,14.4,.4],[13.25,14.7,.75],[16.5,14.5,1.23],[17.75,13.8,1.27],[18.64,12,.12]]
      surf(panel,nylon,132,4,(u,v)=>{
        const a=u*tau,[z,r,d]=flutes[Math.round(4*v)],rr=r-d*(.5+.5*Math.cos(22*a))
        return P(x+rr*Math.cos(a),y+rr*Math.sin(a),z)
      })
      face(x,y,18.73,22.75,22.75,c=>{
        c.fillStyle='#ffe849';c.fillRect(-12,-12,24,24)
        c.fillStyle='#d64825';c.beginPath();c.moveTo(-2.1,-7.45);c.lineTo(0,-10.91)
        c.lineTo(2.1,-7.45);c.closePath();c.fill()
        c.fillStyle=black;c.translate(-6.57,-6.68);c.scale(.084,.083);prancingHorse(c)
      },true)
    }else{
      collar(graphite,x,y,[[6.75,10],[6.7,11.7],[5.6,13.25],[0,13.25]],28)
      const tab=[[-8.65,0,0],[-8.25,3.61,4.1],[-7.28,4.49,5.25],[-4.35,4.25,5.8],
        [5.45,2.57,5.72],[7.28,2.37,5.6],[8.64,1.78,4.85],[9.46,0,0]]
      const flat=v=>Math.sign(v)*Math.abs(v)**.54
      surf(panel,nylon,20,20,(u,v)=>{
        const h=-8.65+u*18.11,[rx,rz]=row(tab,h),a=(v-.5)*tau
        return P(x+rx*flat(Math.sin(a)),y+h,15.83+rz*flat(Math.cos(a)))
      })
    }
  }
  for(const [s,x,y,w] of [['SAT',-66,-40.2,14.6],['ENG',63.9,-40.2,15],['PHASE',-22.25,-50.54,24],
    ['P',27.1,-50.4,5.7],['S',27.1,-68.4,5.7]])legend(s,x,y,8.77,w,4.9)
  for(const [x,y] of [[-45,-10.2],[45,-10.2],[-26,-44.6],[26,-44.6],[-25,-57.6]])fastener(x,y,8.55,2.1)
  hardware(recess,27.1,-59.4,10,5.45,3)
  hardware(titanium,27.1,-59.4,12,4.47,2.5,8)
  hardware(skin,27.1,-59.4,13.1,3.47,1.65)
  collar(graphite,27.1,-59.4,[[2.72,13.5],[1.5,15.8],[1.43,21.6],[1.15,22.2],[0,22.42]],16)
}
