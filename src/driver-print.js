import {ink} from './ink.js'
import {richardMille,pirelli150} from './livery-marks.js'

// The embroidery and quilt lines are drawn in developed garment coordinates.
export const scarlet='#e71c26',dark='#303036',white='#fffdf6'
export function stamp(c,draw,x,y,w,h,a=0){
  c.save();c.translate(x,y);c.rotate(a);c.translate(-w/2,-h/2)
  draw(c,w,h);c.restore()
}
export function text(c,value,x,y,w,h,col=white,a=0,font='bold 100px Arial'){
  c.save();c.translate(x,y);c.rotate(a);c.textAlign='center';c.textBaseline='middle';c.font=font
  const t=c.measureText(value)
  c.scale(w/t.width,h/(t.actualBoundingBoxAscent+t.actualBoundingBoxDescent))
  c.fillStyle=col;c.fillText(value,0,(t.actualBoundingBoxAscent-t.actualBoundingBoxDescent)/2)
  c.restore()
}
export function cat(c,w,h){
  c.scale(w/142,h/78)
  c.fillStyle=white
  c.fill(new Path2D('M3 24Q6 21 11 21L13 17L20 16L21 11L25 13L28 11L29 17C42 19 47 29 65 34Q77 36 84 41C99 45 104 30 113 16Q119 5 135 1C141 0 140 6 135 8Q118 14 115 25Q105 51 93 51C101 63 114 61 125 72Q126 77 116 75Q99 65 85 64Q76 63 73 55Q57 50 41 41Q30 37 24 33L18 33Q18 46 12 47L4 48Q1 45 9 40L11 33L6 31Q2 30 3 24Z'))
}
export function quilt(c,w,y,d=1){
  c.save()
  const g=c.createLinearGradient(0,y-7,0,y+7)
  for(const [u,v] of [[0,0],[.38,.035],[.51,.29],[.68,.10],[1,0]])g.addColorStop(u,'rgba(44,3,16,'+v*d+')')
  c.fillStyle=g;c.fillRect(-w/2,y-7,w,14)
  c.strokeStyle='rgba(255,217,192,.4)';c.lineWidth=.64;c.setLineDash([1.84,1.4])
  c.beginPath();c.moveTo(-w/2,y+.8);c.lineTo(w/2,y+.8);c.stroke()
  c.restore()
}
function dart(c,x,h){
  c.save();c.rotate(Math.PI/2);c.translate(h/2,0);quilt(c,h,-x,.77);c.restore()
}
function block(c,col,w,h){
  c.fillStyle=col;c.fillRect(-w/2,0,w,h)
}
export function uniform(A){
  const {K,fabric}=A
  const logos=ink(K)
  const torso=fabric('Scuderia race suit',826,440,(c,w,h)=>{
    block(c,scarlet,w,h);c.fillStyle=dark;c.fillRect(-w/2,54,w,93)
    c.fillStyle=white;c.fillRect(-w/2,256,w,6.6)
    for(const y of [54,147,248,315,378,421])quilt(c,w,y)
    for(const x of [-244,-171,-67,67,171,244])dart(c,x,h)
    stamp(c,logos.shield,69,101,49,65)
    stamp(c,logos.shell,-72,188,72,69)
    stamp(c,logos.santanderIcon,74,181,40,44)
    text(c,'Santander',74,210,74,13)
    c.save();c.translate(-108,224);c.scale(.1,.1)
    c.fillStyle=white;c.fill(new Path2D('M0 0H144L123 27H0ZM0 41H108L62 142Z M36 66L62 96L74 66Z'),'evenodd');c.restore()
    text(c,'VELAS',-63,231,63,11)
    text(c,'CEVA',74,231,56,14,white,0,'italic bold 100px Arial')
    text(c,'#essereFerrari',66,347,82,8.4)
    c.fillStyle='#791119';c.fillRect(-101,335,34,23)
    c.fillStyle='#e22d32';c.fillRect(-100,336,32,10.5)
    c.fillStyle=white;c.fillRect(-100,346,32,10.5)
    text(c,'16',-45,346,28,14,'#17181b',0,'italic bold 100px Arial')
    for(const s of [-1,1]){
      // Rear shoulder yoke and mid-back Shell panel, split at the closure.
      c.save();c.translate(s*w/2,0)
      stamp(c,logos.shell,0,191,103,98)
      stamp(c,logos.santander,0,283,224,37)
      text(c,'SCUDERIA FERRARI',0,98,224,18)
      c.restore()
    }
    c.fillStyle='rgba(55,6,13,.38)';c.fillRect(-7,38,16,351)
    c.fillStyle='rgba(255,231,202,.23)';c.fillRect(-8.5,38,1.3,351)
    dart(c,-12,h);dart(c,11,h)
  },2.15)
  const arms=[-1,1].map(side=>fabric('Suit sleeve',360,469,(c,w,h)=>{
    block(c,scarlet,w,h)
    c.fillStyle=dark;c.fillRect(-w/2,48,w,248)
    for(const y of [48,141,230,296,371,448])quilt(c,w,y)
    dart(c,-114,h);dart(c,142,h)
    const x=77
    if(side===1){
      stamp(c,logos.aws,x,90,61,37)
      stamp(c,logos.palantir,x,126,76,15)
      stamp(c,pirelli150,x,159,75,13)
      text(c,'apm',x,193,49,18)
      text(c,'MONACO',x,211,41,6.5)
    }else{
      c.save();c.translate(x,0);c.scale(-1,1)
      stamp(c,logos.rayban,0,89,76,33)
      stamp(c,logos.omr,0,131,60,24)
      stamp(c,logos.aws,0,185,69,41);c.restore()
    }
    c.save();c.translate(61,359);c.scale(side,1)
    stamp(c,richardMille,0,0,101,11.5,-Math.PI/2)
    c.restore()
  }))
  const legs=[-1,1].map(side=>fabric('Quilted leg',453,855,(c,w,h)=>{
    block(c,scarlet,w,h)
    for(const y of [72,147,222,297,369,431,493,564,634,703,775,839])quilt(c,w,y)
    for(const x of [-108,-101,105,111])dart(c,x,h)
    c.fillStyle='#ba111e';c.fillRect(-177,373,18,104)
    c.fillStyle='rgba(51,6,16,.11)';c.fillRect(110,222,116,355)
    if(side===1){
      text(c,'16',1,177,80,37,'#18181c',0,'italic 1000 100px Arial')
    }
  },1.63))
  return {torso,arms,legs,logos}
}
