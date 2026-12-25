import * as T from './vendor/three.module.min.js'
import {entries} from './album.js'
import {surface,plane,group,grain,mix,smooth} from './art.js'
import {letter,table} from './desk.js'
import {film} from './film.js'
import {tray} from './tray.js'
import {lightbox} from './lightbox.js'
import {proof} from './proof.js'
import {backdrop,travel} from './camera.js'
import {saveAlbum} from './export.js'
import {sfx as effect,unlock} from './sound.js'

const $=id=>document.getElementById(id)
const studio=$('studio'),cv=$('stage'),$hint=$('instruct'),$next=$('next'),$back=$('back'),$primary=$('accessible')
const stageMap={letter,table,film,lightbox,tray}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const shots=[],chosen=new Set(),memory={},persist=new Set(),ray=new T.Raycaster(),sc=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,130)
let ren,key,ambient,wood,woodtex,pool,live,transition=null,allow=false,quiet=true,seq=0,mobile=false,aspect=1,dim=8.5,last=performance.now(),age=0
let front=null,held=null,hover=null,indices=[],keyAt=-1,moveX=0,moveY=0,px=0,py=0,lastBuzz

function sfx(name){if(!quiet)effect(name)}
const show=s=>{clearTimeout(lastBuzz);$('toast').textContent=s;$('toast').classList.add('show');lastBuzz=setTimeout(()=>$('toast').classList.remove('show'),1850)}
const load=src=>new Promise((resolve,reject)=>{const im=new Image(); im.onload=()=>resolve(im);im.onerror=()=>reject(Error('无法加载照片 '+src));im.src=window.LUMA_ASSETS?.[src]||'./assets/'+src+'.jpg'})
const map=im=>{const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;t.needsUpdate=true;persist.add(t);return t}
function setupLights(){
 const env=surface(1024,512,(c,w,h)=>{
  let gr=c.createLinearGradient(0,0,0,h)
  for(const [p,col] of [[0,'#958673'],[.25,'#453125'],[.47,'#443627'],[.55,'#866955'],[.73,'#311407'],[1,'#171211']])gr.addColorStop(p,col)
  c.fillStyle=gr;c.fillRect(0,0,w,h);c.fillStyle='#ffefcd';c.fillRect(225,44,194,111);c.fillRect(401,34,55,112);c.fillStyle='#d8ddee';c.fillRect(657,84,37,193);c.fillRect(780,181,153,11);c.fillStyle='#ffe7bc';c.fillRect(6,128,49,140)
 });env.mapping=T.EquirectangularReflectionMapping;sc.environment=env;sc.environmentIntensity=.55
 key=new T.DirectionalLight(0xffe2be,2.1);key.position.set(4.6,-6.3,10.5);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.2,far:35});key.shadow.camera.updateProjectionMatrix()
 key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00025;key.shadow.normalBias=.008;key.shadow.radius=3
 ambient=new T.HemisphereLight(0xfff3e7,0xc79169,1.18)
 sc.add(key,ambient)
 pool=new T.SpotLight(0xffd295,25,17,Math.PI*.362,1.0,2)
 pool.position.set(-.55,-.45,7.85);sc.add(pool)
}

