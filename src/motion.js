function eased(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
// Absolute offsets: reversing the scrubber cannot accumulate drift.
export function offset(p,t){
 const {cat,delta,id}=p.userData,sign=/[RL]\d*$/.test(id)?(/R\d*$/.test(id)?1:-1):0
 const first={
  chassis:id==='bonnet'||id.startsWith('cowlGill')?[.34,1.01,0]:id==='nose'||id.startsWith('noseCam')?[-.38,.18,0]:id==='tcamera'||id==='airbox'?[.03,.52,-.15]:id==='crash'?[.63,0,0]:[0,0,0],
  sidepods:[0,.47,sign*.94],cockpit:[-.14,.82,0],power:[.34,.08,0],wheels:[0,0,sign*.88],suspension:[0,.05,sign*.34],
  floor:[0,-.69,0],frontWing:[-1.24,0,0],rearWing:[1,.25,0]
 }[cat]
 const delay=({power:.135,cockpit:.09,suspension:.116,chassis:.046,sidepods:.04})[cat]||0
 const u=eased((t-delay)/(.53-delay)),v=eased((t-.53)/.47)
 return first.map((n,i)=>n*u+(delta[i]-(i===0&&cat==='frontWing'?.74:0))*v)
}
