import {build} from './model.js'
import {studyUI} from './air-study.js'
import {viewer} from './viewer.js'
import {icon,initIcons} from './icons.js'
import {tour} from './tour.js'
import shots from './angles.json'
import macros from './macros.json'
import previews from './previews.json'

const $=id=>document.getElementById(id)
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
const attr=(b,name,v)=>{const value=String(v);if(b.getAttribute(name)!==value)b.setAttribute(name,value)}
const flag=(b,on)=>attr(b,'aria-pressed',!!on)
const pressed=(key,on)=>flag($(key),on)
const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}
const togg=(b,name,on)=>b.classList.toggle(name,!!on)
const body=document.body,screen=$('screen'),canvas=$('model')
const panel=$('panel'),pb=$('panelBody'),dialog=$('gallery'),frame=$('galleryFrame')
const hold=$('realHold'),real=$('realFrame'),image=$('realView')
const zones={frontWing:'前翼',chassis:'车身与生存舱',cockpit:'座舱与操控',sidepods:'侧箱与散热',floor:'底板与扩散器',wheels:'车轮',suspension:'悬挂与制动',power:'动力与传动',rearWing:'后翼与 DRS'}
const cameras={iso:'透视',side:'侧面',front:'车头',rear:'车尾',top:'俯视',floor:'车底',driver:'座舱',cut:'内部'}
const compound={C4:'C4 软胎',C3:'C3 中性胎',C2:'C2 硬胎'}
const lookup=id=>K.parts.find(p=>p.name===id)
const listOf=cat=>K.parts.filter(p=>p.userData.cat===cat)
const macroById=id=>macros.find(m=>m.id===id)
const photoId=shot=>Object.keys(shots).find(id=>shots[id]===shot)
const thumb=key=>previews[key]?'<img draggable="false" alt="" src="'+previews[key]+'">':''
const drsParts=['drs','drsDrive','rearMain','wingPylons','rearEnd']
const air=studyUI()
let K,V,state={},mode='car',current='',selected=null,section='',tab='groups',tourIndex=0
let poseKey='iso',popup='',recent=8,query='',hoverTimer=0,hit=null
let restore=null,activeCode='C4',showHelmet=true,overMenu=false
function hideHover(){
 clearTimeout(hoverTimer);hit=null;$('hover').hidden=true
}
function hover(p,e){
 if(popup||state.inside||state.solo||e.clientX<14||e.clientY<75||e.clientY>innerHeight-58)return hideHover()
 const el=$('hover'),r=screen.getBoundingClientRect()
 const label=mode==='wind'?({front:'前翼',side:'侧箱',floor:'底板',rear:'后翼 · DRS'})[p]:mode==='car'&&panel.hidden&&!state.focus&&!state.cut?'拆解':p.userData.zh
 if(hit!==label){
   hideHover();hit=label;text(el,label)
   hoverTimer=setTimeout(()=>{if(hit===label){el.hidden=false;position()}},220)
 }
 function position(){
  el.style.left=Math.max(9,Math.min(r.width-el.offsetWidth-8,e.clientX-r.left+12))+'px'
  el.style.top=Math.max(4,e.clientY-r.top-41)+'px'
 }
 if(!el.hidden)position()
}
function setDrsSwitches(){
 for(const b of all('[data-drs]'))attr(b,'aria-checked',!!state.flap)
 air.apply(state)
}
function choosePose(key){
 poseKey=key
 for(const b of all('[data-pose]'))flag(b,key===b.dataset.pose)
}
function labelSpeed(){
 const v=state.airSpeed||200
 $('speed').value=v;$('speed').style.setProperty('--val',(v-80)/2.4+'%')
 text($('velocity'),v)
 attr($('speed'),'aria-valuetext',v+' 千米每小时')
}
function update(s){
 const previous=state
 state=s
 const level=Math.round(s.progress*100)
 $('progress').value=level
 $('progress').style.setProperty('--val',level+'%')
 attr($('progress'),'aria-valuetext',level===53&&!s.scope?'总成分离':level===100?'零件展开':level===0?s.scope?'合拢':'整车':level+'%')
 for(const b of all('[data-level]'))togg(b,'on',Math.abs(+b.dataset.level-level)<3)
 const hideScrub=state.solo||current==='story'||(current==='detail'&&!s.scope&&s.goal===0)
 if(!!s.scope!==!!previous.scope||previous.scope===undefined){
   const buttons=all('.stops button')
   text(buttons[0],s.scope?'合拢':'整车')
   buttons[1].hidden=!!s.scope
   text(buttons[2],s.scope?'展开':'零件')
 }
 $('spread').hidden=mode!=='parts'||!!hideScrub
 togg(body,'solo',hideScrub)
 togg(body,'isHome',s.view==='iso'&&!s.scope&&!s.solo&&!s.cut&&!s.goal&&!s.inside&&!s.shot&&!s.macro)
 togg(body,'closeView',s.inside||s.macro||s.shot||s.cut||s.solo||s.scope||s.focus||current==='story')
 togg(body,'near',s.inside||s.macro||s.shot||s.cut||s.focus&&!s.scope&&!s.solo&&s.goal===0||current==='story')
 if(s.flap!==previous.flap||s.layer!==previous.layer||s.wind!==previous.wind||s.pair!==previous.pair)setDrsSwitches()
 if(s.paused!==previous.paused){
   $('play').innerHTML=icon(s.paused?'play':'pause')
   attr($('play'),'aria-label',s.paused?'播放气流':'暂停气流')
 }
 if(s.airSpeed!==previous.airSpeed)labelSpeed()
 if(s.layer!==previous.layer||s.wind!==previous.wind)for(const b of all('[data-layer]'))flag(b,b.dataset.layer===s.layer)
 $('helmet').disabled=!!s.inside||s.macro?.id==='wheel'||s.macro?.id==='suit'||s.macro?.id==='hands'
 $('rearFlap').disabled=!!s.inside
 const shot=s.shot
 hold.hidden=!shot||!panel.hidden||mode!=='car'
 if(hold.hidden||s.view!=='photo')holdReal(false)
 if(shot&&!hold.hidden){
   const id=photoId(shot)
   if(id!==image.dataset.shot){
      image.dataset.shot=id;image.alt='法国站实拍 · '+shot.name;hold.disabled=true
      image.onload=()=>{hold.disabled=false}
      image.onerror=()=>{hold.hidden=true}
      image.src='compare/photo/p'+id+'.jpg'
   }
   const label=s.view==='photo'?'按住看实车':'回到实拍机位'
   if(hold.textContent!==label)hold.innerHTML=icon('compare')+label
 }
 if(s.inside)choosePose('driver')
 else if(s.cut&&!s.focus)choosePose('cut')
 if(previous.macro!==s.macro)for(const b of all('[data-macro]'))flag(b,b.dataset.macro===s.macro?.id)
}
function zoomClass(n){togg(body,'zoom',n>1.08)}
function setMode(value){
 mode=value;body.dataset.mode=value;hideHover();closeMenu()
 const wind=value==='wind'
 $('modes').style.setProperty('--i',{car:0,parts:1,wind:2}[value])
 for(const b of all('#modes button'))flag(b,b.dataset.mode===value)
 $('air').hidden=$('speedControl').hidden=!wind
 if(!wind)$('drs').hidden=true
 $('catalog').hidden=wind
 $('spread').hidden=value!=='parts'
 $('viewPanel').querySelector('.miniTabs').hidden=value!=='car'||!panel.hidden
 document.querySelector('meta[name="theme-color"]').content=wind?'#15191f':'#f6f7f8'
 setDrsSwitches()
}
function switchMode(value,progress=.53){
 const old=mode
 const mustFit=state.inside||state.shot||state.solo||state.scope||state.cut||state.focus||current==='story'
 dismissPanel()
 setMode(value)
 if(value!=='wind'&&state.wind)V.windMode(false)
 if(value==='wind'){
   if(state.solo||state.scope||state.focus||state.cut)V.clear(false)
   V.windMode(true,old===value?state.layer:'all');return
 }
 if(value==='parts'){
   if(mustFit||old==='wind')V.reset()
   else V.clear(false)
   V.level(progress)
   return
 }
 if(old==='parts'&&!mustFit&&state.progress>0){
    V.clear(false);V.level(0);return
 }
 V.reset()
}
function popover(name){
 if(name===popup){closeMenu();return}
 closeMenu()
 if(!name)return
 popup=name;togg(body,'popping',true)
 const el=$(name+'Panel')
 el.hidden=false;attr($(name),'aria-expanded',true)
 if(name==='view'){
   const canMacro=mode==='car'&&panel.hidden
   el.querySelector('.miniTabs').hidden=!canMacro
   for(const b of all('[data-pose]'))b.hidden=['driver','cut'].includes(b.dataset.pose)&&(mode!=='car'||!panel.hidden)
   showMenuTab(canMacro&&state.macro?'closeups':'poses')
 }
}
function showMenuTab(key){
 for(const b of all('[data-menu]')){
   const yes=b.dataset.menu===key
   flag(b,yes);$(b.dataset.menu).hidden=!yes
 }
 $('viewPanel').scrollTop=0
}
function closeMenu(focus=false){
 if(!popup)return
 const key=popup
 popup='';togg(body,'popping',false)
 $(key+'Panel').hidden=true
 attr($(key),'aria-expanded',false)
 if(focus)$(key).focus({preventScroll:true})
}
function setTire(code){
 if(!Object.hasOwn(compound,code))return
 activeCode=code;V.tire(code)
 for(const b of all('[data-tire]'))flag(b,b.dataset.tire===code)
 if(selected&&$('fact'))text($('fact'),partFact(selected))
}
function helmet(on){showHelmet=on;V.helmet(on);attr($('helmet'),'aria-checked',on)}
function preset(key){
 closeMenu();hideHover()
 if(!Object.hasOwn(cameras,key))return
 if(key==='driver'||key==='cut'){
   if(mode!=='car'||!panel.hidden)return
   if(key==='driver')V.driver()
   else if(!state.cut)V.skin()
   else V.pose('iso')
   return
 }
 if(state.cut&&!state.focus||state.macro)V.clear(false)
 V.pose(key)
}
function resetView(){
 closeMenu();hideHover()
 if(current==='story'){guide(tourIndex);return}
 if(state.solo){V.isolate(state.solo);return}
 if(state.scope){V.group(state.scope,state.focus);return}
 if(selected&&current==='detail'&&!state.goal){V.locate(selected);return}
 if(mode==='car'&&(state.cut||state.focus||state.shot)){V.clear(false)}
 V.pose('iso')
}
function inspect(id){
 const m=macroById(id)
 if(!m)return
 dismissPanel();setMode('car')
 if(state.wind)V.windMode(false)
 V.macro(lookup(m.part),m)
}
function pick(p){
 if(overMenu||mode==='wind'||state.inside||state.solo)return
 if(mode==='car'&&panel.hidden&&!state.focus&&!state.cut){
   switchMode('parts')
 }else detail(p)
}
function partFact(p){
 const value=p.userData.note.fact
 return /^tire/.test(p.name)?value.replace('C4 软胎',compound[activeCode]):value
}
function action(id,label,symbol){
 return '<button data-act="'+id+'">'+(symbol?icon(symbol):'')+label+'</button>'
}
function drsChange(){
 return '<button class="change" role="switch" data-drs aria-checked="'+!!state.flap+'">DRS 后翼<i></i></button>'
}
function showPanel(kind,title,content){
 hideHover();closeMenu()
 if(panel.hidden){restore=document.activeElement}
 panel.hidden=false
 togg(body,'drawer',true)
 current=kind
 attr($('catalog'),'aria-expanded',true)
 $('return').hidden=kind==='catalog'
 $('find').hidden=kind!=='catalog'||tab!=='groups'
 text($('breadcrumb'),title)
 pb.innerHTML=content
 pb.scrollTop=0
 update(state)
 V.adjust()
}
function dismissPanel(){
 if(panel.hidden)return
 const refocus=panel.contains(document.activeElement)
 current='';section='';selected=null
 panel.hidden=true
 togg(body,'drawer',false);togg(body,'solo',false)
 attr($('catalog'),'aria-expanded',false)
 if(refocus&&restore?.isConnected)restore.focus({preventScroll:true})
 restore=null
 V.adjust()
}
function closePanel(){
 if(panel.hidden)return
 const story=current==='story',away=state.solo||state.scope||state.cut
 dismissPanel()
 if(story){V.reset();return}
 if(away||state.focus){V.clear(false);V.pose('iso')}
 else update(state)
}
function entries(items){
 return items.map(p=>'<button class="entry" data-part="'+p.name+'"><span>'+p.userData.zh+'</span>'+icon('right')+'</button>').join('')
}
function results(){
 const q=query.trim().toLowerCase()
 if(q){
  const hits=K.parts.filter(({userData:d})=>[d.zh,d.en,zones[d.cat]].join(' ').toLowerCase().includes(q))
  return entries(hits)||'<p>没有找到这个部件</p>'
 }
 return Object.entries(zones).map(([id,label])=>'<button class="entry group" data-cat="'+id+'">'+thumb('group-'+id)+'<span>'+label+'</span><em>'+listOf(id).length+'</em>'+icon('right')+'</button>').join('')
}
function catalog(next='groups',withQuery=false){
 const was=current==='story'||state.cut||state.solo||state.scope||state.focus||state.inside
 if(!withQuery)query=''
 section='';selected=null;tab=next
 const menu='<div class="miniTabs"><button data-tab="groups" aria-pressed="'+(tab==='groups')+'">部件</button><button data-tab="stories" aria-pressed="'+(tab==='stories')+'">设计故事</button></div>'
 const stories=tour.map((t,i)=>'<button data-step="'+i+'" class="entry story">'+thumb('story'+i)+'<span>'+t[1]+'</span>'+icon('right')+'</button>').join('')
 const search='<label class="search" '+(query?'':'hidden')+'>'+icon('search')+'<input type="search" placeholder="搜索部件" id="search" aria-label="搜索部件" autocomplete="off"></label>'
 showPanel('catalog','F1-75',menu+(tab==='groups'?search+'<div id="results">'+results()+'</div>':stories))
 attr($('find'),'aria-expanded',!!query)
 if(was){V.clear(false);V.pose('iso')}
 if($('search')){
   $('search').value=query
   $('search').oninput=e=>{query=e.target.value;$('results').innerHTML=results()}
 }
}
function category(key,unpack=true){
 if(!Object.hasOwn(zones,key))return
 selected=null;section=key
 const items=listOf(key)
 showPanel('category',zones[key],entries(items))
 V.group(key)
 if(unpack&&mode!=='parts'){setMode('parts');V.level(1)}
 else if(unpack&&state.goal<.001)V.level(1)
}
function detail(p,how='on-car'){
 if(!p)return
 const {cat,zh,en,note}=p.userData
 const local=how==='isolated'||(state.solo&&how!=='locate')
 const canDrs=drsParts.includes(p.name)
 selected=p;section=cat
 const sub='<div class="partEn">'+en+'</div><h3>'+zh+'</h3><div id="fact" class="fact">'+partFact(p)+'</div>'
 const actions='<div class="actions">'+(local?action('locate','装车位置','isolate'):action('solo','单独查看','cube'))+action('assembly','拆解总成','layers')+'</div>'
 const previous=state.scope
 showPanel('detail',zones[cat],sub+actions+(canDrs?drsChange():'')+
    '<p>'+note.tech+'</p><h4>赛场故事</h4><p>'+note.story+'</p>'+
    '<button class="textLink" data-act="siblings">同组部件'+icon('right')+'</button>')
 if(local)V.isolate(p)
 else if(how==='locate'||previous&&previous!==cat)V.locate(p)
 else V.showFocus(p)
}
function guide(i){
 if(i<0||i>=tour.length)return
 tourIndex=i
 const t=tour[i]
 selected=lookup(t[0]);section=selected.userData.cat
 if(mode!=='car')setMode('car')
 showPanel('story','设计故事','<div class="partEn">'+selected.userData.zh+'</div><h3>'+t[1]+'</h3><p>'+t[2]+'</p><h4>为什么这样设计</h4><p>'+t[3]+'</p>'+
 (i===5?drsChange():'')+'<div class="pager"><button data-step="'+(i-1+tour.length)%tour.length+'" aria-label="上一篇">'+icon('left')+'</button><em>'+(i+1)+' / '+tour.length+'</em><button data-step="'+(i+1)%tour.length+'" aria-label="下一篇">'+icon('right')+'</button></div>')
 V.visit(t)
}
function back(){
 if(current==='story')catalog('stories')
 else if(current==='detail'&&!query)category(section)
 else if(current==='detail'||current==='category')catalog('groups',true)
 else closePanel()
}
function panelClick(e){
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.tab)return catalog(d.tab)
 if(d.cat)return category(d.cat)
 if(d.step!==undefined)return guide(+d.step)
 if(d.part)return detail(lookup(d.part),'isolated')
 if(!selected)return
 if(d.act==='solo')detail(selected,'isolated')
 if(d.act==='locate')detail(selected,'locate')
 if(d.act==='siblings')category(section)
 if(d.act==='assembly'){
   const key=section
   setMode('parts');category(key,false);V.level(1)
 }
}