function resize(){
 const W=studio.clientWidth,H=studio.clientHeight
 aspect=W/H
 mobile=innerWidth<625
 dim=10
 ren.setPixelRatio(Math.min(Math.max(devicePixelRatio||1,W<900?1.5:1),2.5,Math.sqrt(3100000/(W*H))))
 ren.setSize(W,H,false)
 cam.aspect=aspect;cam.updateProjectionMatrix()
}
const state={
 letter: [0x91694a,.71,.4,90,34,.48,0xffeddb],
 table: [0x951805,1.44,.115,27,27,.29,0xffe6ba],
 film: [0xcc4022,1.94,.26,54,19.65,.42,0xffdbac],
 proof:[0xcc4525,2.1,.245,41,24,.44,0xffdbab],
 lightbox:[0xe50906,2.29,.233,47,28,.43,0xffc699],
 tray:[0xf70602,2.15,.21,61,28,.44,0xffbb82]
}
function setLight(b){return state[b.name==='film'&&b.roll===3?'proof':b.name]}
const tint=new T.Color(),other=new T.Color()
function drawCamera(view,previous,j){
 const a=setLight(previous||live),b=setLight(live)
 const v=view||live.ctx.focus
 const k=previous?j:1
 const direction=u=>u===state.table?.1:u===state.tray?-4.85:-6.3
 key.position.y=mix(direction(a),direction(b),k)
 const isBath=u=>u===state.tray?1:0
 wood.userData.bath.value=mix(isBath(a),isBath(b),k)
 key.intensity=mix(a[1],b[1],k)
 ambient.intensity=mix(a[2],b[2],k)
 pool.intensity=mix(a[3],b[3],k)
 pool.position.x=mix(a===state.tray?-2:-.55,b===state.tray?-2:-.55,k)
 wood.material.color.copy(tint.setHex(a[0]).lerp(other.setHex(b[0]),k))
 key.color.copy(tint.setHex(a[6]).lerp(other.setHex(b[6]),k))
 sc.environmentIntensity=mix(a[5],b[5],k)
 const far=mix(a[4],b[4],k)
 sc.fog.near=far-.04;sc.fog.far=far+8
 px=mix(px,moveX,.047);py=mix(py,moveY,.047)
 const fac=(reduced||live.name==='lightbox'||live.name==='tray')?0:live.name==='film'?.038:.09
 const d=dim*v.f*.5/Math.tan(cam.fov*Math.PI/360)
 const pitch=v.p
 cam.position.set(v.x+px*fac,v.y-Math.sin(pitch)*d+py*fac,v.z+Math.cos(pitch)*d)
 cam.up.set(Math.sin(v.tilt||0),Math.cos(v.tilt||0),0)
 cam.lookAt(v.x,v.y,v.z);cam.updateMatrixWorld()
}
function destroy(b){
 b.view.dispose?.();sc.remove(b.root)
 const items=new Set()
 b.root.traverse(m=>{
   if(m.geometry)items.add(m.geometry)
   if(m.material)for(const mat of [].concat(m.material)){
     items.add(mat);for(let tex of Object.values(mat))if(tex?.isTexture)items.add(tex)
     if(mat.uniforms)for(const u of Object.values(mat.uniforms))if(u.value?.isTexture)items.add(u.value)
   }
 })
 items.forEach(t=>{if(!persist.has(t))t.dispose()})
}

