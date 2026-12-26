import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
const src='src/main.js'
const res=await build({entryPoints:[src],bundle:true,format:'iife',target:'es2021',write:false,loader:{'.bin':'binary'},minify:true,legalComments:'inline'})
const license=readFileSync('node_modules/three/LICENSE','utf8')
const html=readFileSync('src/template.html','utf8').replace('</head>','</head>\n<!-- three.js\n'+license+'-->').replace('/*APPSTYLE*/',()=>readFileSync('src/style.css','utf8')).replace('/*AIRSTYLE*/',()=>readFileSync('src/air.css','utf8'))
const draft=process.argv.includes('--preview')
const file=draft?'work/candidate.html':'index.html'
writeFileSync(file,html.replace('<head>',draft?'<head><base href="../">':'<head>').replace(/<\/body>\s*<\/html>\s*$/i,'')+'<script>'+ res.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script></body></html>')
console.log('Output',file)
if(!draft)await import('./gallery.mjs')