function photoSize(w,h){
 real.style.setProperty('--photo-w',w+'px')
 real.style.setProperty('--photo-h',h+'px')
}
function holdReal(pressed){
 const active=!!(pressed&&state.shot&&state.view==='photo'&&!hold.hidden&&!hold.disabled)
 real.hidden=!active;flag(hold,active)
 if(active)hideHover()
}
function compare(){
 closeMenu();hideHover();V.suspend(true)
 frame.src='compare/index.html#'+recent
 dialog.showModal()
}
function follow(id){
 if(!Object.hasOwn(shots,id))return
 dismissPanel();setMode('car')
 if(state.wind)V.windMode(false)
 recent=Number(id)
 const shot=shots[id];V.matchPhoto(shot)
 setTire(shot.tire);helmet(true)
}
function readDeepLink(){
 const hash=location.hash.slice(1)
 if(!hash)return
 const m=hash.match(/^photo-(\d+)(?:-day)?$/)
 const part=hash.match(/^part-(?:D\d+-)?(\w+)$/)
 if(hash==='wind'||hash==='parts'||hash==='car')switchMode(hash)
 else if(/^wind-(front|side|floor|rear|drs|pair)$/.test(hash)){
   const key=hash.slice(5),pair=key==='pair'||key==='drs'
   dismissPanel();setMode('wind');V.windMode(true,pair?'rear':key,pair)
 }
 else if(hash==='driver'){switchMode('car');detail(lookup('driver'),'isolated')}
 else if(hash==='drs'||hash==='crest')inspect(hash)
 else if(hash.startsWith('macro-'))inspect(hash.slice(6))
 else if(hash==='materials')popover('view'),showMenuTab('closeups')
 else if(hash==='compare')compare()
 else if(m)follow(m[1])
 else if(part&&lookup(part[1])){switchMode('car');detail(lookup(part[1]),'isolated')}
}
function setPlayback(paused){
 V.windPause(paused)
}
function changeLevel(v,instant){
 if(mode!=='parts')return
 if(state.solo)return
 if(!state.scope&&state.focus)closePanel()
 if(!instant&&v===0&&!state.scope){switchMode('car');return}
 V.level(v,!instant)
}
function flip(){
 if(state.inside)return
 if(selected&&drsParts.includes(selected.name)&&(state.solo||state.scope||state.progress>.001)){
   // See the linkage in place without replacing the original part card.
   if(mode==='parts')setMode('car')
   V.macro(selected,macroById('drs'))
   const locate=pb.querySelector('[data-act="locate"]')
   if(locate)locate.outerHTML=action('solo','单独查看','cube')
 }
 V.switchDRS()
}
function fullState(){
 const b=$('full')
 b.innerHTML=icon(document.fullscreenElement?'shrink':'full')
 b.title=document.fullscreenElement?'退出全屏':'全屏'
 attr(b,'aria-label',b.title)
}
function shortcuts(e){
 if(e.altKey||e.ctrlKey||e.metaKey||dialog.open)return
 if(e.key==='Escape'){
  if(popup)closeMenu(true)
  else if(state.pair)V.windMode(true,'rear')
  else if($('search')&&document.activeElement===$('search')&&$('search').value)return
  else if(!panel.hidden)closePanel()
  else if(mode!=='car')switchMode('car')
  else resetView()
  return
 }
 if(e.target.matches('input,textarea')||e.key===' '&&e.target.closest('button'))return
 const act={
  ' ':()=>mode==='wind'?setPlayback(!state.paused):switchMode(mode==='parts'?'car':'parts'),
  1:()=>preset('iso'),2:()=>preset('side'),3:()=>preset('top'),4:()=>preset('floor'),5:()=>preset('driver'),
  r:resetView,w:()=>switchMode(mode==='wind'?'car':'wind'),c:compare,
  d:flip,x:()=>state.cut?resetView():preset('cut'),
  '+':()=>V.zoom(.83),'=':()=>V.zoom(.83),'-':()=>V.zoom(1.22),
  ArrowUp:()=>V.nudge(0,-.14),ArrowDown:()=>V.nudge(0,.14),ArrowLeft:()=>V.nudge(-.18,0),ArrowRight:()=>V.nudge(.18,0)
 }
 if(Object.hasOwn(act,e.key)){
  e.preventDefault()
  if(!e.repeat||e.key.startsWith('Arrow')||['=','-','+'].includes(e.key))act[e.key]()
 }
}
function bind(){
 $('home').onclick=()=>switchMode('car')
 for(const b of all('#modes button'))b.onclick=()=>{
    if(mode===b.dataset.mode){
      if(mode==='parts'&&state.progress<.02&&!state.solo)return V.level(.53)
      if(mode==='car')switchMode('car')
      else resetView()
    }else switchMode(b.dataset.mode)
 }
 $('view').onclick=()=>popover('view')
 $('look').onclick=()=>popover('look')
 $('reset').onclick=resetView
 $('spin').onclick=()=>{closeMenu();V.toggleSpin()}
 $('poses').innerHTML=Object.entries(cameras).map(([id,name])=>'<button data-pose="'+id+'" aria-pressed="'+(id===poseKey)+'">'+thumb(id)+name+'</button>').join('')
 $('closeups').innerHTML=macros.map(m=>'<button data-macro="'+m.id+'" aria-pressed="false">'+thumb('macro-'+m.id)+m.title+'</button>').join('')
 for(const b of all('[data-pose]'))b.onclick=()=>preset(b.dataset.pose)
 for(const b of all('[data-menu]'))b.onclick=()=>showMenuTab(b.dataset.menu)
 for(const b of all('[data-macro]'))b.onclick=()=>inspect(b.dataset.macro)
 for(const b of all('[data-tire]'))b.onclick=()=>setTire(b.dataset.tire)
 for(const b of all('[data-layer]'))b.onclick=()=>{closeMenu();V.windMode(true,b.dataset.layer)}
 for(const b of all('#flapModes [data-flow]'))b.onclick=()=>{
   closeMenu()
   const chosen=b.dataset.flow
   if(chosen==='pair')V.windMode(true,'rear',true)
   else V.setWing(chosen==='open')
 }
 $('helmet').onclick=()=>helmet(!showHelmet)
 $('play').onclick=()=>setPlayback(!state.paused)
 $('speed').oninput=e=>{V.windSpeed(+e.target.value)}
 $('progress').oninput=e=>changeLevel(+e.target.value*.01,true)
 for(const b of all('[data-level]'))b.onclick=()=>changeLevel(Number(b.dataset.level)*.01,false)
 $('catalog').onclick=()=>panel.hidden?catalog():closePanel()
 $('return').onclick=back;$('close').onclick=closePanel
 pb.onclick=panelClick
 $('find').onclick=()=>{
  const input=$('search')
  if(!input)return
  const label=input.closest('label')
  const show=label.hidden
  label.hidden=!show;attr($('find'),'aria-expanded',show)
  if(show){pb.scrollTop=0;input.focus()}
  else{query=input.value='';$('results').innerHTML=results()}
 }
 $('compare').onclick=compare
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('full').onclick=async()=>{
   try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else await document.documentElement.requestFullscreen()
   }catch{$('full').hidden=true}
 }
 document.addEventListener('fullscreenchange',fullState)
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-drs]'))flip()
 })
 document.addEventListener('pointerdown',e=>{
   overMenu=!!popup&&!e.target.closest('#tools')
   if(overMenu)closeMenu()
   hideHover()
 },true)
 document.addEventListener('focusin',e=>{
   if(popup&&!e.target.closest('#tools'))closeMenu()
 })
 document.addEventListener('keydown',shortcuts)
 let pull=null
 panel.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button||!$('handle').offsetHeight||!e.target.matches('#handle,.drawerHead,#breadcrumb'))return
   panel.setPointerCapture(e.pointerId)
   pull={y:e.clientY,id:e.pointerId}
 })
 panel.addEventListener('pointermove',e=>{
   if(pull?.id!==e.pointerId)return
   panel.style.translate='0 '+Math.max(0,e.clientY-pull.y)+'px'
 })
 function release(e){
   if(pull?.id!==e.pointerId)return
   const dy=Math.max(0,e.clientY-pull.y)
   pull=null;panel.style.removeProperty('translate')
   if(e.type==='pointerup'&&dy>52)closePanel()
   else if(dy>0&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
     panel.animate([{translate:'0 '+dy+'px'},{translate:'0 0'}],{duration:170,easing:'ease-out'})
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(name,release)
 window.addEventListener('message',e=>{
   const d=e.data
   if(e.source!==frame.contentWindow||!dialog.open||d?.scope!=='f175')return
   if(Object.hasOwn(shots,d.id))recent=+d.id
   if(d.action==='close')dialog.close()
   if(d.action==='match'&&Object.hasOwn(shots,d.id)){dialog.close();follow(d.id)}
 })
 dialog.addEventListener('close',()=>{
   frame.removeAttribute('src');V.suspend(false)
   $('compare').focus({preventScroll:true})
 })
 hold.onpointerdown=e=>{
   if(e.button||state.view!=='photo')return
   hold.setPointerCapture(e.pointerId);holdReal(true)
 }
 hold.onlostpointercapture=hold.onpointerup=hold.onpointercancel=hold.onblur=()=>holdReal(false)
 hold.onkeydown=e=>{
   if(state.view==='photo'&&(e.key===' '||e.key==='Enter')){e.preventDefault();holdReal(true)}
 }
 hold.onkeyup=()=>holdReal(false)
 hold.oncontextmenu=e=>e.preventDefault()
 hold.onclick=()=>{if(state.view!=='photo'&&state.shot)follow(photoId(state.shot))}
 window.addEventListener('blur',()=>{hideHover();holdReal(false)})
 window.addEventListener('hashchange',readDeepLink)
 readDeepLink()
}
function start(){
 try{
  K=build()
  V=viewer(K,canvas,{air,panel:()=>!panel.hidden,disassembled:()=>mode==='parts',
    state:update,pose:choosePose,spin:on=>pressed('spin',on),
    over:hover,out:hideHover,select:pick,scale:zoomClass,photoSize})
  setMode('car')
  bind()
  requestAnimationFrame(()=>{
    body.dataset.ready='yes'
  })
 }catch(err){
  console.error(err)
  $('loader').classList.add('failed')
  const msg=$('loader').querySelector('p')
  msg.className='';msg.textContent='请开启浏览器硬件加速，使用支持 WebGL 2 的浏览器。'
 }
}
initIcons()
requestAnimationFrame(()=>setTimeout(start,0))
