import http from 'node:http'
import fs from 'node:fs'
import {dirname,resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=dirname(fileURLToPath(import.meta.url))
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'}
const port=Number(process.argv[2])||4437
http.createServer((req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost/'),file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
 if(!file.startsWith(root+sep)||!types[extname(file)]||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-cache'})
 fs.createReadStream(file).pipe(res)
 }catch{res.writeHead(400);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('七号暗房  http://127.0.0.1:'+port))