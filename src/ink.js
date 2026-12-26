// Painted graphics are projected onto the same splines as the body panels.
export function ink(K){
 const path=(c,d,col,stroke,w=1)=>{const p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}}
 function shell(c,w,h){
  c.scale(w/256,h/256);c.lineJoin='round'
  path(c,'M65 231L58 195L14 169C-4 84 48 13 128 13S260 84 242 169L198 195L191 231H144Q128 241 112 231Z','#d51c19','#fff',6.9)
  path(c,'M80 211L76 184L31 160Q23 139 32 113L94 175L35 103Q40 78 58 66L106 171L65 58Q81 42 102 40L119 171L112 36Q128 31 144 36L137 171L154 40Q175 42 191 58L150 171L198 66Q216 78 221 103L162 175L224 113Q233 139 225 160L180 184L176 211H142Q128 222 114 211Z','#ffba0c')
 }
 function shield(c,w,h,rectangle=false){
  c.scale(w/256,h/320);c.lineJoin='round'
  if(rectangle)path(c,'M8 9H248V311H8Z','#ffce03','#161619',10)
  else path(c,'M7 16Q128 -3 249 16Q251 265 128 310Q5 265 7 16Z','#ffce03','#101215',10)
  path(c,'M13 20Q126 4 244 20V36Q127 20 13 36Z','white')
  path(c,'M13 20L90 14V30L13 36Z','#008955');path(c,'M167 14L244 20V36L167 30Z','#db1a13')
  path(c,'M133 221C132 193 105 181 109 158L87 159L77 131L67 132L72 123L85 122L94 146L109 140L92 131L88 115L72 107L80 102L98 106L103 121L119 121C130 103 137 97 124 79L117 88L91 93L86 81L106 58L103 43L114 51L120 40L123 52Q141 49 151 59L142 58L167 71L155 68L171 86L157 79Q167 100 152 120L146 145L152 156Q174 153 175 174Q187 178 179 151C174 132 186 108 203 109Q185 123 193 138Q211 181 175 186L167 200L177 216L156 237L144 236L161 214L145 203L143 218L127 247L112 247L122 238Z','#101014')
  c.fillStyle='#101014';c.font='bold italic 39px Georgia';c.textAlign='center';if(rectangle){c.font='bold 47px Georgia';c.fillText('Ferrari',128,293)}else c.fillText('S    F',128,269)
 }
 function number(c,w,h){
  c.scale(w/240,h/160);c.lineJoin='round'
  const p=new Path2D('M5 55L49 9H84L90 123H104Q112 140 126 151H7V123H47L44 56L6 90ZM229 8L230 42H178Q138 42 136 81C147 61 164 57 185 58C220 58 235 73 235 104C235 141 207 153 169 153C123 153 99 132 99 86C99 35 122 8 172 8ZM139 103C139 120 156 123 170 123C187 123 200 117 200 104C200 89 187 85 169 85Q142 85 139 103Z')
  c.fillStyle='#0a0b14';c.fill(p,'evenodd');c.strokeStyle='#fff';c.lineWidth=3.2;c.stroke(p)
 }
 function santander(c,w,h,body=false){
  c.scale(w/1040,h/182)
  c.save()
  if(body)c.scale(1.18,.973)
  path(c,'M75 14C59 44 112 64 94 100Q91 111 84 115C94 90 57 73 55 52Q31 84 62 109L67 129Q57 118 47 104C-24 119 13 171 78 169C149 167 172 115 111 103C125 71 76 45 75 14Z','#fff')
  c.restore()
  c.font='bold 150px Arial';c.fillStyle='#fff';c.fillText('Santander',body?194:170,151,body?835:850)
 }
 function aws(c,w,h){
  c.scale(w/350,h/206);c.font='bold 168px Arial';c.fillStyle='#fff';c.fillText('aws',12,128,325)
  path(c,'M33 148Q145 211 297 147L284 142L325 131L311 168L305 155Q152 239 33 148Z','#fff')
 }
 function horse(c,w,h){shield(c,w,h,true)}
 function santanderIcon(c,w,h){
  c.scale(w/166,h/182)
  path(c,'M77 5C44 41 114 69 84 107C93 79 44 58 54 39C21 80 78 97 65 126C61 108 42 97 42 78L45 68C35 79 34 94 38 102C-16 122 12 173 81 173C149 174 185 120 119 101C125 68 66 32 77 5Z','#fff')
 }
 function palantir(c,w,h){
  c.scale(w/760,h/112);c.fillStyle='#fff'
  const p=new Path2D('M52 2A50 46 0 1 1 51.99 2M52 19A32 29 0 1 1 51.99 19M13 84L52 96L91 84V99L52 111L13 99Z')
  c.fill(p,'evenodd');c.font='bold 126px Arial';c.fillText('Palantir',129,96,624)
 }
 function velas(c,w,h){
  c.scale(w/640,h/320)
  path(c,'M205 3H257L326 117L395 3H440L334 172H313Z M287 3H361L326 63Z','#fff')
  c.fillStyle='#fff';c.font='bold 153px Arial';c.textAlign='center';c.fillText('V E L Δ S',320,309,624)
 }
 function omr(c,w,h){
  c.scale(w/400,h/162)
  c.fillStyle='#fff'
  c.fill(new Path2D('M83 4A78 78 0 1 1 82.9 4M83 20A62 62 0 1 1 82.9 20M31 109L83 24L135 109Z M163 33L190 11V155H163Z M201 30L229 8V155H201Z M239 28L269 7V155H239Z M277 7H341C402 7 401 93 355 99L397 155H361L309 80H335C361 80 361 33 335 33H304V155H277Z'),'evenodd')
 }
 function rayban(c,w,h){
  c.scale(w/520,h/222);c.lineJoin='round';c.lineCap='round'
  // Independent filled outlines keep the tapered handwritten strokes when
  // seen across the transition between the convex shoulder and the sill.
  path(c,'M5 58Q54 14 133 13C183 11 174 60 76 119L139 163L121 180L64 140L53 191L38 199L43 130L28 120L48 106L56 55L75 47L68 95C145 53 162 20 82 41Q42 52 6 82Z','#fff')
  c.lineWidth=11.8;c.strokeStyle='#fff'
  c.stroke(new Path2D('M142 113C132 98 92 152 110 151Q124 149 153 111C144 133 134 165 186 107Q159 173 218 108L186 205L192 209L219 117'))
  path(c,'M230 117Q248 97 268 109Q254 128 230 117Z','#fff')
  path(c,'M275 170C287 116 303 6 331 4C361 2 368 42 319 97C388 67 327 148 280 176ZM307 90C337 53 348 20 331 22Q323 24 307 90ZM295 145Q324 124 330 109Q320 106 301 122Z','#fff')
  c.lineWidth=11.4
  c.stroke(new Path2D('M383 102C373 83 338 140 354 137C367 136 397 88 390 105Q372 156 430 94L412 134Q473 65 456 104Q440 142 507 92'))
 }
 return {shell,shield,number,santander,aws,horse,palantir,santanderIcon,velas,omr,rayban}
}
