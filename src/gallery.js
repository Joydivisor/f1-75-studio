import data from './photos.json'
import poses from './angles.json'
import {initIcons} from './icons.js'
const $=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s))
const {photos}=data
const embedded=parent!==window,frame=$('frame'),field=$('field'),app=frame
const real=$('real').querySelector('img'),model=$('simulated').querySelector('img')
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
let mode='swipe',sel=0,part=50,zoom=1,w=0,h=0,tx=0,ty=0,generation=0
const pointers=new Map()
let swipe=false,pan=null,grip=null
function send(action){
 if(embedded)parent.postMessage({scope:'f175',action,id:photos[sel].id},'*')
 else if(action!=='selected')location.href='../index.html'+(action==='match'?'#photo-'+photos[sel].id:'')
}
function sync(){
 tx=clamp(tx,w*(1-zoom),0);ty=clamp(ty,h*(1-zoom),0)
 frame.style.setProperty('--x',tx+'px');frame.style.setProperty('--y',ty+'px')
 frame.style.setProperty('--factor',zoom)
 frame.classList.toggle('zoomed',zoom>1.001)
 $('reset').hidden=zoom<1.001
}
function scale(k,u=.5,v=.5){
 const prev=zoom;zoom=clamp(k,1,6)
 tx=w*u-(w*u-tx)*zoom/prev
 ty=h*v-(h*v-ty)*zoom/prev
 sync()
}
function layout(){
 const ratio=1500/poses[photos[sel].id].window[0],n=mode==='pair'?2:1
 const beside=n===2&&field.clientWidth/field.clientHeight>ratio
 frame.classList.toggle('beside',beside)
 const X=field.clientWidth,Y=field.clientHeight
 const gap=Number.parseFloat(getComputedStyle(frame).getPropertyValue('--gap'))
 const prev=Math.max(1,w)
 w=beside?Math.min((X-gap)*.5,Y*ratio):Math.min(X,(Y-(n-1)*gap)*ratio/n)
 h=w/ratio
 tx*=w/prev;ty*=w/prev
 frame.style.setProperty('--w',w+'px');frame.style.setProperty('--h',h+'px')
 sync()
}
function split(x){
 part=clamp(x,0,100);frame.style.setProperty('--split',part+'%')
 frame.classList.toggle('left-edge',part<=12)
 frame.classList.toggle('right-edge',part>=88)
 $('divider').setAttribute('aria-valuenow',Math.round(part))
}
function load(){
 const {id,name,seq}=photos[sel],rev=++generation,outline=mode==='outline'
 delete document.body.dataset.ready
 const photosrc='photo/p'+id+'.jpg'
 if(real.getAttribute('src')!==photosrc)real.src=photosrc
 model.src=outline?'geometry/o'+id+'.svg':'studio/s'+id+'.jpg'
 real.alt=name+' · 法国站实拍'
 model.alt=name+(outline?' · 三维轮廓':' · 影棚模型')
 $('which').textContent=outline?'模型轮廓':'模型'
 const note=$('loading')
 note.hidden=true;note.textContent='载入中'
 const timeout=setTimeout(()=>{if(rev===generation)note.hidden=false},350)
 Promise.all([real.decode(),model.decode()]).then(()=>{
    clearTimeout(timeout)
    if(rev!==generation)return
    note.hidden=true
    document.body.dataset.ready=seq+'-'+mode
 }).catch(()=>{
    clearTimeout(timeout)
    if(rev!==generation)return
    note.hidden=false;note.textContent='图片未载入，请保留 compare 文件夹。'
 })
}
function changeLayout(name){
 mode=name
 frame.dataset.mode=name
 $('layout').style.setProperty('--index',{swipe:0,pair:1,outline:2}[name])
 for(const b of all('[data-layout]'))b.setAttribute('aria-pressed',b.dataset.layout===mode)
 layout();load()
}
function choose(i){
 sel=(i+photos.length)%photos.length
 const f=photos[sel]
 $('source').href=f.source
 $('label').textContent=f.name
 all('[data-index]').forEach((b,k)=>{
    b.setAttribute('aria-pressed',sel===k)
    if(k===sel){
      const rail=$('thumbs')
      rail.scrollLeft=b.offsetLeft-rail.clientWidth*.5+b.clientWidth*.5
    }
 })
 zoom=1;tx=ty=0;split(50)
 layout();load();send('selected')
 if(!embedded){try{history.replaceState(null,'','#'+f.id)}catch{}}
}
function locationInPane(e){
 const box=$('simulated').getBoundingClientRect()
 const q=mode==='pair'&&e.clientX>=box.left&&e.clientY>=box.top?box:$('real').getBoundingClientRect()
 return {u:clamp((e.clientX-q.left)/w,0,1),v:clamp((e.clientY-q.top)/h,0,1)}
}
function two(){
 const [a,b]=Array.from(pointers.values())
 return [Math.hypot(a.x-b.x,a.y-b.y),{clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2}]
}
app.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 const target=e.target.closest('#divider')
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 app.setPointerCapture(e.pointerId)
 if(pointers.size===2){
   swipe=false;pan=null
   const [distance,at]=two()
   grip={distance:Math.max(1,distance),zoom,at,...locationInPane(at)}
 }else if(pointers.size===1){
   swipe=mode==='swipe'&&(!!target||zoom<=1)
   if(swipe)split(locationInPane(e).u*100)
   else pan={x:e.clientX,y:e.clientY,tx,ty}
 }
 app.classList.add('moving')
})
app.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(pointers.size>=2&&grip){
    const [d,at]=two()
    scale(grip.zoom*d/grip.distance,grip.u,grip.v)
    tx+=at.clientX-grip.at.clientX;ty+=at.clientY-grip.at.clientY;grip.at=at;sync()
 }else if(swipe)split(locationInPane(e).u*100)
 else if(pan){tx=pan.tx+e.clientX-pan.x;ty=pan.ty+e.clientY-pan.y;sync()}
})
function up(e){
 pointers.delete(e.pointerId);grip=pan=null;swipe=false
 if(!pointers.size)app.classList.remove('moving')
 if(pointers.size===1)pan={...Array.from(pointers.values())[0],tx,ty}
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])app.addEventListener(type,up)
app.addEventListener('wheel',e=>{
 e.preventDefault()
 const p=locationInPane(e);scale(zoom*Math.exp(-e.deltaY*.0017),p.u,p.v)
},{passive:false})
app.addEventListener('dblclick',e=>{
 if(e.target.closest('#divider'))return split(50)
 const p=locationInPane(e);scale(zoom>1.02?1:2.75,p.u,p.v)
})

