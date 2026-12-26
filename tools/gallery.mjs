import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const js=await build({entryPoints:['src/gallery.js'],bundle:true,format:'iife',target:'es2021',write:false,minify:true})
const view=readFileSync('src/gallery.html','utf8')
 .replace('/*STYLE*/',()=>readFileSync('src/gallery.css','utf8'))
 .replace('/*SCRIPT*/',()=>js.outputFiles[0].text.replaceAll('</script','<\\/script'))
mkdirSync('compare',{recursive:true})
writeFileSync('compare/index.html',view)
console.log('Output compare/index.html')
