// Print the same photo / studio pairs as the interactive gallery.
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {photos}=require('../src/photos.json'),angles=require('../src/angles.json')
const dir='preview/studio',pairs=dir+'/pairs'
const brand=fs.readFileSync('src/template.html','utf8').match(/<button class="apex"[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1]
const css=`
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Microsoft YaHei',sans-serif;color:#15161a;background:#f8f9fb;padding:36px}
header,footer,div{display:flex;align-items:center}
header{gap:24px;margin:0 0 27px;font-weight:600;font-size:28px}
header svg{width:159px}
em{height:32px;width:2px;background:#d8dbdf}
span{margin-left:auto;color:#464a50;font-size:19px;font-weight:550}
section{position:relative;border-radius:19px;overflow:hidden;margin-top:13px}
img{display:block;width:100%;height:auto}
b{position:absolute;left:20px;top:20px;font-weight:550;background:#121419c9;border:1px solid #ffffff2b;color:white;border-radius:24px;padding:8px 18px;font-size:16px}
footer{margin-top:24px;font-size:15px;color:#63676f;gap:15px}
footer span{font-size:15px;color:#63676f;font-weight:400}
div{display:grid;grid-template-columns:1fr 1fr;gap:14px}
h2{display:grid;grid-template-columns:1fr 1fr;font-size:21px;gap:14px;margin:0}
.overview header{margin-bottom:26px}
.overview section{margin-top:12px;border-radius:14px}
`
function plate(rows,grid=false){
 const ids=rows.map(f=>f.code).join(' · ')
 const title=grid?'法国站实车对照':rows[0].name
 const number=grid?'F1-75　 /　 2022 FRANCE':rows[0].seq+'　/　12'
 const header='<header>'+brand+'<em></em>Ferrari F1-75　'+title+'<span>'+number+'</span></header>'
 const cells=rows.map(f=>{
  const keys=['photo/p','studio/s']
  const pair=keys.map((k,i)=>'<section><img src="'+k+f.id+'.jpg">'+(grid?'':'<b>'+(i?'三维模型':'法国站实拍')+'</b>')+'</section>').join('')
  return grid?'<div>'+pair+'</div>':pair
 }).join('')
 const labels=grid?'<h2><strong>法国站实拍</strong><strong>三维模型</strong></h2>':''
 const foot='<footer>实拍 © nabtifal　 ·　 Wikimedia Commons　 ·　 CC BY 2.0　 ·　 局部裁切<span>2022 French Grand Prix　 /　 '+ids+'</span></footer>'
 return '<style>'+css+'</style><body class="'+(grid?'overview':'')+'">'+header+labels+cells+foot+'</body>'
}
;(async()=>{
 fs.mkdirSync(pairs,{recursive:true})
 const b=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true})
 try{
  const p=await b.newPage({viewport:{width:1540,height:540},deviceScaleFactor:1.5,offline:true})
  await p.goto(pathToFileURL(path.resolve('compare','index.html')).href)
  async function save(rows,dest,grid){
   await p.setContent(plate(rows,grid))
   await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
   await p.screenshot({fullPage:true,type:'jpeg',quality:95,path:dest})
  }
  for(const f of photos)await save([f],pairs+'/'+f.seq+'.jpg',false)
  await save([0,1,3,9].map(i=>photos[i]),dir+'/comparison.jpg',true)
  console.log('Offline comparison sheets',photos.length,'and one overview')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