$('prev').onclick=()=>choose(sel-1)
$('next').onclick=()=>choose(sel+1)
$('back').onclick=()=>send('close')
$('match').onclick=()=>send('match')
$('reset').onclick=()=>{scale(1);split(50)}
$('divider').onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
 e.stopPropagation();e.preventDefault()
 split(e.key==='Home'?0:e.key==='End'?100:part+(e.key==='ArrowLeft'?-2:2))
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const keys={
   ArrowLeft:()=>choose(sel-1),ArrowRight:()=>choose(sel+1),
   '+':()=>scale(zoom*1.28),'=':()=>scale(zoom*1.28),'-':()=>scale(zoom/1.28),'0':()=>scale(1),
   '1':()=>changeLayout('swipe'),'2':()=>changeLayout('pair'),'3':()=>changeLayout('outline'),
   Escape:()=>zoom>1?scale(1):send('close')
 }
 if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
})
initIcons()
$('thumbs').innerHTML=photos.map((f,i)=>'<button data-index="'+i+'" aria-label="'+f.seq+' '+f.name+'" title="'+f.name+'"><img src="thumb/t'+f.id+'.jpg" draggable="false" alt=""></button>').join('')
for(const b of all('[data-index]'))b.onclick=()=>choose(+b.dataset.index)
for(const b of all('[data-layout]'))b.onclick=()=>changeLayout(b.dataset.layout)
const initial=()=>choose(Math.max(0,photos.findIndex(f=>String(f.id)===location.hash.slice(1))))
initial()
if(matchMedia('(orientation:portrait) and (max-width:880px)').matches)changeLayout('pair')
window.addEventListener('hashchange',initial)
new ResizeObserver(layout).observe(field)
