import {Vector3} from 'three'

// The camera target and each marker's anchor are in metres. Label centres
// are relative to the clear area of the screen, first landscape then portrait.
// +X runs from the front of the car to the rear. +Z is the driver's left.
const stations={
 front:{target:[-2.23,.311,.256],dir:[-.355,.50,1],portrait:[-.82,.68,1],w:3.19,h:1.41,small:2.87,
   marks:[[-2.52,.365,.637,[.167,.206,.215,.25],'气流上扬',1],[-2.78,.147,.328,[.244,.94,.308,.824],'车头下压',0]]},
 side:{target:[.091,.508,.489],dir:[-.43,.413,1],portrait:[-.66,.685,1],w:3.91,h:1.58,small:2.95,
   marks:[[.42,.626,.576,[.706,.04,.594,.125],'掠过上缘',0],[-.34,.232,.754,[.327,.944,.298,.81],'绕过收腰',1]]},
 floor:{target:[-.02,.098,.26],dir:[-.086,-1,.47],portrait:[-.69,-1,.32],w:6.92,h:2.97,small:3.95,
   marks:[[-.12,.052,.477,[.405,.15,.773,.30],'窄处加速',1],[2.22,.238,.252,[.879,.784,.317,.933],'扩散器出口',0]]},
 rear:{target:[2.52,.97,.175],dir:[.36,.142,1],portrait:[.815,.11,.8],w:2.72,h:1.27,small:1.89,
   marks:[[2.292,.931,.21,[.33,.277,.228,.328],'活动襟翼',0],[3.04,1.219,.424,[.743,.168,.733,.364],'尾流上扬',1]]},
 pair:{target:[2.292,.919,.197],dir:[.61,.09,1],w:1.51,h:.95,small:1.51,marks:[]}
}
const copy={
 all:'亮点沿着气流移动。点一下车身，放大看气流怎样转向。',
 front:'前翼把空气向上推，空气反过来把车头往下压，前轮在弯中抓得更牢。',
 side:'一股空气进入侧箱，给散热器降温。外侧气流沿上缘和下方的凹面绕向车尾。',
 floor:'底板下的窄道让空气加速、压力降低，把车吸向地面。扩散器再让气流舒展开。',
 rear:'后翼把空气向上推，车尾受到向下的力，过弯更稳。试试打开 DRS。',
 open:'襟翼打开，<em>青色气流</em>穿过翼缝，空气阻力和下压力都减小。',
 pair:'DRS 是后翼减阻系统。襟翼抬起，更多空气从翼缝穿过，阻力和下压力都减小。'
}

export function studyCamera(layer,W,H,cam,box,pair){
 const key=pair?'pair':layer
 const s=stations[key]
 if(!s)return null
 const portrait=W/H<.88
 const dir=new Vector3(...((portrait&&s.portrait)||s.dir)).normalize()
 const up=dir.clone().cross(new Vector3(0,1,0).cross(dir)).normalize()
 const offset=pair?Math.min(48,box.h*.16):0
 const top=pair?offset:box.top
 const bottom=pair?box.h:box.bottom
 const h=pair?box.h:H
 const w=pair?box.w:W
 const width=portrait?s.small:s.w
 const height=Math.max(width*h/w,s.h*h/Math.max(64,bottom-top))
 const target=new Vector3(...s.target).addScaledVector(up,((top+bottom)/h*.5-.5)*height)
 return {target,dir,dist:height/(2*Math.tan(cam.fov*Math.PI/360))}
}

