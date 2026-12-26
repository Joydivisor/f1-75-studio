// Offline visual regressions of the viewer. Project-only, clean browser context.
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const final=process.argv.includes('--final'),url=pathToFileURL(path.resolve(final?'index.html':'work/candidate.html')).href
const mark=process.argv.find(s=>s.startsWith('--prefix='))?.slice(9)||''
const dir=final?'preview/studio/':'work/ui/'
fs.mkdirSync(dir,{recursive:true})
const tests=process.argv.slice(2).filter(s=>!s.startsWith('--'))
const width=+process.argv.find(s=>s.startsWith('--width='))?.split('=')[1]||1536
const height=+process.argv.find(s=>s.startsWith('--height='))?.split('=')[1]||960
const save=process.argv.includes('--png')
const runMotion=process.argv.includes('--motion')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
 try{
  const p=await b.newPage({viewport:{width,height},offline:true,serviceWorkers:'block',reducedMotion:runMotion?'no-preference':'reduce'})
  p.setDefaultTimeout(24000)
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message,e.stack?.slice(0,360));errors.push(e.message)})
  p.on('console',m=>{
    if(m.type()==='error'){console.log('Error',m.text().slice(0,600));errors.push(m.text().slice(0,250))}
    if(m.type()==='warning'&&!m.text().includes('ReadPixels'))console.log('Warning',m.text().slice(0,120))
  })
  await p.goto(url)
  await p.waitForSelector('body[data-ready=yes],#loader.failed',{state:'attached',timeout:45000})
  if(errors.length)throw Error(errors[0])
  const click=s=>p.locator(s).first().click(),delay=n=>p.waitForTimeout(n)
  const clickOn=(kind,k)=>click('button['+kind+'="'+k+'"]')
  const resized=(w,h)=>p.setViewportSize({width:w,height:h})
  let size=''
  const shot=async (label,d=180)=>{
   await p.mouse.move(1,1)
   await delay(runMotion?Math.max(1230,d):d)
   const filename=dir+mark+(size&&size!==label?size+'-':'')+label.replace(/[^-a-zA-Z0-9_]/g,'_')+(save?'.png':'.jpg')
   await p.screenshot({path:filename,...(save?{}:{quality:94})})
   console.log(label,await p.evaluate(()=>[document.body.dataset.mode, ...Array.from(document.querySelectorAll('body,button:not([hidden]):not(.apex):not(.change):not([data-tip]),.pop:not([hidden])')).filter(n=>n.clientWidth>0&&n.scrollWidth>n.clientWidth+2).map(n=>n.id||n.getAttribute('aria-label')||n.textContent.slice(0,10))]))
  }
  const car=()=>click('#whole')
  const pose=async key=>{if(!(await p.locator('#viewPanel').isVisible()))await click('#view');if(!await p.locator('#poses').isVisible())await clickOn('data-menu','poses');await clickOn('data-pose',key)}
  for(const test of tests.length?tests:['home']){
   if(['mobile','tablet','small','landscape','laptop','wide'].includes(test)||test.startsWith('sz-'))size=test
   switch(test){
    case 'home':await car();break
    case 'parts':await click('#explode');break
    case 'expanded':await clickOn('data-level',100);break
    case 'wind':await click('#wind');break
    case 'frontflow':await clickOn('data-layer','front');break
    case 'sideflow':await clickOn('data-layer','side');break
    case 'floorflow':await clickOn('data-layer','floor');break
    case 'wingflow':await clickOn('data-layer','rear');break
    case 'drs':await clickOn('data-flow','open');break
    case 'drs-closed':await clickOn('data-flow','closed');break
    case 'ab':await clickOn('data-flow','pair');break
    case 'driver':await click('#find');await p.locator('#search').fill('赛车手');await clickOn('data-part','driver');break
    case 'close':await click('#close');break
    case 'look':await click('#look');break
    case 'views':await click('#view');break
    case 'menu':await clickOn('data-menu','closeups');break
    case 'catalog':await click('#catalog');break
    case 'story':await clickOn('data-tab','stories');break
    case 'story1':await clickOn('data-step',0);break
    case 'wheel':await click('#find');await p.locator('#search').fill('方向盘');await clickOn('data-part','steeringWheel');break
    case 'locate':await clickOn('data-act','locate');break
    case 'assembly':await clickOn('data-act','assembly');break
    case 'swipe':await click('#compare');await delay(500);break
    case 'duo':await p.frameLocator('#galleryFrame').locator('[data-layout=pair]').click();break
    case 'exitgallery':await p.keyboard.press('Escape');break
    case 'follow':await p.frameLocator('#galleryFrame').locator('#match').click();break
    case 'mobile':await car();await resized(390,844);break
    case 'tablet':await car();await resized(820,1180);break
    case 'laptop':await car();await resized(1366,768);break
    case 'wide':await car();await resized(1920,820);break
    case 'small':await car();await resized(320,568);break
    case 'landscape':await car();await resized(850,390);break
    default:
      if(test.startsWith('sz-')){await resized(...test.slice(3).split('x').map(Number))}
      else if(test.startsWith('angle-'))await pose(test.slice(6))
      else if(test.startsWith('macro-')){if(!(await p.locator('#viewPanel').isVisible()))await click('#view');await clickOn('data-menu','closeups');await clickOn('data-macro',test.slice(6))}
      else if(test.startsWith('part-'))await clickOn('data-part',test.slice(5))
      else if(test.startsWith('cat-'))await clickOn('data-cat',test.slice(4))
      else if(test.startsWith('key-'))await p.keyboard.press(test.slice(4))
      else throw Error('test '+test)
   }
   await shot(test,runMotion&&['parts','expanded','assembly','home'].includes(test)?1920:340)
   if(errors.length)throw Error(errors[0])
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
