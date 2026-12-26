// 2022 French GP. All lengths in metres. xF = x + 1.8, xR = x - 1.8.
// The inlet step follows the July update. Hidden contours are illustrative.
// Sources: FIA 2022 Technical Regulations,
// Hughes & Piola, Tech Tuesday (26 July 2022), Paul Ricard floor inlets.
export function buildFloor(K) {
  const { T, part, M, mesh, cyl, tube, surf, decal, row } = K;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, t) => {
    const p = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return p * p * (3 - 2 * p);
  };
  const pi = Math.PI;
  const mat = (color, roughness, metalness) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide });
  const titanium = mat(0x91877d, .29, .74);
  const laminate = mat(0x373940, .35, .48);
  const lining = mat(0x292b32, .33, .32);
  const composite = mat(0x936a47, .75, .06);
  const bevel = mat(0xb88a5b, .65, .1);
  const component=(id,zh,en,delta)=>part('floor','floor'+id,zh,en,delta);
  // Give both faces depth and close the four boundary curves. Reversing v
  // on one face keeps the opposing normals consistent under double-sided light.
  function shell(group, top, bottom, nu, nv, f, ends = true) {
    surf(group, top, nu, nv, (u,v) => f(u,1-v,1));
    surf(group, bottom, nu, nv, (u,v) => f(u,v,0));
    for (const side of [0,1]) {
      surf(group, laminate, nu, 2, (u,t) => f(u, side, t));
      if (ends) surf(group, laminate, nv, 2, (v,t) => f(side,v,t));
    }
  }
  const main = component('Main','底板主体与文丘里通道','Venturi floor',[0,0,0]);
  const diffuser = component('Diffuser','扩散器区域','Diffuser section',[.46,.01,0]);
  const bib = component('Bib','底板前伸板','Bib',[-.31,.035,0]);

  // A forward swept mouth feeds two pressure channels. Width is pulled
  // inboard before the rear tyres. The centre land seats the skid plank.
  const mouth = z => -1.085 + .204 * smooth(.135,.665,Math.abs(z));
  const width = x => .635 + .164 * smooth(-1.015,-.505,x)
    - .053*smooth(-.16,.02,x) + .047*smooth(1.03,1.17,x)
    - .292*smooth(1.21,1.505,x) - .079*smooth(1.48,2.25,x);
  function skin(x,z,t) {
    const w = width(x);
    const ramp = smooth(.918,2.34,x);
    const centre = .065 + .102 * smooth(1.2,2.20,x);
    const arch = smooth(mix(.137,.079,ramp),mix(.318,.215,ramp),z)
      * (1-smooth(w-mix(.135,.062,ramp),w-.003,z));
    const front = .205 * (1-smooth(-1.13,.055,x));
    const step = .055*smooth(.456,.509,z) * (1-smooth(-.87,-.35,x));
    const throat = .032-.021*smooth(-.04,.97,x);
    const tunnel = front - step + throat + .138*ramp;
    const lip = smooth(.143,.291,z)*(1-arch)*
      (.018+.022*(1-smooth(-.84,-.35,x))+.018*Math.exp(-(((x+.30)/.085)**2)));
    const relief = .016*smooth(.148,.36,z)*smooth(.92,1.37,x)*(1-ramp);
    const thickness = mix(.031,.012,smooth(.14,.30,z)) *
      (1-.63*smooth(w-.029,w,z));
    return centre + arch*tunnel + lip + relief + t*thickness;
  }
  K.floorSkin=skin;
  const split = 1.24;
  for (const s of [-1,1]) {
    const map = (rear,u,v,t) => {
      // Solve x = inlet(z) at the leading boundary for a swept opening.
      let start = -1.085;
      if (!rear) for (let k=0;k<5;k++) start = mouth(v*width(start));
      const x = rear ? mix(split,2.25,u) : mix(start,split,u);
      const z = width(x)*v;
      return [x,skin(x,z,t),s*z];
    };
    for (const rear of [false,true]) {
      const g = rear ? diffuser : main;
      const fn = (u,v,t) => map(rear,u,v,t);
      const n = rear ? 44 : 94;
      surf(g,M.carbon,n,54,(u,v)=>fn(u,s>0?1-v:v,1));
      surf(g,lining,n,54,(u,v)=>fn(u,s>0?v:1-v,0));
      surf(g,laminate,n,2,(u,t)=>fn(u,1,t));
      // The seam between explanatory sections is capped on only one side.
      surf(g,laminate,54,2,(v,t)=>fn(rear?1:0,v,t));
      if (rear) surf(g,lining,54,2,(v,t)=>fn(0,v,t));
      tube(g,laminate,Array.from({length:28},(_,i)=>fn(i/27,1,.7)),.0019,44,6);
    }
    tube(main,laminate,Array.from({length:32},(_,i)=>map(false,0,i/31,.53)),.0037,64,8);
    // Swept lips and a thin return on both outboard diffuser walls.
    tube(diffuser,laminate,Array.from({length:32},(_,i)=>map(true,1,i/31,.72)),.0032,50,8);
    shell(diffuser,M.carbon,lining,42,6,(u,v,t)=>{
      const x=mix(1.47,2.248,u), w=width(x);
      const z=w-.003-(1-t)*.005-.011*v*v;
      return [x,skin(x,w,.3)-v*(.049*smooth(1.47,1.84,x)+.005),s*z];
    });
    // Upper and lower flicks on the exit lip follow the diffuser rake.
    for(let j=0;j<2;j++){
      const exit=(u,v,t)=>{
        const z=mix(.145,.425,u),rise=.006+.036*j;
        const cap=skin(2.25,Math.min(.416,z),1);
        return [mix(2.196,2.264,v),cap+rise+.013*v*v-.004*(1-t),s*z];
      };
      shell(diffuser,M.carbon,lining,43,7,exit);
    }
    // Tapered inboard boat-tail rail.
    shell(diffuser,M.carbon,lining,32,5,(u,v,t)=>{
      const x=mix(1.31,2.24,u), z=.139-.045*smooth(1.32,2.23,x)+t*.005;
      return [x,skin(x,z,.1)-v*(.004+.033*smooth(1.31,2.24,x)),s*z];
    });
  }
  shell(bib,M.carbon,lining,34,24,(u,v,t)=>{
    const x=mix(-1.382,-1.085,u);
    const z=(v*2-1)*(.086+.049*smooth(0,1,u)-.008*(1-smooth(0,.10,u)));
    const y=.065+t*(.014+.017*smooth(0,1,u)+.014*Math.sin(pi*u)*(1-(2*v-1)**2));
    return [x,y,z];
  });
  // The keel reaches the underside of the survival cell after the floor
  // is pitched down. Keep the carbon blending radius at both attachments.
  shell(bib,M.carbon,lining,26,10,(u,v,t)=>{
    const x=mix(-1.307-.008*v+.008*Math.sin(pi*v),-1.13+v*.03,u);
    const attach=row([[-1.42,.274],[-1.234,.226],[-1.079,.154],[-.966,.122]],x)[0];
    const end=attach+.021-.0086*x+.002;
    const half=.020+.014*(1-v)**7+.025*v**8;
    return [x,mix(.081,end,v),2*(t-.5)*half];
  });

  // Project the livery in side elevation. The outboard fence wraps around
  // the floor in plan view, so a flat decal would cut through the surface.
  function snapdragon(c,w,h) {
    c.save();
    c.scale(w/1120,h/180);
    c.save();
    c.translate(94,90);
    c.beginPath();c.arc(0,0,79,0,pi*2);c.clip();
    const white=c.createLinearGradient(-50,-56,27,72);
    white.addColorStop(0,'#e4e5e6');white.addColorStop(.48,'#fff');
    white.addColorStop(1,'#e2e3e5');
    c.fillStyle=white;c.fillRect(-80,-80,160,160);
    const red=c.createLinearGradient(-65,-64,40,72);
    red.addColorStop(0,'#ff382e');red.addColorStop(.48,'#ed101c');red.addColorStop(1,'#b00415');
    c.fillStyle=red;
    c.fill(new Path2D('M-84-83H28C-11-57-15-37 9-14C29 6 50 27 25 56C17 65 4 73-15 82H-84Z'));
    c.fillStyle=white;
    c.fill(new Path2D('M-31-45C-42-29-38-11-19 3C0 18 11 33-8 54C-5 39-20 31-32 18C-51-2-51-27-31-45Z'));
    c.fillStyle=red;
    c.fill(new Path2D('M31-47C27-29 50-21 58 0C64 19 53 36 40 43C53 21 38 8 25-6C12-21 14-37 31-47Z'));
    c.restore();
    c.fillStyle='#fff';c.font='600 148px "Segoe UI", Arial, sans-serif';
    c.textAlign='left';c.textBaseline='alphabetic';
    const measure=c.measureText('Snapdragon');
    c.translate(202,133);c.scale(888/measure.width,1);
    c.fillText('Snapdragon',0,0);
    c.restore();
  }
  const crest=[[-1.307,.426],[-1.25,.417],[-1.132,.388],[-.978,.35],
    [-.857,.319],[-.829,.301],[-.817,.255],[-.715,.227],[-.56,.184],
    [-.476,.154],[-.374,.13],[-.27,.101]];
  function fenceProfile(x) {
    const w=width(x), touch=skin(x,w-.003,.7);
    const fade=1-smooth(-.576,-.273,x);
    const lower=mix(touch-.002,.092-.011*smooth(-1.138,-.384,x),fade);
    const upper=mix(touch+.0008,row(crest,Math.min(x,-.27))[0],fade);
    return [lower,upper];
  }
  function fenceFront(v) {
    return -1.163-.146*v+.007*(1-v)**9+.009*v**9;
  }
  function fenceSurface(s,x,v,t) {
    const [lo,hi]=fenceProfile(x);
    const q=smooth(-1.19,-1.09,x)*(1-smooth(-.48,-.269,x));
    const depth=.0018+.0035*q;
    const z=width(x)-.0055-.001*(1-v)+.0036*Math.sin(pi*v)+(t-.5)*depth;
    return [x,mix(lo,hi,v),s*z];
  }
  function sidePieces(s) {
    const suffix=s>0?'R':'L', label=s>0?'右':'左', side=s>0?'Right':'Left';
    const notes = [
      ['内侧通道','最靠近中线的一片把来流引向车底深处。点到前方正视角，可以看到它上方的进气口比外侧更高。',
        '法国站的法拉利提高了靠近车身的通道入口，希望向车尾输送更多空气。车队把这次调整列为常规研发升级。'],
      ['引导来流','这片薄翼限定第二条进气路径。工程师可以在规定范围内调整弯曲方向，改变进入底板与流向车外的气流比例。',
        '在保罗·里卡尔赛道，长直道和高速弯同时考验赛车。车队希望借车底气流调整前后轴负载，减少对大尾翼的依赖。'],
      ['每侧最多四片','从车头看，这片和外侧导流片之间的间距会影响气流走向。规则对每片的虚拟面、间距与外缘位置都有限制。',
        '同在 2022 年法国站，红牛拉开了最外两片之间的距离，法拉利则改变入口高度。两队在相同的片数上限下走了不同路线。'],
      ['外侧遮挡面','最外侧导流片围住进气口。每侧至多四片，其中一片须在侧视时遮住规定参照面，其虚拟面与底板交线也受约束。',
        '法国站升级把最外侧导流片向前延伸，同时保留外侧入口高度。切到车头斜前方，可以看到入口从内向外降了一阶。']
    ];
    for (let i=0;i<4;i++) {
      const outer=i===3;
      const fence=component('Fence'+suffix+(i+1),label+'侧入口导流片 '+(i+1),
        side+' floor fence '+(i+1),[-.20-i*.046,-.07-i*.033,s*(.09+.109*i)]);
      const leading=[-1.108,-1.064,-1.031,-1.185][i];
      const end=[-.297,-.236,-.195,-.269][i];
      const blade=(u,v,t)=>{
        if(outer)return fenceSurface(s,mix(fenceFront(v),end,u),v,t);
        const x=mix(leading+(1-v)*.025,end-.038*(1-v),u);
        const z=[.261,.365,.487][i]+[.09,.138,.196][i]*smooth(leading,end+.06,x);
        const contact=skin(x,Math.min(z,width(x)),.15);
        const base=.078+.026*(1-smooth(-1.16,-.39,x));
        const top=Math.max(base+.004,contact-.036*(1-smooth(leading,mouth(z),x)));
        const fade=1-smooth(.69,1,u);
        const low=mix(contact-.001,base,fade);
        const thickness=.001+.005*Math.sqrt(Math.max(0,Math.sin(pi*u)));
        return [x,mix(low,top,v),s*(z+(t-.5)*thickness+(1-v)*.012)];
      };
      shell(fence,M.carbon,lining,outer?92:48,outer?18:7,blade);
      for(const v of [0,1]) tube(fence,laminate,
        Array.from({length:40},(_,j)=>blade(j/39,v,.5)),.0017,outer?72:35,6);
      if(outer) {
        const root=(u,v)=>{
          const x=mix(-.879,-.444,u), a=v*pi/2;
          const radius=.012*smooth(0,.12,u)*(1-smooth(.69,1,u));
          const z=width(x)-.0054-radius*(1-Math.cos(a));
          return [x,skin(x,z,1)+radius*(1-Math.sin(a))-.00035,s*z];
        };
        surf(fence,M.carbon,54,8,root);
        // Polished upper return and two raised longitudinal shoulders.
        tube(fence,M.carbon,Array.from({length:56},(_,j)=>blade(j/55,1,.44)),.0031,70,8);
        for(let k=0;k<2;k++){
          const roll=(u,v,t)=>{
          const x=mix(-1.089+.157*k,-.268,u);
          const [lo,hi]=fenceProfile(x),z=width(x)-.0058-.149*v;
          const y=skin(x,z,1);
          const inner=1-smooth(-.573,-.315,x);
          const top=Math.max(y,Math.min(hi+.066*inner,.348-.064*k));
          const blend=smooth(0,.145,u)*(1-smooth(.723,.971,u));
          const ridge=.041*Math.sin(pi*v)*blend*(1-.65*k);
          const profile=(.46+.54*Math.cos(pi*v))*(1-.37*k);
          return [x,mix(y,top,profile*blend)+ridge+t*.0031,s*z];
          };
          shell(fence,M.carbon,lining,44,13,roll);
        }
        tube(fence,laminate,Array.from({length:14},(_,j)=>blade(0,j/13,.5)),.00165,18,7);
        decal(fence,snapdragon,(u,v)=>{
          const x=mix(-.99,-.596,s>0?u:1-u);
          const [lo,hi]=fenceProfile(x);
          const y=.175-.029*(x+.97)+(v-.5)*.071;
          const p=fenceSurface(s,x,(y-lo)/(hi-lo),1);
          p[2]+=s*.00065;
          return p;
        },1024,168,64,8);
      }
    }

    const edge=component('Edge'+suffix,label+'侧底板边翼',side+' floor edge wing',
      [0,.032,s*.292]);
    const wing=(u,v,t)=>{
      const x=mix(-.092+.126*v,1.097-.047*v,u);
      const z=width(x)+.007+v*(.033+.009*Math.sin(pi*u));
      const curl=.035*(1-smooth(0,.146,u))+.021*smooth(.8,1,u);
      return [x,.087+.012*v*v+curl*(.45+.55*v)+.0095*Math.sin(pi*v)+.0048*t,s*z];
    };
    shell(edge,M.carbon,lining,66,10,wing);
    tube(edge,laminate,Array.from({length:28},(_,j)=>wing(j/27,1,.5)),.0018,40,6);
    for(const x of [.09,.27,.48,.71,.93]) {
      const w=width(x);
      const h=skin(x,w-.013,1);
      shell(edge,titanium,titanium,4,3,(u,v,t)=>[x+.009*u-.007*v,mix(h,.097,v)+.0025*t,s*(w-.014+.031*v)]);
      cyl(edge,M.dark,[x+.004,h+.001,s*(w-.011)],.0038,.0032,'y',12);
    }
    const stay=component('Stay'+suffix,label+'侧底板拉杆',side+' floor stay',
      [.13,.21,.18*s]);
    const a=[1.239,skin(1.239,.716,1),s*.716], b=[1.368,.468,s*.298];
    const point=t=>a.map((x,i)=>mix(x,b[i],t));
    tube(stay,M.silver,[a,b],.0025,4,12);
    cyl(stay,M.dark,b,.012,.019,'z',16);
    cyl(stay,titanium,[b[0],b[1],b[2]+s*.011],.006,.004,'z',8);
    tube(stay,M.dark,[b,[1.351,.493,s*.249]],.008,4,8);
    for(const [p,q] of [[0,.054],[.104,.187],[.937,1]])
      tube(stay,titanium,[point(p),point(q)],.005,4,8);
    for(const t of [.1,.186]) tube(stay,M.dark,[point(t),point(t+.01)],.0065,3,6);
    cyl(stay,M.dark,a,.015,.006,'y',20);
    cyl(stay,titanium,point(.01),.008,.006,'y',12);
  }
  sidePieces(-1);
  sidePieces(1);

  const plank=component('Plank','中央磨耗板','Plank',[0,-.29,0]);
  const skids=component('Skids','钛合金滑块','Titanium skids',[0,-.49,.075]);
  const bolts=component('Bolts','磨耗板紧固件','Plank fasteners',[0,-.63,.145]);

  // Build the two true circular fillets, an asymmetric
  // underside chamfer and six THROUGH holes. The allowed XR range for the
  // final one is -1025…-825 mm. Its midpoint is an illustrative choice.
  const holes=[[-1.30,0],[-.72,-.075],[-.72,.075],[.03,-.075],[.03,.075],[.875,0]];
  const circle=(x,z,r,n=48)=>Array.from({length:n},(_,i)=>{
    const a=2*pi*i/n;
    return new T.Vector2(x+Math.cos(a)*r,z+Math.sin(a)*r);
  });
  function rim(inset) {
    const alpha=Math.atan(.05/.26);
    const half=[];
    function arc(cx,cz,r,a,b,n) {
      for(let j=0;j<=n;j++){
        const p=mix(a,b,j/n);
        half.push(new T.Vector2(cx+(r-inset)*Math.cos(p),cz+(r-inset)*Math.sin(p)));
      }
    }
    arc(-1.345,.075-.025*Math.tan((pi/2-alpha)/2),.025,pi,pi/2+alpha,12);
    arc(-1.11+2*Math.tan(alpha/2),-1.875,2,pi/2+alpha,pi/2,18);
    half.push(new T.Vector2(inset?1.05:1.2,.125-inset));
    return [...half,...half.slice().reverse().map(p=>new T.Vector2(p.x,-p.y))];
  }
  function face(g,material,outer,cutouts,height,up) {
    const indices=T.ShapeUtils.triangulateShape(outer,cutouts).flat();
    const points=[...outer,...cutouts.flat()];
    if(up)indices.reverse();
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(q=>[q.x,height,q.y]),3));
    shape.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(q=>[q.x,q.y]),2));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    mesh(g,shape,material);
  }
  function join(g,material,outer,y0,inner,y1) {
    surf(g,material,outer.length,1,(u,t)=>{
      const i=Math.round(outer.length*u)%outer.length;
      return [mix(outer[i].x,inner[i].x,t),mix(y0,y1,t),mix(outer[i].y,inner[i].y,t)];
    });
  }
  const upper=rim(0),lower=rim(.012);
  const cuts=holes.map(([x,z])=>circle(x,z,z===0?.043:.025));
  face(plank,composite,upper,cuts,.065,true);
  face(plank,composite,lower,cuts,.055,false);
  join(plank,composite,upper,.065,upper,.061);
  join(plank,bevel,upper,.061,lower,.055);
  for (const cut of cuts) join(plank,bevel,cut,.055,cut,.065);
  function bolt(x,z) {
    cyl(bolts,M.dark,[x,.060,z],.003,.010,'y',12);
    cyl(bolts,titanium,[x,.0559,z],.006,.002,'y',24);
    cyl(bolts,M.void||M.black,[x,.05493,z],.0031,.0004,'y',6);
  }
  for (const [x,z] of holes) {
    const radius=z===0?.043:.025;
    if(z===0) {
      const ring=circle(x,z,radius), bore=circle(x,z,.025);
      face(skids,titanium,ring,[bore],.065,true);
      face(skids,titanium,ring,[bore],.055,false);
      join(skids,laminate,bore,.055,bore,.065);
      join(skids,titanium,ring,.055,ring,.065);
      for(let i=0;i<4;i++) {
        const a=pi*(i+.5)/2;
        bolt(x+.034*Math.cos(a),z+.034*Math.sin(a));
      }
    } else {
      bolt(x-.046,z); bolt(x+.046,z);
    }
    const g=z===0?skids:plank;
    const edge=circle(x,z,.0256,48);
    tube(g,z===0?M.silver:bevel,[...edge,edge[0]].map(q=>[q.x,.0555,q.y]),.00048,48,6);
  }
}
