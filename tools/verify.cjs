// Exercise the offline release through its public controls in a fresh browser.
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(process.argv.find(s=>s.startsWith('--root='))?.slice(7)||'.')
const url=pathToFileURL(path.join(root,'index.html')).href
const {photos}=require('../src/photos.json')
const detailIds=require('../src/macros.json').map(o=>o.id)
const fail=/§|第\s*\d+\s*[章条]|条款|免责声明|测量工具|切换赛道|加载失败|undefined|NaN/
const report=[],issues=[]
;(async()=>{
 const b=await chromium.launch({channel:'chrome',chromiumSandbox:true,headless:true})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1460,height:930},serviceWorkers:'block',reducedMotion:'reduce'})
 const $=s=>p.locator(s).first(), click=async s=>$(s).click()
 const see=s=>$(s).waitFor({state:'visible'})
 const mode=async k=>{assert.equal(await $('body').getAttribute('data-mode'),k)}
 const value=(s,key)=>$(s).getAttribute(key)
 const step=async(n=3)=>p.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},n)
 const frame=async()=>{await step(2);return p.screenshot({type:'png',clip:{x:360,y:158,width:906,height:559}})}
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>issues.push(e.message))
 p.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,240))})
 p.on('request',r=>{if(/^https?:/i.test(r.url()))issues.push('Online resource: '+r.url().slice(0,130))})
 p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))issues.push(r.failure().errorText+r.url().slice(0,160))})
 await p.goto(url)
 await p.waitForSelector('body[data-ready=yes],#loader.failed',{state:'attached',timeout:45000})
 assert.deepEqual(issues,[])
 await mode('car')
 assert.equal(await p.locator('#modes button').count(),3)
 assert.equal(await p.locator('#ruler,#measure,#track').count(),0)
 assert.doesNotMatch(await $('body').innerText(),fail)
 assert.equal(await p.locator('[data-macro]').count(),detailIds.length)
 await step()
 await p.waitForTimeout(420)
 const original=await frame()
 await p.mouse.move(742,460);await p.mouse.down();await p.mouse.move(974,527,{steps:5});await p.mouse.up()
 await mode('car');assert(!(await frame()).equals(original),'Orbit should rotate the model')
 await p.mouse.wheel(0,-510);await step()
 assert(await $('body').evaluate(n=>n.classList.contains('zoom')))
 await click('#reset');await step()
 await click('#spin');assert.equal(await value('#spin','aria-pressed'),'true')
 await click('#spin');await click('#reset');await step()
 await p.mouse.click(748,468);await mode('parts')
 assert.equal(await $('#progress').inputValue(),'53')
 // Pick an actual exposed surface. Ignore holes in the exploded view.
 await step()
 for(const [x,y] of [[921,500],[892,524],[310,603],[450,432],[704,442],[561,411]]){
   await p.mouse.click(x,y)
   if(await $('#panel').isVisible())break
 }
 await see('#fact');await click('[data-act=solo]');await see('[data-act=locate]');await click('#close')
 await click('[data-level="100"]');assert.equal(await $('#progress').inputValue(),'100')
 await $('#progress').press('ArrowLeft');assert.equal(await $('#progress').inputValue(),'99')
 await click('[data-level="0"]');await mode('car')
 report.push('drag, zoom, picking, assembly transition and individual parts')
 await click('#look')
 for(const k of ['C2','C3','C4']){
  const key='[data-tire='+k+']'
  await click(key);assert.equal(await value(key,'aria-pressed'),'true')
 }
 for(const k of ['#helmet','#rearFlap']){
  const start=await value(k,'aria-checked')
  await click(k);assert.notEqual(await value(k,'aria-checked'),start)
  await click(k)
 }
 await p.keyboard.press('Escape')
 // Check every user-facing part name, explanatory note and story.
 await click('#catalog')
 const cats=await p.locator('[data-cat]').evaluateAll(xs=>xs.map(n=>n.dataset.cat))
 assert.equal(cats.length,9)
 const result=await p.evaluate(cats=>{
   const go=s=>{const n=document.querySelector(s);if(!n)throw Error(s);n.click()}
   const cards=[]
   for(const k of cats){
     go('[data-cat="'+k+'"]')
     const items=[...document.querySelectorAll('button[data-part]')].map(b=>b.dataset.part)
     for(const id of items){
       go('[data-part="'+id+'"]')
       const title=document.querySelector('#panelBody h3').textContent
       const fact=document.querySelector('#fact').textContent
       const [info,story]=Array.from(document.querySelectorAll('#panelBody p'),p=>p.textContent)
       cards.push({id,title,fact,info,story})
       go('#return')
     }
     go('#return')
   }
   return cards
 },cats)
 assert.equal(new Set(result.map(p=>p.id)).size,129)
 for(const r of result){
   assert(r.info?.length>=16 && r.story?.length>=16 && r.fact && r.title,r.id)
   assert.doesNotMatch(Object.values(r).join(' '),fail)
 }
 report.push(cats.length+' groups, '+result.length+' parts, '+new Set(result.map(r=>r.info+r.story)).size+' unique descriptions')
 await click('#find');await $('#search').fill('方向盘')
 await click('[data-part=steeringWheel]');await see('#fact')
 assert.match(await $('#fact').innerText(),/旋钮/)
 await click('[data-act=locate]');await click('[data-act=assembly]')
 await click('[data-level="0"]');await mode('parts')
 await click('[data-level="100"]');await click('#close');await click('#whole')
 await click('#catalog');await click('[data-tab=stories]')
 assert.equal(await p.locator('[data-step]').count(),6)
 await click('[data-step="0"]')
 for(let j=0;j<6;j++){
   assert.doesNotMatch(await $('#panelBody').innerText(),fail)
   assert.equal(await $('.pager em').innerText(),(j+1)+' / 6')
   if(j===5)await click('#panelBody [data-drs]')
   await click('[aria-label=下一篇]')
 }
 await click('#close')
 for(const key of detailIds){
   await click('#view');await click('[data-menu=closeups]')
   await click('[data-macro='+key+']')
   assert.equal(await value('[data-macro='+key+']','aria-pressed'),'true')
 }
 await click('#reset');await click('#whole')
 for(const key of ['front','side','top','floor','rear','cut','driver','iso']){
   await click('#view');await click('[data-pose='+key+']')
   assert.equal(await value('[data-pose='+key+']','aria-pressed'),'true',key)
 }
 report.push('6 stories, 8 close-ups, 8 cameras, controls and search')
 await click('#wind');await mode('wind')
 await see('#speedControl');assert.equal(await value('#play','aria-label'),'播放气流')
 await p.mouse.move(1,1)
 const paused=await frame()
 assert((await frame()).equals(paused),'Stopped traces drifted')
 await click('#play');await p.mouse.move(1,1)
 const moving=await frame()
 assert(!(await frame()).equals(moving),'No tracer movement')
 await click('#play')
 await $('#speed').press('Home');assert.equal(await $('#velocity').innerText(),'80')
 await $('#speed').press('End');assert.equal(await $('#velocity').innerText(),'320')
 await click('[data-layer=floor]');const floor=await frame()
 assert(!paused.equals(floor))
 await click('[data-layer=wing]');const wing=await frame()
 assert(!wing.equals(floor))
 await click('#drs');assert.equal(await value('#drs','aria-checked'),'true')
 assert.match(await $('#airText').innerText(),/打开/)
 assert(!wing.equals(await frame()),'DRS should change the aperture and streamlines')
 await click('#drs');await click('#whole')
 report.push('wind field, pause/play, speed endpoints, floor, wings, DRS')
 await click('#compare')
 const g=p.frameLocator('#galleryFrame')
 const gc=s=>g.locator(s).first().click()
 const loaded=async s=>g.locator('body[data-ready="'+s+'"]').waitFor({state:'visible'})
 for(const layout of ['swipe','pair','outline']){
   await gc('[data-layout='+layout+']')
   for(const [i,f] of photos.entries()){
     await gc('[data-index="'+i+'"]');await loaded(f.seq+'-'+layout)
     assert.equal(await g.locator('#source').getAttribute('href'),f.source)
   }
 }
 await gc('[data-layout=swipe]')
 await g.locator('#divider').press('Home')
 assert.equal(await g.locator('#divider').getAttribute('aria-valuenow'),'0')
 await gc('[data-index="0"]');await loaded('01-swipe')
 await gc('#match')
 await p.locator('#realHold:enabled').waitFor()
 const hold=await $('#realHold').boundingBox()
 await p.mouse.move(hold.x+hold.width/2,hold.y+hold.height/2);await p.mouse.down()
 await see('#realFrame')
 await p.mouse.up();assert(!await $('#realFrame').isVisible())
 await click('#reset')
 report.push('12 photo credits, 36 gallery views, matching and photo hold')
 let cases=0
 for(const [width,height] of [[320,568],[390,844],[820,1180],[844,390],[1024,768],[1366,768],[1920,820]]){
   await p.setViewportSize({width,height})
   await click('#whole')
   for(const key of ['whole','explode','wind']){
     await click('#'+key)
     await step(2)
     const errors=await p.evaluate(()=>{
       const refs=['#home','#modes','#compare','#full','#dock','#spread','#catalog','#speedControl','#drs','#layers']
       const boxes=refs.map(s=>[s,document.querySelector(s).getBoundingClientRect()]).filter(([,r])=>r.width>0)
       const problems=[]
       for(let i=0;i<boxes.length;i++){
         const [s,r]=boxes[i]
         if(r.x<-.55||r.y<-.55||r.right>innerWidth+.55||r.bottom>innerHeight+.55)problems.push('offscreen '+s)
         for(const [t,q] of boxes.slice(i+1)){
           if(Math.min(q.right,r.right)>Math.max(q.x,r.x)+1&&Math.min(q.bottom,r.bottom)>Math.max(q.y,r.y)+1)problems.push('overlap '+s+' '+t)
         }
       }
       if(document.documentElement.scrollWidth>innerWidth)problems.push('page overflow')
       return problems
     })
     assert.deepEqual(errors,[],width+'x'+height+' '+key+' '+JSON.stringify(errors));cases++
   }
   await click('#whole')
   if(width===390){
    await click('#compare');await loaded('01-pair');await gc('#back')
    await click('#catalog');await click('[data-cat=power]');await click('[data-part=powerBlock]')
    await click('[data-act=locate]');await click('#close')
    await click('#whole');await click('#view');await click('[data-menu=closeups]');await click('[data-macro=crest]')
    await click('#reset')
   }
 }
 report.push(cases+' mode/viewport combinations including phone and landscape')
 assert.deepEqual(issues,[])
 console.log('PASS offline viewer')
 for(const t of report)console.log(t)
 }finally{await b.close()}
})().catch(e=>{console.error(issues.slice(0,2),report,e);process.exitCode=1})
