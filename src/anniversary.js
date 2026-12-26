// The fin is a single continuous print. Coordinates in this file are mm.
// The 1947–2022 inscription, the numeral and the horse read normally from
// either side. The leading edge of the Italian stripe follows the bodywork.
const paths={
  '1':'M1.3 3.5 4.3 1H5V11M1.7 11H8.1',
  '9':'M1.6 10.8H3.8Q8.1 10.8 8.1 5.9L8 4.1Q8 .85 4.68 .85Q1.13 .85 1.13 4.1T4.5 7.15Q6.36 7.15 8 5.45',
  '4':'M6.8 11V1H5.8L.72 7.47V8.17H8.65',
  '7':'M1 1.1H8.33V1.72L3.35 11.3',
  '-':'M1.88 6.5H7.28',
  '2':'M1.34 3.85Q1.34 .91 4.8 .91Q8.18 .91 8.18 3.53Q8.18 5.14 6.59 6.22L2.35 9.29Q1.46 9.91 1.27 11H8.44',
  '0':'M1.15 4.65Q1.15 .82 4.65 .82Q8.15 .82 8.15 4.65V7.35Q8.15 11.18 4.65 11.18Q1.15 11.18 1.15 7.35Z'
}
// A separate Cavallino silhouette keeps the slender mane, hooves and tail
// clear in that small circular counter, independent of device fonts.
function cavallino(c){
 c.save()
 c.translate(60.4,73.6)
 c.scale(.181,.179)
 prancingHorse(c)
 c.restore()
}
export function prancingHorse(c){
 c.fill(new Path2D(
 'M54 18Q55 14 50 9Q59 10 61 13L67 3L72 14'+
 'Q87 16 93 24L103 25L98 28Q106 31 113 42L105 39Q112 46 115 59L110 55'+
 'Q116 63 113 72L109 67L111 79L104 74L102 85Q104 92 115 97L124 99'+
 'Q144 94 141 76Q140 65 141 56Q144 42 157 38Q148 43 148 55'+
 'Q149 65 152 75Q158 95 139 104L142 104Q140 109 129 111'+
 'Q133 126 121 137L113 143L103 151Q104 164 98 172L86 187L79 197L67 197'+
 'L73 189L79 187Q86 182 90 174L95 159L93 155L81 163L60 166L48 169H38'+
 'L42 162L52 160L56 161L73 155L84 145L85 143Q81 133 88 125'+
 'Q67 118 54 101Q49 94 40 91L20 86L21 101L26 107L23 114L15 110'+
 'L15 104L10 86L7 82Q7 75 15 74L42 77L27 70L17 58L10 60L3 56L9 49'+
 'L18 49L25 53L37 62L56 65Q68 54 73 43L67 39L57 44L47 43L34 47'+
 'L29 44L31 39L28 35L38 31L45 24Z'))
}
function monogram(c){
 c.fillStyle='#fff'
 // Split upper stroke, main diagonal and the short upper return of the 5.
 c.fill(new Path2D('M65.4 1 H154.6 L145.2 18.45 H55.96 Z M10.5 20.4 H98.6 L22.5 137.6 H1.36 L66 37.9 H1.1 Z M46.3 40.3 H61.78 L51.75 55.65 L41.21 49.46 Z'))
 // The open sweep is deliberately separate from the diagonal.
 c.fill(new Path2D('M85.2 45.04 C108.35 47.4 124.65 67.11 124.65 90.43 C124.65 116.42 104.06 137.55 77.38 137.55 Q55.68 137.55 41.92 122.38 L52.06 106.72 Q61.45 119.8 77.08 119.8 C93.8 119.8 106.99 106.49 106.99 90.48 C106.99 74.43 93.65 62.03 79.41 62.03 L74.18 62.03 Z'))
 cavallino(c)
 c.save()
 c.translate(-9.1,130.66)
 c.rotate(-.9953)
 c.scale(.945,.806)
 c.lineWidth=1.86
 c.lineJoin='round'
 c.strokeStyle='#fff'
 for(const ch of '1947-2022'){
   c.stroke(new Path2D(paths[ch]))
   c.translate(ch==='-'?9.12:10.18,0)
 }
 c.restore()
}
function artwork(c,w,h,s){
 // The final fifth of the texture is reserved for the feathered dark tail.
 // Keep all of the type and Italian stripe in the undistorted part.
 c.scale(w/500,h/246)
 c.translate(-290,1041)
 c.scale(1,-1)
 const fade=c.createLinearGradient(318,825,790,825)
 fade.addColorStop(0,'#0c1019')
 fade.addColorStop(.366,'#10121c')
 fade.addColorStop(.535,'#120c15')
 fade.addColorStop(.793,'rgba(33,1,12,.69)')
 fade.addColorStop(.919,'rgba(42,0,7,.28)')
 fade.addColorStop(1,'rgba(53,0,10,0)')
 c.fillStyle=fade
 c.fill(new Path2D('M319 837 L393 957 Q421 1008 474 1025 Q493 1033 518 1048 H799 V832 L705 838 H319Z'))
 // Thin scarlet slash ahead of the commemorative emblem.
 c.fillStyle='rgba(143,6,28,.54)'
 c.fill(new Path2D('M334 838 H340 L398 938 H392Z'))
 c.save()
 c.transform(1,0,.542,1,319-.542*838,0)
 const colors=s>0?['#00955e','#fdfdfb','#e60616']:['#e60616','#fdfdfb','#00955e']
 colors.forEach((color,i)=>{
   c.fillStyle=color
   c.fillRect(i*123.9,813,124.25,25.35)
 })
 c.restore()
 c.translate(s>0?431:593,995)
 c.scale(s,-1)
 monogram(c)
}
export function finPrint({decal,T},hood,side,section,s){
 const {smoothstep}=T.MathUtils
 const print=decal(hood,(c,w,h)=>artwork(c,w,h,s),(u,v)=>{
   // Retain ~4 px per mm in the artwork and only compress the plain fade.
   const x=.290+.5*u+.365*smoothstep(u,.813,1)
   const h=section(x).h
   // Concentrate samples on the small rolled radius at the crest.
   const y=h-(h-.795)*(1-v)**1.64
   const point=side(x,y,s,.00108*smoothstep(h-y,0,.002))
   point[1]+=.00039*smoothstep(v,.964,1)
   return point
 },2048,1024,156,55)
 const {uv,position:p}=print.geometry.attributes
 for(let i=0;i<uv.count;i++)uv.setY(i,(p.getY(i)-.795)/.246)
 print.name='1947 – 2022'
 print.material.name='75th anniversary · '+(s>0?'port':'starboard')
 print.material.alphaTest=.001
 print.material.roughness=.361
 print.material.metalness=.017
 print.renderOrder=-1
}