function resetUI(name,roll){
 studio.dataset.scene=name;studio.dataset.roll=roll;front=null;$hint.textContent='';$next.hidden=true;$back.hidden=name==='letter'
 $('backtext').textContent=({table:'重读来信',film:'回到桌前',lightbox:'回到桌前',tray:'回到灯箱'})[name]||''
 $('topnote').textContent=name==='letter'?'03 / 24':name==='film'||name==='table'?'4 卷 · 96 张':''
 $('scene').textContent=name==='letter'?'第三幕 · 来信':name==='film'||name==='table'?'第四幕 · 胶卷':name==='lightbox'?'第五幕 · 灯箱':'第五幕 · 显影盘'
 $primary.hidden=true
}
function next(label,fn){
 $next.hidden=!fn;$('nexttext').textContent=label;front=fn
}
function updateActions(name){
 if(name==='table'||name==='film'){
   next(chosen.size?'去暗房':'',chosen.size?()=>go('lightbox'):null)
   $('topnote').textContent='4 卷 · 96 张'+(chosen.size?'  /  已选 '+chosen.size+' 张':'')
 }
}
function create(name,roll=0){
 const id=++seq
 const root=new T.Group();sc.add(root);const acts=[]
 resetUI(name,roll)
 const focus={x:0,y:0,z:name==='film'?1.36:0,f:1,p:name==='film'?1.37:0}
 const ids=[...chosen].sort((a,b)=>a-b)
 const ctx={
  root,roll,mobile:false,photos:shots,selected:chosen,ids,memory,focus,sfx,go,show,
  action:(obj,click,opts={})=>{const rec={obj,click,...opts};acts.push(rec);return rec},
  toggle:n=>{
   if(chosen.has(n))chosen.delete(n)
   else if(chosen.size>=8){show('一次最多冲洗 8 张，请先取消一张');return false}
   else chosen.add(n)
   memory.prints=null; sfx('pen');updateActions(name)
   return true
  },
  hint:t=>{if(id===seq)$hint.textContent=t},progress:t=>{if(id===seq)$('topnote').textContent=t},
  next:(label,fn)=>{if(id===seq)next(label,fn)},
  primary:fn=>{$primary.hidden=false;$primary.onclick=fn},
  save:()=>{saveAlbum(ids,shots);sfx('paper');show('相册已生成，记得收好。')},
  camera:cam,frame:()=>({w:aspect*dim,h:dim})
 }
 const view=(name==='film'&&roll===3?proof:stageMap[name])(ctx)||{}
 if(name==='film')backdrop(ctx)
 updateActions(name)
 return {name,roll,ctx,root,acts,view,mobile}
}
function go(name,roll=0){
 if(transition||!allow||name===live.name)return
 if(['tray','lightbox'].includes(name)&&!chosen.size)return
 blurHit();held=null;hideKey();$('toast').classList.remove('show')
 const old=live
 studio.classList.add('busy')
 if(old.name!=='letter')sfx(name==='tray'?'switch':'slide')
 live=create(name,roll)
 transition={old,run:travel(old,live,reduced)}
 transition.run(0)
 last=performance.now()
}
function back(){
 if(transition||!allow)return
 if(live.view.back?.())return
 const dest=({letter:null,table:'letter',film:'table',lightbox:'table',tray:'lightbox'})[live.name]
 if(dest)go(dest)
}
function animate(now){
 const dt=Math.max(0,Math.min(.192,(now-last)*.001));last=now;age+=dt
 if(transition){
   const tr=transition
   tr.old.view.update?.(age,dt)
   live.view.update?.(age,dt)
   const frame=tr.run(dt)
   drawCamera(frame.view,tr.old,frame.j)
   if(frame.done){destroy(tr.old);transition=null}
 }else{live.view.update?.(age,dt);drawCamera()}
 ren.render(sc,cam)
 requestAnimationFrame(animate)
}
function cast(e){
 const rect=cv.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width*2-1,y=1-(e.clientY-rect.top)/rect.height*2
 moveX=x;moveY=y;ray.setFromCamera({x,y},cam)
}
function shown(m){
 while(m){if(!m.visible)return false;m=m.parent}
 return true
}
function active(a){return shown(a.obj)&&(!a.enabled||a.enabled())}
function query(e,rec){
 cast(e);const arr=rec?[rec]:live.acts.filter(active)
 let nearest,hit
 for(const r of arr){
  const ix=ray.intersectObject(r.obj,true).find(c=>shown(c.object))
  if(ix&&(!hit||ix.distance<hit.distance)){nearest=r;hit=ix}
 }
 return {rec:rec||nearest,hit}
}
function evt(e,ix){
 return {point:ix?.point||null,uv:ix?.uv||null,hit:ix?.object||null,
  x:e.clientX,y:e.clientY,dx:held?e.clientX-held.x:0,dy:held?e.clientY-held.y:0,dragged:held?.drag||false,
  world:z=>{const line=ray.ray.clone().applyMatrix4(live.root.matrixWorld.clone().invert());return line.at((z-line.origin.z)/line.direction.z,new T.Vector3())}}
}
function blurHit(){
 hover?.hover?.(false);cv.style.cursor='';hover=null
}
function hideKey(){keyAt=-1;$('focusdot').hidden=true}
function inputOn(){return allow&&!transition}
cv.onpointerdown=e=>{
 if(!inputOn()||held||e.button>0)return
 hideKey();const {rec,hit}=query(e)
 if(!rec)return
 cv.setPointerCapture(e.pointerId);held={rec,x:e.clientX,y:e.clientY,id:e.pointerId,drag:false};rec.down?.(evt(e,hit))
}
cv.onpointermove=e=>{
 if(!inputOn())return
 if(held&&held.id!==e.pointerId)return
 const {rec,hit}=query(e,held?.rec)
 if(held){
  held.drag=held.drag||Math.hypot(held.x-e.clientX,held.y-e.clientY)>5
  rec.move?.(evt(e,hit));if(held.drag&&rec.move)cv.style.cursor='grabbing'
 }else{
  if(hover!==rec){blurHit();hover=rec;rec?.hover?.(true)}
  if(rec)cv.style.cursor=rec.cursor||'pointer'
 }
}
cv.onpointerleave=()=>{if(!held){blurHit();moveX=moveY=0}}
function release(e,cancel=false){
 if(!held||held.id!==e.pointerId)return
 const {rec,hit}=query(e,held.rec)
 let v=evt(e,hit)
 if(cancel)v.dragged=true
 held=null;rec.up?.(v)
 if(!v.dragged&&active(rec)&&hit)rec.click?.(v)
 if(cv.hasPointerCapture(e.pointerId))cv.releasePointerCapture(e.pointerId)
 blurHit()
}
cv.onpointerup=e=>release(e);cv.onpointercancel=e=>release(e,true)
$next.onclick=()=>{if(inputOn())front?.()}
$back.onclick=back
$('sound').onclick=async()=>{
 quiet=!quiet;$('sound').setAttribute('aria-pressed',String(!quiet));$('sound').setAttribute('aria-label',quiet?'开启音效':'关闭音效')
 if(!quiet){await unlock();sfx('switch')}
}
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(studio.requestFullscreen)studio.requestFullscreen().catch(()=>show('当前浏览器未开放全屏模式'));else show('当前浏览器未开放全屏模式')}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();back();return}
 if(!inputOn()||e.target.tagName==='BUTTON'&&e.key==='Enter')return
 if(e.key.startsWith('Arrow')){
  e.preventDefault();indices=live.acts.filter(active)
  if(!indices.length)return
  const dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
  keyAt=(keyAt+dir+indices.length)%indices.length
  const a=indices[keyAt],pt=new T.Box3().setFromObject(a.obj).getCenter(new T.Vector3()).project(cam),dot=$('focusdot')
  dot.hidden=false;dot.style.left=(pt.x*.5+.5)*100+'%';dot.style.top=(.5-pt.y*.5)*100+'%'
  if(a.name)show(a.name)
 }else if(e.key==='Enter'&&keyAt>=0){
  const a=indices[keyAt];if(!a||!active(a))return hideKey()
  const point=new T.Box3().setFromObject(a.obj).getCenter(new T.Vector3())
  a.click?.({keyboard:true,point,world:()=>point.clone(),hit:a.obj,uv:new T.Vector2(.5,.5)});hideKey()
 }else if(e.key==='Enter'&&live.name==='letter')$primary.click()
})
async function main(){

 const dust=surface(230,230,(c,w,h)=>{c.fillStyle='#888';c.fillRect(0,0,w,h);grain(c,w,h,115,34)})
 $('dust').style.backgroundImage='url('+dust.image.toDataURL()+')';dust.dispose()
 const [woodImg,...imgs]=await Promise.all(['walnut',...entries.map((_,i)=>i)].map(load))
 imgs.forEach((image,id)=>{const [title,date,note]=entries[id];shots.push({id,image,tex:map(image),title,date,note})})
 ren=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'})
 ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap
 sc.fog=new T.Fog(0x0f0908,19,28);ren.setClearColor(0x0f0908);resize(true);setupLights()
 const woodCanvas=document.createElement('canvas')
 woodCanvas.width=1600;woodCanvas.height=1066
 const c=woodCanvas.getContext('2d')
 c.fillStyle='#ac9692';c.fillRect(0,0,1600,1066);c.globalAlpha=.33;c.drawImage(woodImg,0,0,1600,1066)
 woodtex=map(woodCanvas);woodtex.wrapS=woodtex.wrapT=T.MirroredRepeatWrapping;woodtex.repeat.set(6,9);woodtex.offset.set(.5,.5)
 wood=new T.Mesh(new T.PlaneGeometry(144,144),new T.MeshStandardMaterial({color:0xf1d2be,map:woodtex,bumpMap:woodtex,bumpScale:.006,roughness:.83}))
 wood.userData.bath={value:0}
 wood.material.onBeforeCompile=s=>{
  s.uniforms.bath=wood.userData.bath
  s.vertexShader="varying float away;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n away = position.y;")
  s.fragmentShader="varying float away; uniform float bath;\n"+s.fragmentShader.replace("#include <opaque_fragment>","outgoingLight*=mix(vec3(1.),vec3(.8,.31,.24)*(1.-smoothstep(1.,13.,away)*.91),bath);\n#include <opaque_fragment>")
 }
 wood.receiveShadow=true;sc.add(wood)
 live=create('letter')
 drawCamera();ren.render(sc,cam)
 allow=true;last=performance.now();requestAnimationFrame(animate)
 requestAnimationFrame(()=>$('loading').classList.add('done'))
 window.addEventListener('resize',()=>resize())
 if(location.search.includes('test'))window.__luma={get live(){return live},sc,cam,chosen,get age(){return age},get busy(){return !!transition},get renderer(){return ren},go,back}
}
main().catch(e=>{console.error(e);$('message').textContent=e.message.includes('WebGL')?'请使用开启硬件加速的 Chrome 或 Edge 打开':'无法打开暗房，请使用完整的本地文件。'+e.message})