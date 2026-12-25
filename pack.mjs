// Rebuild the local, double-clickable edition. Pass the path to esbuild as argv[2] if needed.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
process.chdir(path.dirname(fileURLToPath(import.meta.url)))
const js = execFileSync(process.argv[2]||'esbuild',['main.js','--bundle','--platform=browser','--format=iife','--target=es2020','--minify','--legal-comments=none'],{encoding:'utf8',maxBuffer:8000000})
const read=f=>fs.readFileSync(f,'utf8')
const imageData={}
for(const file of fs.readdirSync('assets')) if(file.endsWith('.jpg')){
 imageData[path.parse(file).name]='data:image/jpeg;base64,'+fs.readFileSync('assets/'+file).toString('base64')
}
const html=read('index.html').replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace('<script type="module" src="./main.js"></script>',()=>'<!-- Three.js\n'+read('vendor/LICENSE')+'-->\n<script>window.LUMA_ASSETS='+JSON.stringify(imageData)+';<\/script>\n<script>'+js.replaceAll('</script','<\\/script')+'<\/script>')
const out=process.argv[3]||'等它显影-中文版.html'
fs.writeFileSync(out,html)
console.log('Built '+out+' ('+Math.round(fs.statSync(out).size/1024)+' KiB)')