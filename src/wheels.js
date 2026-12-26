// Wheel-local coordinates: X fore/aft, Y vertical, Z positive outboard.
// The tyre, rim and wheel cover rotate together. The drum, caliper and
// deflectors belong to the upright. Hidden pieces are teaching sections.
const TAU = Math.PI * 2

// Draw on an unrolled strip. Negative and positive wheel sides receive
// opposite U directions so that both sidewalls stay readable from outside.
function rubberMaps({ T, tex }) {
  let seed = 220724
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const drawSide = compound => tex(4096, 256, (c, w, h) => {
    seed=220724
    const grad = c.createLinearGradient(0, 0, 0, h)
    for (const [t, col] of [[0,'#161619'],[.145,'#202025'],[.26,'#18181b'],[.48,'#16161a'],[.77,'#1b1b21'],[.89,'#25252a'],[1,'#151519']]) grad.addColorStop(t,col)
    c.fillStyle = grad
    c.fillRect(0,0,w,h)
    for(let i=0;i<11800;i++){
      c.fillStyle = i%2 ? 'rgba(235,235,240,.021)' : 'rgba(0,0,0,.08)'
      c.fillRect(random()*w,random()*h,random()*2+1,random()*11)
    }
    for (const y of [36,39,194,204,210,216,219,231]) {
      c.fillStyle='#18181a'; c.fillRect(0,y,w,2)
      c.fillStyle='#363638'; c.fillRect(0,y+2,w,1)
    }
    const print=({C2:'#d8d5c8',C3:'#f5c922',C4:'#d31421'})[compound]
    c.fillStyle=print
    for (const x of [-524,1524,3572]) {
      c.beginPath(); c.moveTo(x,143);c.lineTo(x+37,95);c.lineTo(x+1064,95)
      c.lineTo(x+1026,143); c.closePath(); c.fill()
    }
    // Elongated cap and square terminals of the Pirelli sidewall wordmark.
    c.save(); c.translate(662,84); c.scale(1.21,.689)
    const fill = d => c.fill(new Path2D(d),'evenodd')
    fill('M0 0H578Q610 0 598 24Q593 34 576 34H49V100H0ZM49 11V24H539Q546 24 546 17Q546 11 539 11Z')
    fill('M76 43H122V100H76ZM146 43H229Q254 43 254 59Q254 70 237 74L259 100H204L189 78V100H146ZM189 53V67H199Q207 67 207 60Q207 53 199 53Z')
    fill('M270 43H353V54H313V66H349V76H313V89H356V100H270ZM373 43H416V89H451V100H373ZM463 43H506V89H541V100H463ZM551 43H597V100H551Z')
    c.restore()
    c.save(); c.translate(2677,83); c.scale(1.25,.699); c.transform(1,0,-.22,1,23,0)
    fill('M0 0H101Q124 0 124 24V38Q124 63 99 63H42V100H0ZM42 15V48H77Q85 48 85 40V23Q85 15 77 15Z')
    fill('M160 0H270V18L200 83H268V100H150V81L219 17H160ZM283 0H383V17H325V40H379V57H325V83H383V100H283Z')
    fill('M395 0H489Q516 0 516 23V37Q516 55 493 61L524 100H474L444 60H436V100H395ZM436 15V45H465Q474 45 474 37V23Q474 15 465 15Z')
    fill('M560 0H611Q642 0 642 24V76Q642 100 611 100H560Q530 100 530 76V24Q530 0 560 0ZM579 15Q571 15 571 24V76Q571 85 579 85H593Q601 85 601 76V24Q601 15 593 15Z')
    c.restore()
    c.font='bold 18px Arial'; c.fillText('™',3512,79); c.fillText('®',1396,79)
    // Light rubber pick-up also breaks up the edge of the coloured stencil.
    for(let i=0;i<2700;i++){
      c.fillStyle=i%3?'rgba(0,0,0,.31)':'rgba(124,122,118,.19)'
      c.fillRect(random()*w,67+random()*102,random()*5,.9+random()*1.45)
    }
    c.fillStyle='#49484a'; c.font='bold 14px Arial'
    c.fillText('RADIAL   /   TUBELESS',1825,91); c.fillText('P ZERO™',3752,92)
    c.fillStyle='#080809'; c.fillRect(2090,154,153,35)
    for(let x=2099;x<2237;x+=5){
      c.fillStyle='#bebcb4'; c.fillRect(x,158,random()*3+1,26)
    }
    c.fillStyle='#eec86d';c.beginPath();c.arc(3710,160,8,0,TAU);c.fill()
    for(let x=0;x<w;x+=128){
      c.fillStyle='#3d3c3e'; c.fillRect(x,39,2,7)
      c.fillStyle='#151518'; c.fillRect(x+3,39,2,9)
    }
  })
  const side=drawSide('C4')
  // Mould rings and radial knurling are in the rubber itself. Keep their
  // relief independent of the compound stencil and preserve the tread seed.
  const sideRelief=tex(2048,128,(c,w,h)=>{
    let state=752022
    const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296-.5)
    const pixels=c.createImageData(w,h)
    for(let y=0;y<h;y++){
      const band=Math.exp(-(((y-100)/9.3)**2))+.62*Math.exp(-(((y-17)/3.3)**2))
      let ring=0
      for(const p of [18,19.5,97,102,105,108,109.5,115.5]){
        const d=y-p
        if(Math.abs(d)<3)ring+=d*Math.exp(-d*d*.92)
      }
      for(let x=0;x<w;x++){
        const i=4*(y*w+x)
        const nx=.066*noise()+band*(.047*Math.sin(TAU*(x*348/w+.005*y))+.023*noise())
        const ny=.057*noise()+ring*.275+.015*band*Math.cos(TAU*(x*211/w+.021*y))
        pixels.data[i]=127.5*(1+nx)
        pixels.data[i+1]=127.5*(1+ny)
        pixels.data[i+2]=127.5*(1+Math.sqrt(1-nx*nx-ny*ny))
        pixels.data[i+3]=255
      }
    }
    c.putImageData(pixels,0,0)
  })
  sideRelief.colorSpace=T.NoColorSpace
  const tread = tex(2048,384,(c,w,h) => {
    const pixels=c.createImageData(w,h)
    for(let y=0;y<h;y++){
      const stripe=random()*4.4+1.74*Math.sin(y*.25)+1.6*Math.sin(y*.034)+1.65*Math.cos(1.66*y)
      for(let x=0;x<w;x++){
        const i=(y*w+x)*4, value=21.21+stripe+random()*11.2+2.3*Math.sin(x*.013+y*.009)+2.83*Math.sin(y*1.14+.6*Math.sin(x*.0125))
        pixels.data[i]=value;pixels.data[i+1]=value;pixels.data[i+2]=value+2;pixels.data[i+3]=255
      }
    }
    c.putImageData(pixels,0,0)
    for(let i=0;i<5000;i++){
      c.fillStyle=i%3?'rgba(8,8,10,.17)':'rgba(150,150,152,.07)'
      c.fillRect(random()*w,random()*h,8+random()*168,.4+random()*.56)
    }
    // Fine scuffing and collected rubber at the edges of the contact band.
    for(let k=0;k<9100;k++){
      let x=random()*w,y=h*random(),r=Math.pow(random(),2)
      if(y>h*.085&&y<h*.915&&r>.25)continue
      c.fillStyle=k%3===1?'rgba(89,83,81,.14)':'rgba(2,3,5,.22)'
      c.beginPath();c.ellipse(x,y,.22+5*r,.12+r*1.15,-.19+random()*.38,0,TAU);c.fill()
    }
    for(let i=0;i<5850;i++){
      const d=random(),y=h*(i%2?Math.pow(d,2.1):1-Math.pow(d,2.1))
      const x=random()*w
      const size=random()**2
      c.fillStyle=i%4===0?'rgba(159,142,115,.20)':i%4===1?'rgba(127,126,124,.123)':'rgba(5,4,5,.352)'
      c.beginPath();c.ellipse(x,y,.22+1.81*size,.17+.84*size,-.3+random()*.6,0,TAU);c.fill()
    }
    c.fillStyle='rgba(8,8,10,.33)';c.fillRect(0,h*.496,w,.97)
    c.fillStyle='rgba(135,131,130,.079)';c.fillRect(0,h*.493,w,.67)
  })
  // Fine tangential polishing marks run around the tread. Gloss is correlated
  // laterally but varies along the circumference as rubber is deposited.
  const gloss=tex(2048,384,(c,w,h)=>{
    const data=c.createImageData(w,h)
    for(let y=0;y<h;y++){
      const band=190+31*Math.pow(Math.abs(2*y/h-1),3.8)+12*(random()-.5)+5.6*Math.cos(y*.42)
      const phi=random()*TAU
      for(let x=0;x<w;x++){
        const i=(y*w+x)*4
        data.data[i]=data.data[i+2]=data.data[i+3]=255
        data.data[i+1]=band+9.4*Math.sin(x/w*TAU*6+phi)+8*Math.cos(x/w*TAU*3+y*.031)+14*(random()-.5)
      }
    }
    c.putImageData(data,0,0)
    for(let j=0;j<1470;j++){
      const x=random()*w,y=random()*h
      c.fillStyle=j%3?'rgba(0,120,0,.25)':'rgba(255,245,255,.26)'
      c.fillRect(x,y,7+random()*147,.47+random()*.78)
    }
  })
  gloss.colorSpace=T.NoColorSpace
  // Cooling drill pattern is shown only at the radial perimeter of the rotor.
  const vents = tex(512,128,(c,w,h) => {
    c.fillStyle='#656264';c.fillRect(0,0,w,h)
    for(let row=0;row<5;row++) for(let i=-1;i<=18;i++){
      const x=(i+.25+.5*(row%2))*w/18,y=17+23.5*row
      c.fillStyle='#9a9791';c.beginPath();c.arc(x,y+2,8,0,TAU);c.fill()
      c.fillStyle='#101013';c.beginPath();c.arc(x,y,8,0,TAU);c.fill()
    }
  })
  for(const map of [side,sideRelief,tread,vents,gloss]) {
    map.wrapS=T.RepeatWrapping;map.anisotropy=8;map.needsUpdate=true
  }
  return {side,sideRelief,tread,vents,drawSide,gloss}
}

