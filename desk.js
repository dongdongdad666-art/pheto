import * as T from './vendor/three.module.min.js'
import {surface,plane,grain,group,label,line,tint,shadow,mix} from './art.js'
import {letterLines} from './album.js'
import {canister,lying,pencil,names} from './objects.js'
const ink='#261b15',cursive='"STXingkai","华文行楷",STKaiti,KaiTi,"Kaiti SC",serif'
const song='"STZhongsong","华文中宋",STSong,SimSun,"Songti SC",serif',kai='STKaiti,KaiTi,"楷体","Kaiti SC",serif'
function paper(){
 return surface(1060,1310,(c,w,h)=>{
  tint(c,w,h,'#fff9ec',14)
  for(let i=0;i<26;i++){
   let a=c.createLinearGradient(0,i*50,1,i*50+56)
   a.addColorStop(0,'#fefcf800');a.addColorStop(.44,'rgba(118,90,71,'+(.04*(1+Math.cos(i*14)))+')');a.addColorStop(1,'#fcfaf700')
   c.fillStyle=a;c.fillRect(0,i*50,w,56)
  }
  label(c,'七号暗房  ·  私人信笺',105,98,28,song,'#685643','left',3.2)
  label(c,'亲启',w-102,98,29,song,'#685643','right',6)
  const rows=[243,390,479,646,735,824,982]
  letterLines.forEach((str,i)=>{
    label(c,str,103,rows[i],i===0?69:58,i===0?cursive:kai,ink,'left',3.9)
  })
  c.save();c.translate(865,1118);c.rotate(-.093)
  label(c,'想你的我',0,0,63,cursive,'#ae3223','right',4)
  c.restore()
  grain(c,w,h,19)
 })
}
function kraft(){
 return surface(1240,810,(c,w,h)=>{
  let x=0,y=23;const edge=new Path2D()
  edge.moveTo(0,y)
  while(x<w){x+=Math.random()*12+1;y=Math.min(33,Math.max(11,y+(Math.random()-.5)*7));edge.lineTo(x,y)}
  edge.lineTo(w,h);edge.lineTo(0,h);edge.closePath()
  c.save();c.clip(edge);tint(c,w,h,'#ba986e',43)
  c.lineWidth=9;c.strokeStyle='#f9deb0';c.stroke(edge)
  label(c,'七号暗房',65,89,60,song,ink,'left',5)
  label(c,'胶片冲印袋',371,98,34,kai,'#4c3426','left',6)
  line(c,63,135,1168,135,'#714328',3)
  for(let j=1;j<=4;j++)line(c,63,145+72*j,1168,145+72*j,'#71432888',1)
  const ty=(str,x,y)=>label(c,str,x,y,31,song,'#523320','left',3.7)
  const pen=(str,x,y)=>{c.font='51px '+cursive;c.fillStyle='#3a2920';c.fillText(str,x,y)}
  ty('送印人',65,202);ty('送印日期',65,275);ty('取件',881,275)
  ty('35 毫米彩色胶片   ·   每卷 24 张   ·   共 4 卷',65,345)
  pen('阿桐',225,210);pen('五月十日',248,288);pen('今天',997,284)
  ;['冲洗','绒面','请保管好底片','加印六寸','光面'].forEach((s,i)=>{
    const x=i<3?66:632,y=408+(i%3)*54
    ty(s,x+44,y);c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(x,y-15,25,25)
    if(i!==1){c.beginPath();c.moveTo(x+3,y-21);c.lineTo(x+14,y-8);c.lineTo(x+37,y-48);c.strokeStyle='#b32712';c.lineWidth=6;c.stroke()}
  })
  ty('备注',64,600);pen('请轻拿轻放，里面有我们。',205,609);line(c,63,620,1168,620,'#7b503970',1)
  c.translate(1015,100);c.rotate(-.2);c.strokeStyle='#882d1e';c.lineWidth=5;c.beginPath();c.roundRect(-175,-45,350,98,14);c.stroke()
  label(c,'已冲印',3,-6,50,song,'#88261b','center',8)
  label(c,'七号暗房 · 彩色胶片',0,31,19,song,'#88261b','center',3);c.restore()
 })
}
export function letter(ctx){
 const {root}=ctx
 Object.assign(ctx.focus,{x:0,y:0,z:0,p:.028,f:1})
 const msg=group(root,2.27,.62,.08,-.034)
 const page=plane(msg,5.07,6.34,paper(),0,0,0,true)
 page.material.color.set(0xfaf5ef)
 shadow(msg,-.13,-.22,-.07,5.32,6.45,.83,0,.16)
 const small=plane(root,3.64,1.36,surface(890,330,(c,w,h)=>{
   for(const [i,s] of ['有些回忆','要慢慢显影'].entries())label(c,s,w/2,113+i*108,63,song,'#d5ab84','center',22)
   grain(c,w,h,42)
 }),-2.78,.8,.004,true,true)
 small.rotation.z=.07;small.material.opacity=.62
 const envelope=group(root,-3.07,-2.06,.135,.117)
 const front=plane(envelope,5.71,3.72,kraft(),0,0,.003,true,true)
 front.material.color.set(0xb7aa9b);front.material.alphaTest=.6;front.material.transparent=false
 shadow(envelope,-.06,-.1,-.09,5.73,3.61,.7,0,.08)
 let active=false
 const enter=()=>{ctx.sfx('paper');ctx.go('table')}
 for(const m of [front,page])ctx.action(m,enter,{name:'打开来信',hover:on=>active=on})
 ctx.primary(enter)
 ctx.hint('轻点信纸，走进暗房')
 return {envelope,msg,update(t,dt){
   if(ctx.moving)return
   const k=1-Math.exp(-dt*5)
   envelope.rotation.z=mix(envelope.rotation.z,active?.19:.117,k)
   envelope.position.z=mix(envelope.position.z,active?.23:.135,k)
   msg.position.z=mix(msg.position.z,.095+Math.sin(t*1.07)*.008,k)
 }}
}
export function table(ctx){
 const {root}=ctx
 Object.assign(ctx.focus,{x:0,y:0,z:0,p:.594,f:1})
 const layout=[[-4.48,1.45,.254,.527],[-1.38,-.84,-.39,.54],[1.84,2.1,.107,.554],[4.89,-.32,-.175,.535]]
 const cans=layout.map(([x,y,r,s],i)=>{
  const g=canister(root,i,0,0,0)
  lying(g,i,x,y,r,s)
  const home=g.quaternion.clone(),pos=g.position.clone()
  const obj={g,x,y,r,s,home,pos,hover:0,on:false}
  ctx.action(g,()=>{ctx.sfx('click');ctx.go('film',i)},{name:names[i],hover:on=>{
   obj.on=on
   const tag=document.getElementById('rolltag')
   tag.classList.toggle('on',on)
   if(on){
      tag.firstElementChild.textContent=names[i]
      tag.lastElementChild.textContent='第 0'+(i+1)+' 卷 · '+['2022–2023','2024','2024 年 9 月','2025'][i]
   }
  }})
  return obj
 })
 const pens=group(root)
 const tag=document.getElementById('rolltag')
 const pointer=e=>{
   const rect=tag.parentNode.getBoundingClientRect()
   tag.style.left=Math.min(rect.width*.89,Math.max(rect.width*.115,e.clientX-rect.left))+'px'
   tag.style.top=(e.clientY-rect.top-rect.height*.074)+'px'
 }
 const cv=document.getElementById('stage')
 cv.addEventListener('pointermove',pointer)
 pencil(pens,4.62,.61,-.083,1)
 pencil(pens,4.58,-1.30,-.54,0)
 pencil(pens,5.29,-1.31,.32,2)
 ctx.hint('挑一卷看看')
 return {cans,pens,dispose(){tag.classList.remove("on");cv.removeEventListener("pointermove",pointer)},update(t,dt){
  if(ctx.moving)return
  for(const o of cans){
   o.hover=mix(o.hover,o.on?1:0,1-Math.exp(-dt*9))
   o.g.quaternion.copy(o.home)
   o.g.rotateZ(o.hover*.29)
   o.g.position.copy(o.pos);o.g.position.y-=o.hover*.145;o.g.position.z+=o.hover*.049
  }
 }}
}