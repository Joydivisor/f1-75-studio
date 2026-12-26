import {prancingHorse} from './anniversary.js'
// Sidepod prints as independent filled outlines. The long tailed script
// is laid out in a flat plane before the double curvature is applied.
export function freight(c,w,h){
 c.scale(w/344,h/92)
 c.fillStyle='#fff';c.strokeStyle='#fff';c.lineWidth=14
 c.lineJoin='round'
 c.stroke(new Path2D('M83 14H34Q12 14 12 36V55Q12 78 34 78H83 M155 78H113Q94 78 94 60V44Q94 27 111 27H139Q155 27 155 44V51H94'))
 c.fill(new Path2D('M162 21H181L210 64Q212 67 214 64L243 21H261L225 74Q221 80 212 80T199 74Z M232 79L268 24Q273 17 281 17Q288 17 294 24L333 79H314L281 31L294 79Z'))
}
export function eyewear(c,w,h){
 c.scale(w/537,h/267)
 c.translate(-527,-84)
 c.fillStyle='#fff'
 const path=d=>c.fill(new Path2D(d),'evenodd')
 // The long entry flourish wraps over the outer shoulder.
 path('M537 220L541 194Q545 185 571 173C619 150 677 132 707 143C729 150 731 173 708 202Q685 232 645 260L643 283L714 320Q723 324 715 335Q708 344 698 338L643 310L641 331L624 344L626 300L596 282L629 260L641 175Q651 169 662 168L648 247C692 213 712 178 702 164C686 141 591 188 537 220Z')
 path('M724 245Q728 250 727 264Q737 262 747 238L762 234L758 255Q768 250 777 229L795 225Q785 270 779 341L761 343Q762 298 769 261Q747 289 739 269Q713 302 710 278Q690 302 679 297Q666 291 688 263Q704 244 724 245Z M712 258Q699 259 692 275Q689 290 706 270Z')
 path('M803 235C804 224 821 217 830 219C843 221 831 238 816 242Q800 247 803 235Z')
 // Sunglasses-script B, including its two counters.
 path('M844 247Q856 219 872 138C884 75 948 87 941 128Q939 145 900 174Q883 187 901 192Q928 202 922 215Q915 225 889 246Q866 264 853 282Q836 272 853 256Q899 214 899 210Q899 203 877 193Q867 227 860 241Z M881 175Q887 158 891 130C898 96 931 102 918 132Q913 143 881 175Z')
 path('M979 189Q981 194 979 203Q986 200 994 184L1006 181L1004 195Q1034 153 1036 179C1036 194 1040 198 1055 196Q1050 215 1030 212Q1021 210 1022 195Q1008 211 994 220L982 226L984 212Q970 225 964 218Q960 216 959 213Q935 236 923 235Q909 235 931 213Q955 191 979 189Z M964 202Q956 202 939 219Q945 221 964 202Z')
}

export function scudetto(c,w,h,plate=false){
 c.scale(w/256,h/320)
 c.lineJoin='round'
 const black='#11121a'
 const shape=plate?'M9 10H247V310H9Z':'M8 26Q69 10 128 7Q195 12 248 26Q267 233 128 312Q-11 233 8 26Z'
 c.lineWidth=7.1
 c.fillStyle='#ffcd02'
 c.strokeStyle=black
 c.fill(new Path2D(shape));c.stroke(new Path2D(shape))
 c.save()
 c.clip(new Path2D(shape))
 c.lineWidth=8.4
 const edge=new Path2D(plate?'M10 15H246':'M6 29Q71 13 128 10Q195 15 250 29')
 for(const color of ['#008e57','#fff','#d11123',black]){
   c.strokeStyle=color;c.stroke(edge);c.translate(0,7.1)
 }
 c.restore()
 c.fillStyle=black;c.save()
 c.translate(54,plate?50:45);c.scale(.95,plate?.97:1.045)
 prancingHorse(c);c.restore()
 if(plate){
   c.font='bold 46px Georgia';c.textAlign='center'
   c.fillText('Ferrari',128,291,213)
   c.fillRect(53,258,156,3)
 }else{
   c.font='italic bold 41px Georgia'
   c.fillText('S',89,269);c.fillText('F',143,269)
 }
}

export function jet(c,w,h){
 c.scale(w/640,h/118)
 c.fillStyle='#fff';c.font='78px Arial'
 c.fillText('VISTA',9,92,276)
 c.fillText('JET',404,92,218)
 c.fill(new Path2D('M209 105L319 48L365 46L461 7L390 59L354 88L349 65Z'))
}
export function bearings(c,w,h){
 c.scale(w/450,h/154);c.fillStyle='#fff'
 c.fill(new Path2D('M10 9H153V48H97V38H67V60H153V143H10V105H67V115H97V91H10Z M164 9H220V53L260 9H312L253 69L313 143H246L220 101V143H164Z M317 9H444V46H376V61H425V95H376V143H317Z'))
}
export function plugs(c,w,h){
 c.scale(w/400,h/180)
 c.fillStyle='#fff'
 c.font='900 144px Arial';c.textAlign='center';c.fillText('NGK',200,112,386)
 c.font='bold 57px Arial';c.fillText('SPARK PLUGS',200,174,378)
}