// Only ask the DOM for the space left between the controls when the viewport
// or observation region changes. The canvases share a single optical frame.
export function studyUI(){
 const el=id=>document.getElementById(id)
 const root=document.body,split=el('twins'),marks=el('pointers'),holder=el('screen')
 const controls=[...el('flapModes').querySelectorAll('[data-flow]')]
 const point=new Vector3()
 let previous='',active=[],frame=null,drawn=false
 function apply(s){
   const key=s.wind?s.layer:''
   const flow=s.pair?'pair':s.flap?'open':'closed'
   const id=key+'.'+flow
   if(id===previous)return
   previous=id
   root.dataset.air=key;root.dataset.flow=key?flow:''
   const pair=!!s.pair&&!!key
   split.hidden=!pair
   marks.classList.remove('visible')
   active=[];drawn=false
   marks.replaceChildren()
   el('drs').hidden=!key||!['all','rear'].includes(key)
   if(!key)return
   const textKey=pair?'pair':s.flap&&['all','rear'].includes(key)?'open':key
   el('airText').innerHTML=copy[textKey]
   el('flapModes').style.setProperty('--i',pair?2:s.flap?1:0)
   controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.flow===flow)))
   if(!pair&&stations[key]){
     for(const [x,y,z,centres,label,accent] of stations[key].marks){
       const wing=key==='rear',tip=wing&&!!accent
       const node=document.createElement('div')
       node.className='airMark'+(accent?' accent':'')
       node.innerHTML='<svg aria-hidden="true"><path/><circle r="6" opacity=".18"/><circle r="2.6"/></svg><span></span>'
       const tag=node.lastElementChild
       tag.textContent=wing&&s.flap?(tip?'穿过翼缝':'襟翼抬起'):label
       marks.appendChild(node)
       active.push({node,tag,line:node.querySelector('path'),pos:tip&&s.flap?new Vector3(2.68,.952,.301):new Vector3(x,y,z),centres:tip&&s.flap?[.62,.25,.737,.387]:centres})
     }
   }
 }
 function measure(W,H){
   const top=Math.ceil(el('air').getBoundingClientRect().bottom)+Math.min(24,H*.024)
   const bottom=Math.floor(el('speedControl').getBoundingClientRect().top)-Math.min(26,H*.024)
   const tall=W/H<.99
   const h=Math.max(65,Math.floor((bottom-top)/(tall?2:1))),w=Math.floor(W/(tall?1:2))
   split.classList.toggle('stacked',tall)
   split.style.top=top+'px';split.style.height=h*(tall?2:1)+'px'
   const style=holder.style
   const paired=!split.hidden
   style.setProperty('--fadeTop',Math.max(0,paired?top:top-H*.065)+'px')
   style.setProperty('--imageTop',(paired?top+Math.min(65,h*.17):top+H*.043)+'px')
   style.setProperty('--imageBottom',(paired?bottom-Math.min(65,h*.16):bottom)+'px')
   style.setProperty('--fadeBottom',bottom+'px')
   drawn=false
   return frame={tall,top,bottom,w,h,W,H}
 }
 function annotate(cam,shown){
   if(!shown||!active.length||!frame){
     if(marks.classList.contains('visible'))marks.classList.remove('visible')
     drawn=false;return
   }
   if(drawn)return
   const {W,H,top,bottom}=frame
   const f=Math.max(.44,Math.min(1.6,W/1270,H/842))
   for(const a of active){
     const uv=point.copy(a.pos).project(cam)
     const x=(1+uv.x)*.5*W,y=(1-uv.y)*.5*H
     const size=a.tag.offsetWidth
     const k=W/H<.88?2:0
     const cx=Math.min(W-size/2-12,Math.max(12+size/2,a.centres[k]*W))
     const dy=Math.max(top+9,Math.min(bottom-9,top+a.centres[k+1]*(bottom-top)))-y
     const d=cx>x?1:-1,stem=Math.max(10,17*f)*d
     const dx=cx-x-stem-d*(7+size/2)
     a.node.style.visibility=Math.abs(dy)<12||uv.z>1||x<5||x>W-5||y<top-4||y>bottom+4?'hidden':''
     a.node.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
     a.line.setAttribute('d','M0 0L'+dx+' '+dy+'h'+stem)
     a.tag.style.transform='translate('+(dx+stem+7*d-(d<0?size:0))+'px,'+dy+'px) translateY(-50%)'
   }
   marks.classList.add('visible');drawn=true
 }
 return {apply,measure,annotate}
}
