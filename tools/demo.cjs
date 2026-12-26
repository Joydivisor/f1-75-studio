// Sample the actual offline viewer at a fixed cadence independent of GPU speed.
// Only the animation clock is controlled. Cameras, UI, shaders and flow are live.
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const preview=process.argv.includes('--test')
const width=1440,height=900,fps=30,end=840,dir=path.resolve(preview?'work/reel-check':'work/reel')
const at=n=>path.join(dir,String(n).padStart(4,'0')+'.jpg')
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
 try{
  const p=await b.newPage({offline:true,viewport:{width,height},reducedMotion:'no-preference',serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.resolve('index.html')).href)
  await p.waitForSelector('body[data-ready=yes]',{timeout:40000})
  await p.mouse.move(1,1)
  await p.waitForTimeout(1050)
  await p.evaluate(fps=>{
    const start=performance.now(),pending=new Map(),animations=new WeakMap()
    let tid=9000,t=start
    performance.now=()=>t
    window.requestAnimationFrame=f=>{pending.set(++tid,f);return tid}
    window.cancelAnimationFrame=id=>pending.delete(id)
    const click=s=>document.querySelector(s).click()
    const speed=n=>{
      const control=document.querySelector('#speed')
      control.value=Math.round(n/5)*5
      control.dispatchEvent(new Event('input',{bubbles:true}))
    }
    function ramp(i,n,a,b){
      const r=i/n;speed(a+(b-a)*r*r*(3-2*r))
    }
    window.nextSample=i=>{
      t=start+(i+1)*1000/fps
      if(i===24)click('#wind')
      if(i>=43&&i<=79)ramp(i-43,36,200,235)
      if(i===84)click('[data-layer=front]')
      if(i===186)click('[data-layer=side]')
      if(i>=212&&i<=249)ramp(i-212,37,235,155)
      if(i===293)click('[data-layer=floor]')
      if(i>=326&&i<=367)ramp(i-326,41,155,200)
      if(i===404)click('[data-layer=rear]')
      if(i===490)click('#flapModes [data-flow=open]')
      if(i===578)click('#flapModes [data-flow=closed]')
      if(i===628)click('#flapModes [data-flow=pair]')
      if(i===752)click('[data-layer=all]')
      if(i===799)click('#whole')
      for(const [id,f] of [...pending]){
        pending.delete(id);f(t)
      }
      for(const a of document.getAnimations()){
        if(!animations.has(a)){a.pause();animations.set(a,t)}
        a.currentTime=Math.min(t-animations.get(a),a.effect.getComputedTiming().endTime)
      }
      return document.body.dataset.mode
    }
  },fps)
  const selected=new Set([0,41,77,131,182,251,279,341,385,462,501,554,601,646,685,767,805,836])
  for(let i=0;i<end;i++){
    const m=await p.evaluate(i=>window.nextSample(i),i)
    if(!preview||selected.has(i))await p.screenshot({type:'jpeg',quality:96,path:at(i),timeout:20000})
    if(errors.length)throw Error(errors[0])
    if(i%60===0)console.log('frame',i,m)
  }
  console.log('Sequence complete',preview?selected.size:end,width,height,fps)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
