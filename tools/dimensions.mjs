// node tools/dimensions.mjs     Rebuild the assembled geometry and write the dimension sheet.
import {build as bundle} from 'esbuild'
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
import {chromium} from 'playwright'

// This function runs entirely in the browser. setFromObject(..., true) visits
// transformed vertices, avoiding the inflated box of a rotated local AABB.
function measure(build){
  const {T,car,parts,M,setRearActuator}=build()
  car.updateMatrixWorld(true)
  const mm=1000,axis=new T.Vector3()
  const check=(yes,description)=>{if(!yes)throw Error('尺寸核对失败 · '+description)}
  const bounds=p=>{
    const b=new T.Box3().setFromObject(p,true)
    b.min.multiplyScalar(mm)
    b.max.multiplyScalar(mm)
    check(!b.isEmpty()&&[...b.min,...b.max].every(Number.isFinite),p.name)
    return b
  }
  const boxes=new Map(parts.map(p=>[p.userData.id,bounds(p)]))
  const box=id=>{
    check(boxes.has(id),'找不到部件 '+id)
    return boxes.get(id)
  }
  const size=b=>b.getSize(axis).toArray()
  const lengths=b=>{const [x,y,z]=size(b);return [x,z,y]}
  const group=cat=>{
    const b=new T.Box3()
    for(const p of parts)if(p.userData.cat===cat)b.union(box(p.userData.id))
    check(!b.isEmpty(),cat)
    return lengths(b)
  }
  const outer=bounds(car)
  const extreme=(which,k)=>parts.filter(p=>
    Math.abs(box(p.userData.id)[which][k]-outer[which][k])<.01
  ).map(p=>p.userData.zh).join('、')
  const center=b=>b.getCenter(new T.Vector3())
  function axle(end){
    const tires=['L','R'].map(side=>box('tire'+end+side))
    const rims=['L','R'].map(side=>box('rim'+end+side))
    const [left,right]=rims.map(center)
    const close=(a,b)=>Math.abs(a-b)<.02 // mm; mesh sampling tolerance only
    check(close(left.x,right.x)&&close(left.y,right.y)&&close(left.z,-right.z),'轮轴对称 '+end)
    for(let i=0;i<2;i++){
      const [d,h,w]=size(tires[i])
      check(close(d,h)&&close(d,size(tires[0])[0])&&close(w,size(tires[0])[2]),'轮胎外形 '+end)
      check(center(tires[i]).distanceTo(center(rims[i]))<.02,'轮辋与轮胎同心 '+end)
    }
    const [diameter,,width]=size(tires[0])
    const [rimD,,rimW]=size(rims[0])
    const inner=Math.min(Math.abs(rims[0].min.z),Math.abs(rims[0].max.z))
    const [discD]=size(box('disc'+end+'L'))
    return {x:(left.x+right.x)/2,track:Math.abs(left.z-right.z),diameter,width,rimD,rimW,inner,discD}
  }
  const front=axle('F'),rear=axle('R')
  const wheelbase=rear.x-front.x,frontOver=front.x-outer.min.x,rearOver=outer.max.x-rear.x
  check([wheelbase,frontOver,rearOver].every(x=>x>0),'轴心位置')
  check(Math.abs(frontOver+rearOver+wheelbase-size(outer)[0])<.001,'纵向尺寸相加')
  const wings=[group('frontWing'),group('rearWing')]
  const steeringDimensions=lengths(box('steeringWheel'))
  const plank=box('floorPlank')
  // Read both faces away from the visual hole rims, directly between axles.
  const plankPart=parts.find(p=>p.userData.id==='floorPlank')
  const probe=(y,dy)=>new T.Raycaster(
    new T.Vector3((front.x+rear.x)/2/mm,y,0),new T.Vector3(0,dy,0)
  ).intersectObject(plankPart,true)[0]?.point.y*mm
  const plankThickness=probe(2,-1)-probe(-1,1)
  check(Number.isFinite(plankThickness)&&plankThickness>0,'磨耗板上下表面')
  // Section the built triangles of both foil skins, omitting decals, the
  // actuating linkage and end ribs. The sampling offset avoids mesh nodes.
  function wingTriangles(name) {
    const triangles=[]
    parts.find(p=>p.name===name).traverse(o=>{
      if(!o.isMesh||o.material!==M.carbon)return
      const g=o.geometry,points=g.attributes.position
      const get=i=>new T.Vector3().fromBufferAttribute(points,g.index?g.index.getX(i):i).applyMatrix4(o.matrixWorld)
      for(let j=0;j<(g.index?.count||points.count);j+=3){
        const t=[get(j),get(j+1),get(j+2)]
        triangles.push({t,lo:Math.min(...t.map(v=>v.z)),hi:Math.max(...t.map(v=>v.z))})
      }
    })
    return triangles
  }
  function slice(triangles,z){
    const lines=[]
    for(let {t,lo,hi} of triangles){
      if(z<=lo||z>=hi)continue
      const line=[]
      for(let j=0;j<3;j++){
        const a=t[j],b=t[(j+1)%3]
        if((a.z>z)===(b.z>z))continue
        const d=(z-a.z)/(b.z-a.z)
        line.push([a.x+d*(b.x-a.x),a.y+d*(b.y-a.y)])
      }
      if(line.length===2)lines.push(line)
    }
    return lines
  }
  function dist(p,a,b){
    const x=p[0]-a[0],y=p[1]-a[1],u=b[0]-a[0],v=b[1]-a[1]
    const t=Math.min(1,Math.max(0,(x*u+y*v)/(u*u+v*v||1)))
    return (x-u*t)**2+(y-v*t)**2
  }
  const main=wingTriangles('rearMain'),flap=wingTriangles('drs')
  const hinge=parts.find(p=>p.name==='drs').userData.hinge
  const barrel=car.getObjectByName('drsCylinder')
  const rod=car.getObjectByName('drsPiston')
  const hub=new T.Vector3(...hinge.pivot)
  const stop=rod.position.clone().sub(hub)
  const drsAxis=new T.Vector3(...hinge.axis),shaft=new T.Vector3(1,0,0)
  let overlap=Infinity,farOverlap=0
  for(let j=0;j<=100;j++){
    setRearActuator(j/100)
    const pin=stop.clone().applyAxisAngle(drsAxis,hinge.angle*j/100).add(hub)
    const link=pin.clone().sub(barrel.position)
    check(pin.distanceTo(rod.position)<1e-7,'DRS 端销与襟翼联动')
    for(const g of [rod,barrel])check(shaft.clone().applyQuaternion(g.quaternion).dot(link.clone().normalize())>.999999,'DRS 筒体与活塞同轴')
    const lap=(.057+.068-link.length())*1000
    check(lap>0&&lap<57,'DRS 活塞行程')
    overlap=Math.min(overlap,lap);farOverlap=Math.max(farOverlap,lap)
  }
  setRearActuator(0)
  const [x0,y0]=hinge.pivot,sections=241
  const gaps=Array.from({length:11},()=>[Infinity,-Infinity])
  for(let i=0;i<sections;i++){
    const z=.96*((i+.379)/sections-.5)
    const one=slice(main,z),two=slice(flap,z)
    check(one.length&&two.length,'后翼截面缺失')
    for(let j=0;j<gaps.length;j++){
      const a=hinge.angle*j/(gaps.length-1),sin=Math.sin(a),cos=Math.cos(a)
      const move=p=>[x0+(p[0]-x0)*cos-(p[1]-y0)*sin,y0+(p[0]-x0)*sin+(p[1]-y0)*cos]
      let m=Infinity
      for(const [e,f] of two){
        const c=move(e),d=move(f)
        for(const [a,b] of one){
          if(Math.min(c[0],d[0])-Math.max(a[0],b[0])>Math.sqrt(m))continue
          const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
          if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)m=0
          m=Math.min(m,dist(a,c,d),dist(b,c,d),dist(c,a,b),dist(d,a,b))
        }
      }
      const value=Math.sqrt(m)*mm
      gaps[j][0]=Math.min(gaps[j][0],value);gaps[j][1]=Math.max(gaps[j][1],value)
    }
  }
  const drs={sections,positions:gaps.length,closed:gaps[0],open:gaps.at(-1),overlap,farOverlap,min:Math.min(...gaps.flat()),max:Math.max(...gaps.flat())}
  check(Number.isFinite(drs.min+drs.max),'后翼翼缝有效')
  return {drs,overall:lengths(outer),front,rear,wheelbase,frontOver,rearOver,steeringDimensions,wings,
    first:extreme('min','x'),last:extreme('max','x'),top:extreme('max','y'),
    widest:extreme('max','z'),body:group('floor'),plank:lengths(plank),plankThickness}
}