export function buildWheels(K) {
  const {T,part,M,mesh,cyl,box,tube}=K
  const mix=T.MathUtils.lerp
  const maps=rubberMaps(K)
  const mat=(color,roughness,metalness,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...more})
  const side=new T.MeshPhysicalMaterial({color:0xfdfdfc,roughness:.438,metalness:.005,side:T.DoubleSide,
    map:maps.side,normalMap:maps.sideRelief,normalScale:new T.Vector2(.68,.68),specularIntensity:.739})
  const tread=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.604,metalness:.008,side:T.DoubleSide,
     map:maps.tread,roughnessMap:maps.gloss,bumpMap:maps.tread,bumpScale:.00176,specularIntensity:.636})
  side.name='P Zero sidewall';tread.name='P Zero tread'
  const compounds={C4:maps.side}
  K.setCompound=code=>{
    if(!['C2','C3','C4'].includes(code))return
    if(!compounds[code]){
      const m=maps.drawSide(code);m.wrapS=T.RepeatWrapping;m.needsUpdate=true;compounds[code]=m
    }
    side.map=compounds[code]
    K.compound=code
  }
  K.compound='C4'
  const vents=mat(0xffffff,.69,.18,{map:maps.vents})
  const lip=mat(0x2b2d36,.239,.67), shell=mat(0x26282d,.46,.48)
  const cover=mat(0x1b1c21,.342,.24), wheel=mat(0x34353b,.38,.58)
  const iron=mat(0x514f4e,.54,.39), alloy=mat(0x79716c,.38,.72)
  const hub=mat(0x262931,.32,.74), brass=mat(0xba8b47,.34,.78)
  const soot=mat(0x101012,.82,0), carbon=mat(0x1c1e23,.45,.23)
  const red=mat(0x871718,.32,.67)
  const marking=mat(0xacda03,.238,.086,{emissive:0x1a2300})
  cover.name='Wheel cover satin';marking.name='Wheel marker';lip.name='Rim bead';shell.name='Brake shell'
  const snapdragon=(c,w,h)=>{
    c.scale(w/256,h/256)
    c.fillStyle='#fcfdfa'
    c.fill(new Path2D('M91 13C131 10 150 36 139 64Q129 86 145 97C179 124 184 152 165 184Q193 171 199 144Q202 165 187 189Q214 174 223 141C232 107 216 82 195 60C217 77 236 107 237 137C239 145 238 153 236 163C270 75 184-11 91 13Z'))
    c.fill(new Path2D('M132 12C210 7 266 94 241 168C223 221 174 250 122 244C179 230 199 192 191 152C183 113 141 99 144 68Q151 25 132 12Z'))
    c.fillStyle='#ed1125'
    c.fill(new Path2D('M20 70C57 85 37 124 91 147C81 135 72 123 72 107C71 78 104 59 77 23C155 52 122 97 165 130C213 165 167 250 108 242C45 234 -4 166 20 70Z'))
    c.fill(new Path2D('M47 51C82 82 74 101 81 119C46 97 45 76 47 51Z'))
    c.fillStyle='#b20921'
    c.fill(new Path2D('M15 141Q31 202 95 205Q150 202 143 143Q191 236 115 242Q30 235 15 141Z'))
  }
  const cache=new Map()
  // Sweep section points [radius, axial offset] around the axle. Different
  // corners share the same local geometries, including concentric details.
  function turn(g,m,profile,n=64,uv='plain',start=0,span=TAU,stamp=0) {
    const key=[profile.flat().join(','),n,uv,start,span,stamp].join('|')
    let geo=cache.get(key)
    if(!geo){
      const p=[],t=[],idx=[],k=profile.length
      for(let i=0;i<=n;i++){
        const u=i/n,a=start+u*span
        for(let j=0;j<k;j++){
          const [r,z]=profile[j]
          p.push(r*Math.cos(a),r*Math.sin(a),z)
          if(uv==='outer'||uv==='inner') t.push(.25+(.25-u+stamp/TAU)*(uv==='outer'?1:-1),(r-.235)/.12)
          else if(uv==='vent') t.push(u*8,j/(k-1))
          else if(uv==='road') t.push(u,(z/profile[0][1]+1)*.5)
          else t.push(u,j/(k-1))
          if(i<n&&j<k-1){
            const a=i*k+j,b=a+k
            idx.push(a,a+1,b,b,a+1,b+1)
          }
        }
      }
      geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(t,2))
      geo.setIndex(idx);geo.computeVertexNormals()
      if(span===TAU){
        const normal=geo.attributes.normal, v=new T.Vector3()
        for(let j=0;j<k;j++){
          v.fromBufferAttribute(normal,j).add(new T.Vector3().fromBufferAttribute(normal,n*k+j)).normalize()
          normal.setXYZ(j,v.x,v.y,v.z);normal.setXYZ(n*k+j,v.x,v.y,v.z)
        }
      }
      cache.set(key,geo)
    }
    return mesh(g,geo,m)
  }

  for(const front of [true,false]) for(const s of [1,-1]){
    const code=(front?'F':'R')+(s>0?'R':'L')
    const location=(s>0?'右':'左')+(front?'前':'后')
    // The 2022 design fixes the bead-seat width and lip diameter. The rim
    // outer-face width and tyre bulge are reconstruction choices. Keep the
    // inboard rim origin within the packaging envelope without assuming any static camber.
    const x=front?-1.8:1.8,h=front?.16765:.21465
    const face=front?.178:.225,section=front?.187:.227
    const center=(front?.634:.547)+face
    const P=(u,v,w)=>[s*u,v,w]
    function node(cat,id,zh,en,d){
      const p=part(cat,id+code,location+zh,en+' '+code,[d[0],d[1],s*d[2]])
      const g=new T.Group()
      g.position.set(x,.36,s*center)
      if(s<0)g.rotation.y=Math.PI
      p.add(g)
      return g
    }
    const W=(...args)=>node('wheels',...args)
    const S=(...args)=>node('suspension',...args)
    const tire=W('tire','光头胎','P Zero slick',[0,.26,-.10])
    const shoulder=(front?.1525:.2025)
    // Rounded shoulders and recessed inner carcass; the bead sits behind the rim lip.
    const wall=[[.229,h-.013],[.231,h],[.238,h],[.241,h+.001],[.2453,h+.004],
      [.25,face-.002],[.258,mix(face,section,.21)],[.27,mix(face,section,.8)],
      [.281,section],[.297,section-.001],[.312,mix(section,shoulder,.13)],
      [.325,mix(section,shoulder,.31)],[.337,mix(section,shoulder,.55)],
      [.345,mix(section,shoulder,.69)],[.351,shoulder]]
    // Rotate only the stencil UVs. Keeping the carcass vertices on the
    // same radial stations as the tread closes the shoulder even at zoom.
    const stamp=front?(s>0?-.166:.261):(s>0?-.947:-.583)
    turn(tire,side,wall,224,'outer',0,TAU,stamp)
    turn(tire,side,wall.map(([r,z])=>[r,-z]).reverse(),224,'inner',0,TAU,stamp)
    const crown=[[.351,shoulder],[.3549,shoulder-.005],[.3575,shoulder-.011],[.35889,shoulder-.018],
      [.35961,shoulder-.033],[.35992,shoulder*.56],[.36,0]]
    turn(tire,tread,crown.concat(crown.slice(0,-1).reverse().map(([r,z])=>[r,-z ])),224,'road')
    turn(tire,soot,[[.229,-h+.013],[.249,-h+.019],[.284,-section+.019],[.309,-section+.022],[.335,-shoulder+.017],
      [.341,0],[.335,shoulder-.017],[.309,section-.022],[.284,section-.019],[.249,h-.019],[.229,h-.013]],48)
    const rim=W('rim','镁合金轮辋','Magnesium rim',[0,-.12,.16])
    const flange=h-.031
    turn(rim,wheel,[[.219,-h],[.216,-h+.018],[.213,-h+.055],[.210,h-.049],[.215,h-.03],[.222,h],
      [.229,h],[.2286,h-.027],[.221,h-.054],[.219,-h+.05],[.2286,-h+.024],[.229,-h],[.219,-h]],72)
    for(const sign of [1,-1]){
      const lipProfile=[[.219,h-.009],[.220,h+.003],[.224,face-.002],[.227,face],[.243,face],[.2453,face-.002],
        [.2453,h+.004],[.241,h+.001],[.238,h],[.229,h],[.228,h-.011],[.219,h-.009]].map(([r,z])=>[r,z*sign])
      turn(rim,lip,sign>0?lipProfile:lipProfile.reverse(),80)
    }
    band(rim,wheel,.034,.075,flange-.043,flange-.011)
    // Seven flange-bolt seats observed in the French GP profile views,
    // corroborated by the 2022 BBS factory report. The cover and rim
    // use one indexing angle so the bosses remain concentric on disassembly.
    const phase=front?.013:-.314
    const boltCount=7,seatR=.1775
    for(let i=0;i<boltCount;i++){
      const angle=phase+i*TAU/boltCount,arm=new T.Group()
      arm.rotation.z=angle;rim.add(arm)
      // Rounded Y branches meet the inner barrel. A web under each boss
      // locates the wheel cover next to the two branches of the spoke.
      link(arm,wheel,[.047,0,flange-.034],[.153,0,flange-.016],.045,.035)
      for(const sign of [-1,1]){
        link(arm,wheel,[.102,sign*.005,flange-.023],[.207,sign*.061,flange-.003],.028,.024)
      }
      link(arm,wheel,[.123,0,flange-.02],[seatR,0,flange+.007],.025,.021)
      cyl(arm,wheel,[seatR,0,h-.016],.0118,.028,'z',18)
      cyl(arm,hub,[seatR,0,h-.0025],.0082,.0016,'z',18)
      cyl(arm,soot,[seatR,0,h-.0015],.0039,.00087,'z',14)
      if(i===0){
        // Sensor mount on the back of a single spoke.
        box(arm,hub,[.137,0,flange-.034],[.035,.023,.018],.003)
        for(const r of [.127,.147])cyl(arm,alloy,[r,0,flange-.045],.0034,.005,'z',8)
      }
    }
    const shield=W('cover','气动轮盖','Wheel cover',[0,.025,.48])
    // The stepped cover has a large annular recess, leading into a smaller
    // central socket. Machine actual holes in the outer band with radial
    // cheeks around each hole; their shading changes with the viewpoint.
    const capFace=h+.0043,curve=.00422/.041**2
    const cup=(r,offset=0)=>capFace-curve*(r-.148)**2+offset
    const innerR=.154,outerR=.203
    // 14 sectors keep seven fasteners at equal spacing. A single larger
    // service aperture shares the same annular band halfway between two.
    const sectors=2*boltCount,segments=10,nCap=sectors*segments,da=TAU/sectors
    turn(shield,cover,[[.051,h-.042],[.051,h-.033],[.058,h-.028],[.071,h-.027],
      [.076,h-.025],[.081,h-.022],[.084,h-.018],[.086,h-.012],[.091,h-.008],
      [.096,h-.004],[.102,h-.0024],[.109,h-.0003],[.118,cup(.118)],[.131,cup(.131)],
      [.145,cup(.145)],[innerR,cup(innerR)]],nCap,'plain',phase-.5*da)
    turn(shield,cover,[[outerR,cup(outerR)],[.206,h-.0054],[.211,h-.0085],
      [.215,h-.012],[.217,h-.016],[.217,h-.0185],[.215,h-.0195],[.212,h-.0155],
      [.209,h-.012],[.206,h-.009],[outerR,cup(outerR,-.0034)]],nCap,'plain',phase-.5*da)
    turn(shield,shell,[[innerR,cup(innerR,-.0034)],[.126,cup(.126,-.0034)],[.106,h-.004],
      [.092,h-.012],[.082,h-.024],[.078,h-.027],[.073,h-.031],[.057,h-.032],
      [.054,h-.036],[.054,h-.042],[.051,h-.042]],nCap,'plain',phase-.5*da)
    for(let i=0;i<sectors;i++){
      const a=da*i+phase,valve=i===(front?1:13),open=valve||i%2===0
      const rr=valve?.01665:.0071,bevel=valve?.0018:.00103
      const X=seatR*Math.cos(a),Y=seatR*Math.sin(a)
      const arc=(r,j)=>new T.Vector2(r*Math.cos(a+da*(j/segments-.5)),r*Math.sin(a+da*(j/segments-.5)))
      const outside=[],hole=[],samples=valve?32:20
      for(let k=0;k<=segments;k++)outside.push(arc(outerR,k))
      for(let k=segments;k>=0;k--)outside.push(arc(innerR,k))
      if(open)for(let k=0;k<samples;k++){
        const t=-k/samples*TAU
        hole.push(new T.Vector2(X+(rr+bevel)*Math.cos(t),Y+(rr+bevel)*Math.sin(t)))
      }
      const ix=T.ShapeUtils.triangulateShape(outside,open?[hole]:[]).flat()
      for(const behind of [0,1]){
        const g=new T.BufferGeometry(),pos=[],uv=[],normal=[]
        for(const pt of [...outside,...hole]){
          const radius=pt.length()
          pos.push(pt.x,pt.y,cup(radius,-.0034*behind))
          uv.push(pt.x,pt.y)
          // Use the analytic normal across the triangulated hole rim.
          const slope=2*curve*(radius-.148)/radius
          const n=new T.Vector3(slope*pt.x,slope*pt.y,1).normalize()
          normal.push(...n.multiplyScalar(behind?-1:1).toArray())
        }
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
        g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        g.setIndex(behind?ix.slice().reverse():ix)
        mesh(shield,g,behind?shell:cover)
      }
      if(!open)continue
      const recess=(u,v)=>{
        const t=-u*TAU,r=rr+bevel*(v<.38?(1-v/.38)**2:v>.74?(1-(1-v)/.26)**2:0)
        const x=X+r*Math.cos(t),y=Y+r*Math.sin(t)
        return [x,y,cup(Math.hypot(x,y),-.0034*v)]
      }
      K.surf(shield,cover,samples,6,recess)
      if(valve){
        // Valve and cap stay on the rim as the sculpted cover is lifted.
        const stem=new T.Group()
        stem.rotation.z=a;rim.add(stem)
        link(stem,wheel,[.217,0,h-.043],[seatR,0,h-.028],.021,.017)
        cyl(stem,soot,[seatR,0,h-.0236],.0112,.0192,'z',20)
        cyl(stem,alloy,[seatR,0,h-.0137],.0065,.005,'z',6)
        cyl(stem,hub,[seatR,0,h-.0087],.0056,.009,'z',18)
        for(const j of [0,1,2])cyl(stem,lip,[seatR,0,h-.011+j*.0021],.00596,.00079,'z',18)
      }else{
        const f=cup(seatR)
        cyl(shield,hub,[X,Y,f-.00289],.00677,.00195,'z',18)
        cyl(shield,lip,[X,Y,f-.0019],.00512,.00189,'z',16)
        cyl(shield,soot,[X,Y,f-.00088],.00273,.00039,'z',6)
      }
    }
    band(shield,lip,.216,.219,h-.016,h-.008,140)
    turn(shield,lip,[[.218,h-.009],[.221,h-.010],[.224,h-.006],[.226,h-.002],[.227,h-.0004],[.229,h-.0001],[.23,h-.0005]],144)
    band(shield,hub,.051,.056,h-.044,h-.037,96)
    turn(shield,marking,[[.0861,h-.0115],[.089,h-.009],[.091,h-.00746],
      [.095,h-.004],[.097,h-.00299]],132)
    turn(shield,hub,[[.098,h-.0023],[.0995,h-.0021]],120)
    turn(shield,soot,[[.080,h-.023],[.079,h-.029],[.072,h-.037],[.049,h-.037],[.048,h-.046]],96)
    const nut=W('nut','中心锁紧螺母','Centre lock',[0,.035,.68])
    band(nut,hub,.024,.048,h-.061,h-.039,60)
    band(nut,s>0?red:brass,.024,.039,h-.041,h-.028,32)
    band(nut,lip,.021,.025,h-.044,h-.014,32)
    turn(nut,hub,[[.039,h-.026],[.038,h-.023],[.033,h-.014],[.031,h-.011],
      [.025,h-.009],[.02,h-.009],[.019,h-.012],[.019,h-.029]],72)
    for(let i=0;i<12;i++){
      const a=TAU*i/12
      box(nut,s>0?red:brass,[.039*Math.cos(a),.039*Math.sin(a),h-.034],[.006,.010,.015]).rotation.z=a
    }
    // The retaining collar and the central release pin stay with the
    // single captive nut. Narrow bevels catch light around the recess.
    turn(nut,s>0?red:brass,[[.0185,h-.014],[.0185,h-.0091],[.0205,h-.0071],
      [.0241,h-.0076],[.0258,h-.0093],[.0258,h-.014]],72)
    turn(nut,M.silver,[[.0088,h-.014],[.0088,h-.0049],[.0124,h-.0042],
      [.0168,h-.0053],[.0188,h-.0079],[.0188,h-.015]],64)
    cyl(nut,alloy,[0,0,h-.015],.0181,.012,'z',36)
    cyl(nut,marking,[0,0,h-.00425],.0117,.0032,'z',28)
    cyl(nut,hub,[0,0,h-.00249],.0047,.00074,'z',6)
    for(const a of [0,Math.PI]){
      box(nut,lip,[.0302*Math.cos(a),0,h-.0105],[.0108,.0089,.0058],.00095)
      cyl(nut,M.titanium,[.0302*Math.cos(a),0,h-.0076],.0023,.001,'z',10)
    }
    const R=front?.165:.14,rotorZ=-h+.091
    const rotor=S('disc','碳制动盘','Carbon brake disc',[0,.04,.30])
    const rot=rotorZ
    band(rotor,iron,.088,R-.001,rot-.016,rot+.016,64)
    turn(rotor,vents,[[R,rot+.0158],[R,rot-.0158]],96,'vent')
    band(rotor,alloy,.052,.09,rot-.014,rot+.014)
    for(let i=0;i<14;i++){
      const a=TAU*i/14,pt=[.082*Math.cos(a),.082*Math.sin(a),rot+.014]
      cyl(rotor,brass,pt,.0067,.006,'z',10)
      cyl(rotor,hub,[pt[0],pt[1],rot+.017],.0037,.002,'z',6)
    }
    for(const z of [rot-.016,rot+.016])
      for(const r of [.099,R-.014,R-.006]) turn(rotor,hub,[[r,z+.00015],[r+.001,z+.00015]],56)
    const cal=S('caliper','制动卡钳','Brake caliper',[front?.23:-.23,-.04,.15])
    const calBase=new T.Group()
    calBase.rotation.z=(front=== (s>0)?0:Math.PI); cal.add(calBase)
    for(const f of [-1,1]){
      const pad=rot+f*.023,metal=rot+f*.041
      for(const [m,ri,ro,z,d] of [[soot,R-.05,R-.004,pad,.012],[alloy,R-.052,R+.014,metal,.024]]){
        const a=z-d/2,b=z+d/2
        turn(calBase,m,[[ri,a],[ri,b],[ro-.008,b],[ro,b-.005],[ro,a+.005],[ro-.008,a],[ri,a]],18,'plain',-.52,1.04)
        for(const angle of [-.52,.52]) box(calBase,m,[(ri+ro)*.5*Math.cos(angle),(ri+ro)*.5*Math.sin(angle),z],[ro-ri,.003,d]).rotation.z=angle
      }
      for(let i=-1;i<=1;i++){
        const a=i*.32,r=R-.024
        cyl(calBase,lip,[r*Math.cos(a),r*Math.sin(a),metal+f*.012],.018,.009,'z',18)
        cyl(calBase,alloy,[r*Math.cos(a),r*Math.sin(a),metal+f*.016],.013,.006,'z',16)
      }
    }
    for(const a of [-.43,0,.43]) {
      const p=[(R+.009)*Math.cos(a),(R+.009)*Math.sin(a),rot]
      box(calBase,alloy,p,[.016,.022,.087],.004).rotation.z=a
    }
    const axle=S('upright','立柱与轮轴','Upright and axle',[0,.14,.01])
    const joint=-h+.008
    cyl(axle,hub,[0,0,(joint+h-.04)*.5],.033,h-.04-joint,'z',32)
    band(axle,lip,.031,.07,joint-.002,rot+.01)
    band(axle,alloy,.019,.022,h-.06,h-.009)
    cyl(axle,soot,[0,0,h-.041],.019,.002,'z',32)
    for (const dy of [-.116,.119]) {
      for(const dx of [-.032,.032]) link(axle,alloy,[dx,0,joint+.025],[0,dy,joint],.051,.032)
      cyl(axle,hub,[0,dy,joint],.023,.036,'z',20)
      cyl(axle,brass,[0,dy,joint-.02],.012,.009,'z',12)
    }
    for(const dy of [-.052,.052])link(axle,alloy,[0,0,joint+.02],P(front?.11:-.095,dy,rot-.047),.038,.028)
    const duct=S('duct','制动鼓与冷却风道','Brake drum and scoop',[0,-.26,.08])
    const edge=rot+.067
    turn(duct,carbon,[[.047,joint-.01],[.119,joint-.01],[.19,joint-.01],[.202,joint-.005],[.205,joint+.015],
      [.205,edge-.009],[.2,edge],[.06,edge],[.059,edge-.004],[.195,edge-.005],
      [.2,edge-.013],[.2,joint+.013],[.192,joint-.005],[.05,joint-.005],[.047,joint-.01]],56)
    for(const dz of [.014,.034,.054])band(duct,shell,.2045,.206,joint+dz,joint+dz+.005,56)
    // D-shaped intake: the raised rim rolls back into a short recessed throat.
    const intake=[[-.046,.012],[-.044,.065],[-.025,.081],[.009,.083],[.012,-.063],
      [-.009,-.062],[-.028,-.043],[-.046,.012]]
    const intakeSection=new T.CatmullRomCurve3(intake.slice(0,-1).map(([a,b])=>new T.Vector3(a,b,0)),true)
    const mouth=(u,t)=>{
      const q=intakeSection.getPoint(u)
      return P(-.186+.179*t, q.y*(1-t*.26)+.051-.063*t,joint-.016+q.x*(1-.37*t))
    }
    K.surf(duct,M.carbon,26,5,(u,v)=>mouth(u,v))
    K.surf(duct,soot,26,2,(u,v)=>{
      const [X,Y,Z]=mouth(u,.13)
      return [X,v*Y+(1-v)*.043,v*Z+(1-v)*(joint-.029)]
    })
    tube(duct,lip,Array.from({length:22},(_,j)=>mouth(j/21,0)),.003,28,6)
    for(let i=0;i<4;i++){
      const y=.023+i*.023
      tube(duct,carbon,[P(-.175,y,joint-.056),P(-.175,y,joint-.008)],.002,1,6)
    }
    // Deflector's top wing curves around the inboard portion of the front tyre.
    // The supporting plate is inboard of the sidewall, with no overlap.
    const deflector=S('deflector',front?'轮上导流翼':'轮导流片',front?'Over-wheel winglet':'Rear drum deflector',
      front?[-.095,.37,.11]:[.125,.28,.1])
    if(front){
      // One continuous swept blade, with its inner edge rolled around
      // the tyre and a narrow polished strip on the forward radius.
      const sweep=[
       [0,-.301,-.119,-.196,.075],[.09,-.354,-.05,-.206,.109],
       [.226,-.354,.085,-.208,.161],[.395,-.28,.177,-.203,.179],
       [.526,-.215,.27,-.197,.202],[.614,-.163,.325,-.191,.209],
       [.709,-.127,.374,-.189,.204],[.779,-.102,.396,-.181,.187],
       [.854,-.085,.41,-.156,.167],[.926,-.071,.415,-.121,.148],
       [1,-.055,.418,-.069,.125]]
      const arc=(u,v,d=0)=>{
        let [x,y,z,w]=K.row(sweep,u)
        const xx=x+w*v
        const k=T.MathUtils.smoothstep(u,.687,.946)
        const yy=y+(.027-.011*T.MathUtils.smoothstep(u,.2,.58))*(1-k)*v+.011*Math.sin(Math.PI*v)*k-.017*v*v*k-.008*k
        return P(xx,yy+d*k,z-(.024-.015*k)*Math.sin(Math.PI*v)-d*(1-k))
      }
      for(const d of [0,-.0045])K.surf(deflector,M.carbon,72,25,(u,v)=>arc(u,v,d))
      for(const edge of [0,1]){
        K.surf(deflector,lip,68,4,(u,v)=>arc(u,edge,-.0045*v))
        K.surf(deflector,lip,26,3,(u,v)=>arc(edge,u,-.0045*v))
      }
      tube(deflector,M.silver,Array.from({length:64},(_,i)=>arc(i/63,0,-.0016)),.00215,78,8)
      K.surf(deflector,M.white,68,2,(u,v)=>arc(.066+.93*u,.012+.017*v,.00085))
      // The mark is seen on the inboard face, just before the blade curls
      // over the tyre. Use the actual skin coordinates, not a flat sprite.
      K.decal(deflector,snapdragon,(u,v)=>{
        const w=s>0?1-u:u
        const a=.577+.257*v
        const [x,y,z,b]=K.row(sweep,a)
        const target=-.081+.132*w-.017*(1-v)
        const p=arc(a,T.MathUtils.clamp((target-x)/b,.014,.998),.0019)
        return p
      },512,512,41,36)
      tube(deflector,lip,Array.from({length:47},(_,i)=>arc(.48+.52*i/46,1,-.001)),.0017,52,7)
      // The support returns to the drum inside the bead diameter. Give
      // the sidewall clearance as it swells out between bead and tread.
      K.surf(deflector,M.carbon,54,22,(u,v)=>{
        const [x,y,z]=arc(.743*u,1,-.001)
        const a=-.68+u*2.095
        const xx=mix(x,-s*.158*Math.cos(a),v),yy=mix(y,.176*Math.sin(a),v)
        const r=Math.hypot(xx,yy)
        const ease=T.MathUtils.smoothstep(r,.183,.253)*(1-T.MathUtils.smoothstep(r,.305,.389))
        return [xx,yy,mix(z,-h-.001,v)-.0189*ease*4*v*(1-v)]
      })
      const fin=(u,v)=>{
        const a=mix(-1.01,.975,u),r=.258-.071*v
        return P(-r*Math.cos(a),r*Math.sin(a),-h-.021-(section-h)*(1-v))
      }
      K.surf(deflector,M.carbon,34,5,fin)
      K.surf(deflector,M.carbon,34,7,(u,v)=>{
        const [x,y,z]=fin(u,1)
        const ratio=1-.009/.187*Math.sin(v*Math.PI*.5)
        return [x*ratio,y*ratio,z+.020*v*(.31+.69*v)]
      })
      for(const u of [.17,.28,.456,.557]){
        const p=arc(u,.75,-.005)
        tube(deflector,shell,[p,fin(u+.085,.18)],.0032,10,8)
      }
    }else{
      K.surf(deflector,M.carbon,16,4,(u,v)=>{
        const a=.4+u*2.38
        return P(.234*Math.cos(a),.23*Math.sin(a),-h-.016-.032*v+.009*u)
      })
      K.surf(deflector,carbon,16,4,(u,v)=>{
        const a=.4+u*2.38,r=.234-.05*v
        return P(r*Math.cos(a),r*Math.sin(a),mix(-h-.016+.009*u,-h-.001,v))
      })
    }
    // Chassis pickups are expressed in the car frame so changing the tyre
    // width will not move the mounting points at the tub or transmission.
    const pickup=(X,Y,Z)=>P(X-x,Y-.36,Z-center)
    const upper=S('upper','上叉臂','Upper wishbone',[0,.22,-.08])
    const lower=S('lower','下叉臂','Lower wishbone',[0,-.15,-.04])
    const top=P(0,.119,joint),base=P(0,-.116,joint)
    const inU=front?[pickup(-1.99,.466,.121),pickup(-1.335,.455,.181)]:
      [pickup(1.374,.463,.126),pickup(1.915,.416,.084)]
    const inL=front?[pickup(-1.984,.321,.1),pickup(-1.345,.292,.147)]:
      [pickup(1.364,.261,.122),pickup(1.954,.27,.086)]
    // Streamlined suspension shrouds. Mirror the chord as well as the
    // axle frame: both rounded leading edges must face the nose in world
    // space. The more gradual taper is always at the trailing edge.
    const stations=[
      [0,.408],[.024,.754],[.065,.918],[.138,1],[.43,.975],
      [.736,.916],[.9,.83],[.96,.681],[.986,.528],[1,.398]]
    const jointed=(g,inside,outside,w,t)=>{
      const a=new T.Vector3(...inside),b=new T.Vector3(...outside)
      const span=b.clone().sub(a).normalize()
      const chord=new T.Vector3(0,1,0).cross(span).normalize()
      if(chord.x*s<0)chord.negate()
      const vertical=span.clone().cross(chord).normalize()
      const sample=(u,theta,d=0)=>{
        const q=K.row(stations,u)[0],dx=Math.cos(theta)
        return a.clone().lerp(b,u).addScaledVector(chord,(w*.5*q+d)*dx)
          .addScaledVector(vertical,(t*(.5-.21*dx)*q+d)*Math.sin(theta)).toArray()
      }
      const rows=[0,.012,.024,.044,.065,.094,.138,.27,.43,.58,.736,.84,.9,.94,.96,.986,1]
      const skin=K.surf(g,M.carbon,rows.length-1,26,(u,v)=>sample(rows[Math.round(u*(rows.length-1))],-v*TAU))
      // Match normals across the UV seam, leaving two texture coordinates.
      const n=skin.geometry.attributes.normal
      for(let i=0;i<rows.length;i++){
        const j=i*27
        const normal=new T.Vector3().fromBufferAttribute(n,j).add(new T.Vector3().fromBufferAttribute(n,j+26)).normalize()
        n.setXYZ(j,normal.x,normal.y,normal.z)
        n.setXYZ(j+26,normal.x,normal.y,normal.z)
      }
      for(const k of [0,1]){
        const p=k?outside:inside
        const collar=k?.961:.079
        K.surf(g,lip,2,26,(u,v)=>sample(collar+(u-.5)*.0037,-v*TAU,.00038))
        K.surf(g,hub,26,1,(u,v)=>{
          const q=sample(k,u*TAU)
          return q.map((x,j)=>mix(x,p[j],v))
        })
      }
      cyl(g,lip,inside,.016,.026,'y',16)
      tube(g,alloy,[b,b.clone().lerp(a,.064)],.0087,1,14)
      return sample
    }
    for(let i=0;i<2;i++){
      const shroud=jointed(upper,inU[i],top,i?.069:.081,.028)
      jointed(lower,inL[i],base,i?.064:.06,.024)
      if(front&&i===0){
        // Keep the letter baseline level against the same surface that
        // carries it on both wishbones, including the slight taper.
        K.decal(upper,K.label('#WeRaceAsOne','#f1eee7','bold 146px Arial'),(u,v)=>
          shroud(.243+.453*(s>0?u:1-u),s*(2.986-.867*v),.00053),896,110,46,13)
      }
    }
    const rod=S('rod',front?'悬挂推杆':'悬挂拉杆',front?'Push-rod':'Pull-rod',
      [-.12,.11,-.15])
    jointed(rod,front?pickup(-1.611,.515,.142):pickup(1.567,.25,.11),front?base:top,.048,.021)
    const tie=S('tie',front?'转向拉杆':'前束控制杆',front?'Steering link':'Toe link',[.15,.02,-.14])
    const tieEnd=P(front?-.104:.105,front?.061:-.043,joint)
    link(axle,alloy,[0,0,joint],tieEnd,.04,.023)
    jointed(tie,front?pickup(-1.95,.423,.139):pickup(1.943,.326,.092),tieEnd,.038,.016)
    if(!front){
      const drive=S('drive','驱动半轴','Drive shaft',[.17,-.075,-.02])
      const inner=.112-center
      cyl(drive,lip,[0,0,(inner+joint)*.5],.019,joint-inner,'z',22)
      for(const [z,dir] of [[inner,1],[joint,-1]]){
        cyl(drive,alloy,[0,0,z+.022*dir],.039,.044,'z',24)
        for(let j=0;j<4;j++)cyl(drive,carbon,[0,0,z+(.049+j*.009)*dir],.037-j*.004,.007,'z',18)
        cyl(drive,lip,[0,0,z+.084*dir],.022,.006,'z',16)
      }
    }
  }
  function band(g,m,r1,r2,z1,z2,n=48) {
    const f=Math.min((r2-r1)*.21,Math.abs(z2-z1)*.18,.002)
    return turn(g,m,[[r1,z1+f],[r1,z2-f],[r1+f,z2],[r2-f,z2],[r2,z2-f],[r2,z1+f],[r2-f,z1],[r1+f,z1],[r1,z1+f]],n)
  }
  // Foil-shaped suspension shrouds. Position the chord in the local XZ plane.
  function link(g,m,a,b,width,thick) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const axis=end.clone().sub(start).normalize()
    const up=new T.Vector3(0,1,0)
    const chord=up.clone().cross(axis).normalize()
    if(chord.x<0)chord.negate()
    up.copy(axis).cross(chord).normalize()
    const p=[],uv=[],ix=[]
    const steps=[0,.035,.12,.75,.96,1],n=12
    steps.forEach((u,i)=>{
      const scale=[.45,.82,1,.9,.7,.42][i]
      for(let j=0;j<n;j++){
        const t=j*TAU/n,cos=Math.cos(t)
        const pt=start.clone().lerp(end,u)
        pt.addScaledVector(chord,width*cos*.5*scale)
        pt.addScaledVector(up,thick*Math.sin(t)*(.5-.21*cos)*scale)
        p.push(...pt.toArray());uv.push(u,j/n)
        if(i>0){
          const x=i*n+j,y=i*n+(j+1)%n
          ix.push(x-n,y-n,x,x,y-n,y)
        }
      }
    })
    for(let i=2;i<n;i++)ix.push(0,i,i-1,n*5,n*5+i-1,n*5+i)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(ix);geo.computeVertexNormals()
    return mesh(g,geo,m)
  }
}
