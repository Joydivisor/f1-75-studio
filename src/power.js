// Functional cutaway for the 2022 car. All exterior casings, pipe routes
// and internal layouts below are illustrative, not factory CAD.
// FIA 2022 Technical Regulations.
export function buildPower(K) {
  const {T, M, part, mesh, mat, box, cyl, tube, surf, row} = K;
  const pi=Math.PI, tau=2*pi, mix=(a,b,t)=>a+(b-a)*t;
  const alloy=mat(0x8f9498,.38,.72), cast=mat(0x656970,.46,.63);
  const hot=mat(0x946955,.37,.73), weld=mat(0xc6a487,.35,.68);
  const copper=mat(0xb86c3e,.29,.69);
  const orange=mat(0xf4640b,.4,.09), blue=mat(0x246a98,.28,.44);
  const steel=mat(0x474a53,.35,.72);
  const P=(id,zh,en,d)=>part('power','power'+id,zh,en,d);
  const mount=(g,x,y,z,rx=0,rz=0)=>{
    const p=new T.Group();
    p.position.set(x,y,z);p.rotation.set(rx,0,rz);g.add(p);return p;
  };
  function fastener(g,x,y,z,axis='y',r=.005,s=1) {
    const a=[x,y,z], k={x:0,y:1,z:2}[axis];
    cyl(g,steel,a,r*1.35,r*.48,axis,10);
    a[k]+=s*r*.4;
    cyl(g,M.silver,a,r,r*.8,axis,6);
  }
  function collar(g,m,a,b,r,segments=18) {
    const p=new T.Vector3(...a), q=new T.Vector3(...b);
    const c=cyl(g,m,p.clone().lerp(q,.5).toArray(),r,p.distanceTo(q),'y',segments);
    c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());
    return c;
  }
  function pipe(g,m,points,r,loops=[],ringMat=alloy,n=28,sides=10) {
    tube(g,m,points,r,n,sides);
    if(!loops.length)return;
    const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
    for(const t of loops) {
      const p=curve.getPoint(t),d=curve.getTangent(t).multiplyScalar(Math.min(.005,r*.19));
      collar(g,ringMat,p.clone().sub(d).toArray(),p.add(d).toArray(),r*1.095,14);
    }
  }
  function casework(g,m,data,n=42,k=28) {
    const shape=a=>Math.sign(a)*Math.pow(Math.abs(a),.46);
    function at(x,v,t=1) {
      const [y,h,w]=row(data,x);
      return [x,y+h*t*shape(Math.cos(v*tau)),w*t*shape(Math.sin(v*tau))];
    }
    surf(g,m,n,k,(u,v)=>at(mix(data[0][0],data.at(-1)[0],u),v));
    for(const x of [data[0][0],data.at(-1)[0]])
      surf(g,m,k,1,(v,t)=>at(x,v,t));
    return at;
  }
  function warning(g,x,y,z,size) {
    const a=mount(g,x,y,z);
    // Raised voltage warning badge with a triangular ground and bolt.
    for(const [material,h,scale] of [[M.black,0,1],[M.yellow,.0004,.85]]){
      const shape=new T.Shape([new T.Vector2(0,1),new T.Vector2(-.9,-.56),new T.Vector2(.9,-.56)]);
      const o=mesh(a,new T.ShapeGeometry(shape),material);
      o.rotation.x=-pi/2;o.position.y=h;o.scale.setScalar(size*scale);
    }
    const path=[[.08,.58],[-.25,-.02],[.012,.05],[-.085,-.35],[.24,.18],[.019,.124]];
    const bolt=mesh(a,new T.ShapeGeometry(new T.Shape(path.map(v=>new T.Vector2(...v)))),M.black);
    bolt.rotation.x=-pi/2;bolt.position.y=.0008;bolt.scale.setScalar(size);
  }

  const block=P('Block','V6 曲轴箱与活塞','V6 crankcase & pistons',[0,0,0]);
  const lower=casework(block,cast,[[.323,.193,.071,.112],[.363,.195,.079,.128],
    [.54,.192,.076,.124],[.794,.195,.079,.121],[.873,.202,.075,.102]]);
  box(block,steel,[.587,.122,0],[.512,.025,.191],.008);
  for (const x of [.34,.424,.555,.688,.82,.856]) {
    tube(block,alloy,Array.from({length:33},(_,j)=>lower(x,j/32,1.005)),.0046,34,6);
    for(const s of [-1,1])fastener(block,x,.191,.123*s,'z',.006,s);
  }
  for(const x of [.323,.877]) {
    cyl(block,steel,[x,.18,0],.066,.014,'x');
    cyl(block,alloy,[x,.18,0],.043,.021,'x');
    for(let j=0;j<8;j++)fastener(block,x+(x>.5?.009:-.009),.18+.053*Math.sin(j*pi/4),
      .053*Math.cos(j*pi/4),'x',.004,x>.5?1:-1);
  }
  // Each deck has three actual bores, so the pistons remain on the
  // crankcase when the V is opened. Separate covers show the four valves.
  function banks(s) {
    const id=s>0?'R':'L',name=s>0?'右':'左',en=s>0?'Right':'Left';
    const bank=P('Bank'+id,name+'列气缸体',en+' cylinder bank',[0,.083,s*.204]);
    const head=P('Head'+id,name+'列气缸盖与配气机构',en+' cylinder head',[0,.294,s*.355]);
    const deck=mount(bank,.59+s*.008,.155,0,s*pi/4);
    const pistons=mount(block,.59+s*.008,.155,0,s*pi/4);
    const cover=mount(head,.59+s*.008,.155,0,s*pi/4);
    const outline=new T.Shape();
    outline.moveTo(-.207,-.052);outline.lineTo(.207,-.052);outline.lineTo(.222,-.033);
    outline.lineTo(.222,.04);outline.lineTo(.207,.059);outline.lineTo(-.207,.059);
    outline.lineTo(-.222,.04);outline.lineTo(-.222,-.033);outline.closePath();
    for (const x of [-.137,0,.137]) {
      const hole=new T.Path();hole.absarc(x,0,.04,0,tau,true);outline.holes.push(hole);
    }
    for(const [y,d,m] of [[.098,.112,cast],[.21,.005,alloy],[.215,.002,M.black]]) {
      const layer=mesh(deck,new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:false,curveSegments:18}),m);
      layer.rotation.x=-pi/2;layer.position.y=y;
    }
    for(let j=0;j<3;j++) {
      const x=(j-1)*.137, h=.165+.039*(.5+.5*Math.cos(j*tau/3+s*pi/4));
      cyl(pistons,alloy,[x,h-.016,0],.0396,.032,'y',32);
      for(const dh of [.006,.01,.016])cyl(pistons,steel,[x,h-dh,0],.03985,.0017,'y',32);
      cyl(pistons,cast,[x,h+.0001,0],.026,.0005,'y',24);
      tube(pistons,steel,[[x,.067,0],[x,h-.027,0]],.011,2,10);
      cyl(cover,steel,[x,.216,0],.04,.003,'y',32);
      for (const a of [-1,1])for(const b of [-1,1]) {
        cyl(cover,alloy,[x+.016*a,.2146,.016*b],b===s?.012:.014,.002,'y',18);
        cyl(cover,cast,[x+.016*a,.2136,.016*b],.007,.001,'y',14);
      }
      cyl(cover,M.silver,[x,.213,0],.004,.008,'y',10);
      cyl(cover,M.rubber,[x,.292,0],.013,.043,'y',18);
      cyl(cover,M.red,[x,.312,0],.011,.009,'y',16);
      tube(cover,M.black,[[x,.316,0],[x+.012,.321,-.014*s],[x+.018,.313,-.044*s],
        [x+.029,.3,-.055*s]],.003,12,6);
      for(const sign of [-1,1]) {
        box(deck,alloy,[x+sign*.049,.16,0],[.009,.104,.124],.002);
        fastener(cover,x+sign*.05,.286,.041,'y',.005);
        fastener(cover,x+sign*.05,.286,-.041,'y',.005);
      }
    }
    box(cover,alloy,[0,.236,0],[.45,.038,.125],.007);
    box(cover,M.carbon,[0,.268,0],[.44,.036,.117],.012);
    for (const a of [-1,1]) {
      cyl(cover,steel,[0,.275,.028*a],.019,.447,'x',18);
      cyl(cover,alloy,[0,.291,.028*a],.004,.433,'x',10);
      cyl(cover,copper,[0,.278,.061*a],.005,.425,'x',12);
      for(const end of [-1,1])cyl(cover,cast,[end*.223,.275,.028*a],.016,.009,'x',16);
    }
    const exhaust=P('Exhaust'+id,name+'排气歧管',en+' exhaust manifold',
      [.15,-.046,.54*s]);
    for(let j=0;j<3;j++) {
      const x=.453+j*.137+s*.008;
      const z=.296+.046*(2-j), y=.245+j*.043;
      const routes=[[x,.291,.211],[x,.28,.26],[x+.036,y+.012,z-.026],[x+.107,y,z],
        [.864+j*.035,y+.005,z-.02],[1.006,.292+.033*j,.261-.006*j],[1.073,.34,.196]];
      const pts=routes.map(([a,b,c])=>[a,b,s*c]);
      pipe(exhaust,hot,pts,.0202,[.032,.19,.42,.64,.78,.914],weld,40,14);
      collar(exhaust,alloy,pts[0],pts[1].map((v,i)=>mix(pts[0][i],v,.19)),.027,22);
    }
    pipe(exhaust,hot,[[1.051,.336,s*.215],[1.095,.348,s*.179],[1.149,.383,s*.132],
      [1.161,.425,s*.076]],.034,[.18,.72],weld,24,16);
    return head;
  }
  const leftHead=banks(-1), rightHead=banks(1);
  const plenum=P('Plenum','进气管与稳压箱','Intake duct & plenum',[-.13,.62,0]);
  const trunk=casework(plenum,M.carbon,[[.366,.441,.041,.071],[.413,.451,.058,.102],
    [.6,.46,.066,.105],[.757,.453,.056,.098],[.818,.433,.035,.069]]);
  for(const x of [.386,.557,.786])tube(plenum,steel,Array.from({length:33},(_,i)=>trunk(x,i/32,1.01)),.004,36,8);
  for(const s of [-1,1])for(const x of [.453,.59,.727]){
    pipe(plenum,alloy,[[x,.438,s*.074],[x,.418,s*.099],[x+s*.008,.386,s*.123],
      [x+s*.008,.371,s*.146]],.025,[.18,.86],steel,13,12);
  }
  // Centre the flared carbon duct in the upper inlet. Its first ring sits
  // just inside the red shroud. The mouth stays hollow in the cutaway view.
  const intake=new T.CatmullRomCurve3([[.071,.939,0],[.106,.939,0],[.165,.917,0],
    [.276,.781,0],[.46,.672,0],[.638,.624,0],[.767,.574,0],
    [.839,.486,0],[.865,.425,0],[.90,.425,0]].map(p=>new T.Vector3(...p)));
  function duct(u,v,offset=0){
    const point=intake.getPoint(u),axis=intake.getTangent(u);
    const flare=1-T.MathUtils.smoothstep(u,.06,.285);
    const y=(.046+.011*flare+offset)*Math.cos(tau*v);
    const z=(.046+.016*flare+offset)*(1-.22*flare*Math.cos(tau*v))*Math.sin(tau*v);
    return [point.x-y*axis.y,point.y+y*axis.x,z];
  }
  surf(plenum,M.carbon,72,32,(u,v)=>duct(u,1-v));
  surf(plenum,M.void,72,32,(u,v)=>duct(u,v,-.0024));
  surf(plenum,cast,36,2,(v,t)=>duct(0,v,-.0024*t));
  for(const u of [.006,.088,.297,.621,.81,.958]){
    surf(plenum,u<.01?alloy:steel,3,32,(t,v)=>duct(u+.011*t,v,.0014));
    tube(plenum,u<.01?alloy:cast,Array.from({length:37},(_,j)=>duct(u,j/36,.0014)),.0014,36,6);
  }
  pipe(plenum,cast,[[.936,.482,.025],[.867,.502,.084],[.807,.479,.091],[.76,.458,.074]],.025,[.15,.8],alloy);

  const turbo=P('Turbo','涡轮增压器','Turbocharger',[.382,.37,0]);
  for(const [x,r,m,s] of [[.926,.085,alloy,-1],[1.155,.081,hot,1]]) {
    const scroll=(t,v)=>{
      const a=(t-.19)*tau*s,b=v*tau,w=.015+.025*t;
      return [x+w*Math.cos(b),.425+(r*.76+.014*t+w*Math.sin(b))*Math.sin(a),
        (r*.76+.014*t+w*Math.sin(b))*Math.cos(a)];
    };
    surf(turbo,m,74,18,scroll);
    surf(turbo,m,18,2,(v,p)=>{const a=scroll(1,v),b=scroll(1,v+.5);return a.map((d,j)=>mix(d,b[j],p*.5));});
    cyl(turbo,steel,[x,.425,0],r*.75,.042,'x',40);
    for(let j=0;j<13;j++) {
      surf(turbo,j%2?alloy:cast,7,3,(u,v)=>{
        const a=(j+.54*u+.24*v)*tau/13,rr=.011+.033*u;
        return [x+s*(.023+.013*v+.012*(1-u)),.425+rr*Math.sin(a),rr*Math.cos(a)];
      });
    }
    cyl(turbo,alloy,[x+s*.034,.425,0],.013,.022,'x',18);
    cyl(turbo,M.gold,[x+s*.047,.425,0],.008,.009,'x',6);
    for(let j=0;j<9;j++)fastener(turbo,x+s*.023,.425+.051*Math.sin(j*tau/9),.051*Math.cos(j*tau/9),'x',.003,s);
  }
  cyl(turbo,M.silver,[1.04,.425,0],.013,.234,'x',24);
  const H=P('H','热能电机 MGU-H','MGU-H',[.082,.27,-.407]);
  const kinetic=P('K','动能电机 MGU-K','MGU-K',[-.128,-.193,-.362]);
  function electric(g,x,y,z,r,l) {
    const e=mount(g,x,y,z);
    cyl(e,steel,[0,0,0],r,l,'x',36);
    for(let i=0;i<12;i++)cyl(e,i===3||i===8?copper:cast,[(i/11-.5)*l*.85,0,0],r*1.042,.003,'x',24);
    for (const s of [-1,1]) {
      cyl(e,alloy,[s*l*.49,0,0],r*1.064,.009,'x');
      cyl(e,cast,[s*l*.52,0,0],r*.63,.009,'x');
      for(let j=0;j<6;j++)fastener(e,s*(l*.49+.005),r*.87*Math.cos(j*pi/3),r*.87*Math.sin(j*pi/3),'x',.0033,s);
    }
    box(e,M.carbon,[0,r,0],[.068,.021,.054],.005);
    warning(e,0,r+.0106,0,.021);
  }
  electric(H,1.042,.425,0,.049,.126);
  electric(kinetic,.526,.18,-.183,.057,.235);
  box(kinetic,cast,[.39,.183,-.118],[.039,.108,.18],.016);
  cyl(kinetic,steel,[.371,.18,-.183],.036,.018,'x');
  const tail=P('Tailpipe','中央排气尾管','Turbine tailpipe',[.472,.107,.19]);
  // Outer diameter 104 mm, uniform 1.5 mm wall. The last 158 mm are
  // straight. The entire exit rim lies at XR 553.37–560.63, Z >= 356.12 mm.
  // Use section planes normal to the local centreline even through the bend.
  const rise=Math.tan(4*pi/180), bore=.0505, outer=.052;
  const stations=[
    [1.18,.425,0,0],[1.78,.454,0,24],[2.063,.486,.095,20],
    [2.199,.517-.158*rise,rise,30],[2.357,.517,rise,6]
  ];
  const rings=[];
  for(let j=1;j<stations.length;j++){
    const [x0,y0,s0]=stations[j-1], [x1,y1,s1,n]=stations[j], dx=x1-x0;
    const a=dx*(s0+s1)-2*(y1-y0), b=3*(y1-y0)-dx*(s1+2*s0);
    for(let i=j===1?0:1;i<=n;i++){
      const t=i/n, y=y0+t*(dx*s0+t*(b+t*a));
      rings.push([x0+t*dx,y,Math.atan(s0+t*(2*b+3*a*t)/dx)]);
    }
  }
  function pipeSection(i,v,r){
    const [x,y,angle]=rings[i], normal=r*Math.cos(tau*v);
    return [x-normal*Math.sin(angle),y+normal*Math.cos(angle),r*Math.sin(tau*v)];
  }
  const last=rings.length-1;
  const exhaustSkin=mat(0x928274,.289,.818)
  const oxide=mat(0x594945,.347,.79)
  const edgeMetal=mat(0xa49c8d,.234,.823)
  for(let i of [rings.length-22,rings.length-8,rings.length-3]){
    surf(tail,oxide,14,80,(u,v)=>{
      const a=pipeSection(i,v,outer+.00044),b=pipeSection(i+1,v,outer+.00048)
      return a.map((a,j)=>mix(a,b[j],u*.75))
    })
    tube(tail,edgeMetal,Array.from({length:79},(_,j)=>pipeSection(i,j/78,outer+.00049)),.00086,83,7)
  }
  for(const [radius,material] of [[outer,exhaustSkin],[bore,M.void]]) {
    surf(tail,material,last,64,(u,v)=>pipeSection(Math.round(u*last),radius===bore?v:1-v,radius));
  }
  for(const i of [0,last])surf(tail,alloy,64,1,(v,q)=>pipeSection(i,v,mix(bore,outer,q)));
  for(const i of [5,13,21,31,39,53,69]) {
    const loop=Array.from({length:49},(_,j)=>pipeSection(i,j/48,outer));
    tube(tail,weld,loop,.00085,48,6);
  }

  const gearbox=P('Gearbox','变速箱与差速器','Gearbox & differential',[.49,-.24,0]);
  const castShape=casework(gearbox,M.carbon,[
    [.89,.205,.086,.107],[1.006,.231,.109,.138],[1.128,.24,.091,.145],
    [1.358,.247,.087,.127],[1.542,.267,.089,.113],[1.758,.294,.078,.111],
    [1.82,.294,.077,.105],[1.928,.289,.066,.092],[2.027,.292,.049,.077]],68,36);
  for(const x of [.917,1.065,1.277,1.559,1.708,1.88,1.985]) {
    tube(gearbox,cast,Array.from({length:41},(_,j)=>castShape(x,j/40,1.008)),.0058,40,6);
    for(const u of [.14,.25,.36,.64,.75,.86]) {
      const [xx,y,z]=castShape(x,u,1.04);
      fastener(gearbox,xx,y,z,'z',.0055,Math.sign(z));
    }
  }
  for(const s of [-1,1]) {
    for(const v of [.142,.25,.357])tube(gearbox,steel,Array.from({length:32},
      (_,j)=>castShape(.93+.819*j/31,v*s,1.005)),.0042,32,6);
    for(let j=0;j<6;j++) {
      const x=1.094+j*.099;
      tube(gearbox,cast,Array.from({length:12},(_,i)=>castShape(x+.099*i/11,
        (.14+.226*(j%2?1-i/11:i/11))*s,1.004)),.003,14,6);
    }
    const y=.36;
    for(const [z,r,d,m] of [[.075,.058,.028,cast],[.094,.052,.018,steel],[.106,.035,.014,alloy]]) {
      cyl(gearbox,m,[1.8,y,z*s],r,d,'z',32);
    }
    for(let j=0;j<8;j++)fastener(gearbox,1.8+.046*Math.sin((j+.5)*pi/4),
      y+.046*Math.cos((j+.5)*pi/4),s*.104,'z',.0042,s);
  }

  const lines=P('Pipes','冷却管路','Coolant lines',[-.244,.296,.02]);
  for(const s of [-1,1]) {
    const g=P(s>0?'CoolerR':'CoolerL',s>0?'右侧散热器':'左侧散热器',
      s>0?'Right heat exchanger':'Left heat exchanger',[-.17,.032,.514*s]);
    const rad=mount(g,.051,.334,.488*s,-.114*s,-.258);
    const onCore=(x,y,z)=>new T.Vector3(x,y,z*s).applyQuaternion(rad.quaternion).add(rad.position).toArray();
    box(rad,steel,[0,0,0],[.706,.048,.246],.005);
    for(const u of [-1,1]) {
      box(rad,alloy,[.353*u,0,0],[.043,.071,.261],.013);
      box(rad,cast,[0,0,.125*u],[.677,.062,.012],.003);
      box(rad,M.carbon,[.313*u,-.025,0],[.026,.021,.275],.004);
      for(const z of [-.104,0,.104])fastener(rad,.355*u,.036,z,'y',.005);
    }
    for(let j=0;j<77;j++) {
      const x=-.33+j*.66/76;
      box(rad,j%5===0?M.silver:alloy,[x,0,0],[.0034,.055,.241]);
    }
    for(let j=0;j<9;j++) {
      const z=-.109+j*.218/8;
      box(rad,cast,[0,.028,z],[.665,.002,.002]);
    }
    // Two triangulated cradle mounts tie the inboard rail to the tub.
    // Use the actual tilted radiator frame for every bracket and union.
    for(const j of [-1,1]){
      const x=.264*j;
      const inner=onCore(x,-.017,-.128),outer=onCore(x,-.036,.085);
      const root=[inner[0]-.018,inner[1]-.008,s*(j<0?.308:.291)];
      const low=[root[0]-.009,Math.max(.187,root[1]-.073),root[2]];
      box(g,steel,[root[0],(root[1]+low[1])/2,root[2]],[.062,root[1]-low[1]+.035,.035],.005);
      box(rad,M.carbon,[x,-.033,0],[.033,.016,.27],.003);
      box(rad,alloy,[x,0,-.128*s],[.038,.076,.018],.004);
      for(const [a,b,r,material] of [[root,inner,.011,cast],[low,inner,.0085,alloy],
        [low,outer,.007,M.carbon],[inner,outer,.008,M.carbon]])collar(g,material,a,b,r,12);
      for(const v of [root,low])fastener(g,v[0],v[1],v[2]+s*.018,'z',.006,s);
      for(const z of [-.121,.121])fastener(rad,x,.032,z,'y',.0048);
    }
    // The two coolant circuits are split at the unions, not in mid-air.
    // The stubs and saddles move with the cooler, the hoses with powerPipes.
    for(const j of [-1,1]){
      const z=.079*j;
      const tip=onCore(.353,.074,z);
      for(const [a,b,r,material,n] of [
        [.024,.044,.023,cast,20],[.041,.057,.0205,blue,6],
        [.057,.073,.0178,M.silver,16],[.069,.08,.0185,steel,18]
      ])collar(g,material,onCore(.353,a,z),onCore(.353,b,z),r,n);
      const head=j<0;
      const route=head ? [tip,onCore(.353,.104,z),[.441,.383,s*.393],
        [.432,.400,s*.331],[.407,.377,s*.265],[.403,.339,s*.222]]
        : [tip,onCore(.353,.112,z),[.489,.355,s*.541],[.596,.321,s*.503],
          [.682,.232,s*.468],[.722,.189,s*.418],[.776,.19,s*.297],
          [.777,.189,s*.188],[.777,.189,s*.124]];
      const radius=head?.0155:.0165;
      const rings=head?[.053,.18,.68,.9]:[.042,.14,.37,.67,.914];
      pipe(lines,head?alloy:cast,route,radius,rings,M.silver,42,16);
      const path=new T.CatmullRomCurve3(route.map(q=>new T.Vector3(...q)));
      for(const u of head?[.315,.753]:[.25,.56,.81]){
        const end=u+(head?.128:.071);
        const points=Array.from({length:8},(_,k)=>path.getPoint(mix(u,end,k/7)).toArray());
        pipe(lines,M.rubber,points,radius+.0014,[.09,.91],alloy,12,12);
      }
      // Short alloy necks on the engine stay behind when the hoses lift off.
      const end=route.at(-1), prev=route.at(-2);
      const normal=new T.Vector3(...prev).sub(new T.Vector3(...end)).normalize();
      const along=d=>new T.Vector3(...end).addScaledVector(normal,d).toArray();
      const target=head?(s>0?rightHead:leftHead):block;
      collar(target,cast,along(-.022),along(.004),.024,18);
      collar(target,blue,along(.003),along(.015),.021,6);
      collar(lines,steel,along(.015),along(.024),.019,16);
    }
  }
  const store=P('Store','储能单元','Energy store',[-.481,-.192,0]);
  box(store,M.carbon,[.083,.163,0],[.411,.107,.367],.019);
  box(store,steel,[.083,.218,0],[.394,.012,.352],.005);
  for(let j=0;j<10;j++)box(store,cast,[-.077+j*.035,.226,0],[.011,.006,.291]);
  for(const z of [-.154,.154])for(let j=0;j<7;j++)
    fastener(store,-.091+j*.058,.226,z,'y',.005);
  box(store,M.black,[.088,.229,0],[.119,.008,.099]);
  warning(store,.088,.234,0,.047);
  for(const z of [-.104,.104]){
    box(store,steel,[.291,.166,z],[.042,.066,.081],.01);
    for(const d of [-.014,.014])cyl(store,orange,[.311,.17,z+d],.012,.014,'x',12);
  }
  const harness=P('HV','高压线束与接头','High-voltage harness',[.035,.24,-.59]);
  for(const s of [-1,1]) {
    const z=.014*s;
    const routes=[
      [[.314,.17,-.104+z],[.326,.206,-.156+z],[.353,.242,-.221+z],
        [.423,.244,-.229+z],[.497,.238,-.206+z],[.514,.241,-.183+z]],
      [[.314,.17,.104+z],[.328,.224,.137+z],[.335,.34,.171+z],
        [.385,.411,.182+z],[.545,.427,.192+z],[.779,.424,.177+z],
        [.878,.441,.152+z],[.992,.476,.112+z],[1.042,.477,.04+z]]
    ];
    for(const path of routes) {
      pipe(harness,orange,path,.006,[.026,.34,.61,.918],M.black,46,10);
      const end=path.at(-1), near=path.at(-2);
      collar(harness,steel,end,near.map((v,k)=>mix(end[k],v,.29)),.008,10);
    }
  }
}