const {outputFiles}=await bundle({
  stdin:{resolveDir:root,contents:"import {build} from './src/model.js'\nwindow.measureCar=()=>("+measure.toString()+")(build)"},
  bundle:true,format:'iife',platform:'browser',target:'es2021',write:false
})
const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
let d
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  await page.addScriptTag({content:outputFiles[0].text})
  d=await page.evaluate(()=>window.measureCar())
} finally {
  await browser.close()
}

const fmt=x=>String(Math.round(x*10)/10)
const pair=key=>fmt(d.front[key])+' / '+fmt(d.rear[key])
const xyz=a=>a.map(fmt).join(' × ')
const fia='https://www.fia.com/sites/default/files/fia_2022_formula_1_technical_regulations_-_issue_12_-_2022-06-29.pdf'
const am='https://www.amalgamcollection.com/blogs/press-releases/amalgam-collection-unveil-ferrari-f1-75-at-enormous-1-5-scale'
const pirelli='https://press.pirelli.com/a-look-into-the-future-of-formula-1-with-new-18-inch-tyres-for-2022-cars/'
const report=`# Ferrari F1-75　模型尺寸核对

**2022 年法国大奖赛 · 勒克莱尔 16 号车 · 排位赛软胎**

整车模型长 **${fmt(d.overall[0])} mm**，宽 **${fmt(d.overall[1])} mm**，高 **${fmt(d.overall[2])} mm**。测量时车轮朝前，所有部件归位，后翼减阻系统（DRS）关闭。

下表单位均为毫米。**模型值**来自装配后的三维网格。**参考依据**列说明哪些尺寸有厂家资料、哪些取自法规边界、哪些是根据公开影像和结构关系估算的。小数位用于复核模型，无法据此判断法国站实车的制造精度。

## 从车头量到车尾

| 项目 | 模型值 | 测量位置和参考依据 |
|---|---:|---|
| 总长 | ${fmt(d.overall[0])} | 从${d.first}最前端到${d.last}最后端。[Amalgam 的巴林站复刻件](${am})按 1∶5 与 1∶8 比例折算，实车约 5.6 米，供比较整体比例 |
| 总宽 | ${fmt(d.overall[1])} | 含车轮和外伸件，左侧最外点在${d.widest}。[FIA](${fia}) 对多数零件规定半宽上限 1000，轮胎、轮辋和轮盖另有规定 |
| 总高 | ${fmt(d.overall[2])} | 从最低点量到${d.top}顶部，含车载设备。该值随模型车身姿态变化 |
| 前悬 | ${fmt(d.frontOver)} | 从前轴中心向前到车头最前点。前翼外形参考 [FIA](${fia}) |
| 轴距 | ${fmt(d.wheelbase)} | 前后轴中心沿车长方向的距离。采用 [FIA](${fia}) 允许的上限 3600 |
| 后悬 | ${fmt(d.rearOver)} | 从后轴中心向后到车尾最后点。尾翼形状参考 [FIA](${fia}) |

**长度复核**　前悬 ${fmt(d.frontOver)} ＋ 轴距 ${fmt(d.wheelbase)} ＋ 后悬 ${fmt(d.rearOver)} ≈ 总长 ${fmt(d.overall[0])}。前悬、后悬在这里指车身伸出车轴的长度。

## 车轮和制动

成对数字按**前轮 / 后轮**排列。轮距取同轴两只轮辋中心之间的横向距离。模型按车轮直立估算，实际轮距还受安装位置与外倾角影响。

| 项目 | 模型值 | 参考依据 |
|---|---:|---|
| 轮距 | ${pair('track')} | 根据轮辋宽度和内侧位置推算，未取得该站车队实测值 |
| 干胎外径 | ${pair('diameter')} | [倍耐力标称值](${pirelli})为 720。[FIA](${fia}) 规定干胎外径不超过 725 |
| 轮胎全宽 | ${pair('width')} | 包括鼓起的胎壁。FIA 对 1.4 bar 下装好的新胎规定前 345–375、后 440–470 |
| 轮辋外唇直径 | ${pair('rimD')} | [FIA](${fia}) 规定前后均为 490.6 ± 1 |
| 轮辋外侧至内侧全宽 | ${pair('rimW')} | 含两侧轮唇。规则规定的装胎宽度为 335.3 / 429.3，各允许 ±0.5 |
| 轮辋内侧平面到车身中线 | ${pair('inner')} | 按[轮辋坐标原点](${fia})定位，[FIA](${fia})规定上限为 635 / 548 |
| 制动盘外径 | ${pair('discD')} | [FIA](${fia}) 允许前 325–330、后 275–280 |

**为什么能看到三组不同的宽度？** [倍耐力](${pirelli})公布的 305 / 405 指接近地面的胎面宽度。轮胎全宽量两侧胎壁最外点，轮辋装胎宽度量胎圈的安装位置。红色标识对应[法国站 C4 软胎](https://press.pirelli.com/2022-french-grand-prix--preview/)，[勒克莱尔用这款胎取得杆位](https://press.pirelli.com/2022-french-grand-prix---saturday/)。

## 主要总成

| 部件 | 模型尺寸（长 × 宽 × 高） | 测量范围 |
|---|---:|---|
| 前翼 | ${xyz(d.wings[0])} | 包括四层翼面、两端端板、外侧小翼与调节件，不含鼻锥 |
| 后翼 | ${xyz(d.wings[1])} | 包括主翼、活动襟翼、端板、双层梁翼、支柱和执行器 |
| 底板 | ${xyz(d.body)} | 计入模型中的底板附件和磨耗板 |
| 中央磨耗板 | ${xyz(d.plank)} | 包含测孔边缘。轴距中点处沿车身中线测得板厚 ${fmt(d.plankThickness)}，[FIA](${fia}) 规定新件厚度为 10 ± 0.2 |
| 方向盘 | ${xyz(d.steeringDimensions)} | 含手柄、按键及拨片，宽度按 [Amalgam 原尺寸复刻件](${am})的 280 校准 |

## 后翼活动襟翼

| 模型状态 | 各截面的最短翼缝范围（mm） | 参考范围 |
|---|---:|---|
| 完全关闭 | ${d.drs.closed.map(fmt).join(' – ')} | [FIA](${fia})，10 至 15 mm |
| 完全打开 | ${d.drs.open.map(fmt).join(' – ')} | [FIA](${fia})，打开时上限 85 mm |

在中央 960 毫米翼展上取 ${d.drs.sections} 个纵截面，从关闭到全开检查 ${d.drs.positions} 个转角。计算两片碳纤维翼面三角网格与测量平面的交线，再求两组线段间的最短距离。排除支架、执行器、翼端和贴花。

另取 101 个开合位置核对模型的执行器。端销随襟翼转动，活塞杆沿筒体轴线伸缩。按两段长度及支点距离计算，套接长度为 ${fmt(d.drs.overlap)} 至 ${fmt(d.drs.farOverlap)} mm。执行器的内部尺寸与安装点为原理复原。

## 数据来源

本表逐件读取合拢状态的网格顶点，沿整车三个坐标轴分别取最大值和最小值，按 1 个模型单位等于 1000 毫米换算，四舍五入到 0.1 毫米。翼面总成尺寸包括安装件，沿车长方向的投影也包括翼面的前后错位。运行 \`npm run dimensions\` 可重新生成本表。
`
const output=join(root,'尺寸核对.md')
await writeFile(output,report,'utf8')
console.log(output,d)
