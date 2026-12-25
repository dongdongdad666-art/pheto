import * as T from './vendor/three.module.min.js'
import {mix,smooth,group} from './art.js'
import {canister,lying} from './objects.js'

const middle=new T.Vector3(0,0,1.65)
function lifted(g){return middle.clone().multiply(g.scale).applyQuaternion(g.quaternion).add(g.position)}
function pose(g){return {position:lifted(g),rotation:g.quaternion.clone(),size:g.scale.clone()}}
function morph(g,a,b,t,k=0){
 g.scale.lerpVectors(a.size,b.size,t)
 g.quaternion.slerpQuaternions(a.rotation,b.rotation,t)
 g.position.lerpVectors(a.position,b.position,t)
 g.position.sub(middle.clone().multiply(g.scale).applyQuaternion(g.quaternion))
 g.position.z+=k
}
export function backdrop(ctx){
 if(ctx.roll===3)return
 const set=group(ctx.root);set.userData.scenery=true
 const visible=[[-5.05,10,.06,.92],[-.41,9.4,-.13,.93],[5.78,10.5,.065,.91]]
 for(let i=0,j=0;i<4;i++)if(i!==ctx.roll){
   const g=canister(set,i,0,0,0)
   lying(g,i,...visible[j++])
 }
}
const ramp=(x,a,b)=>smooth((x-a)/(b-a))
function glossIn(cans,i,t){
 const c=cans[i],u=ramp(t,.001+i*.103,.68+i*.105),v=1-u
 c.g.position.copy(c.pos)
 c.g.position.y-=v*8.4
 c.g.position.x+=v*c.r*6
 c.g.position.z+=Math.abs(Math.sin(u*13))*.15*v
 c.g.quaternion.copy(c.home)
 c.g.rotateZ(v*10+.27*Math.sin(u*Math.PI*3))
}
function filmMotion(b,f){
 const hero=f.root.children.find(g=>g.userData.hero)
 const content=f.root.children.find(g=>g.userData.content)
 const sheet=content.children.find(g=>g.userData.sheet)
 const bg=f.root.children.find(g=>g.userData.scenery)
 const can=b.view.cans[f.roll]
 const start=pose(can.g),end=pose(hero),landing=hero.position.clone()
 const others=b.view.cans.filter(o=>o!==can)
 const adj=others.map(o=>pose(o.g)),far=bg?.children.map(pose)
 const machine=content.children.find(c=>c.name==='viewer')
 can.g.visible=false
 if(bg)bg.visible=false
 return u=>{
  const take=ramp(u,0,.445),down=ramp(u,.398,.98)
  const wave=Math.sin(take*Math.PI),rise=take*(1-down)
  const total=.37*take+.63*down
  if(f.roll!==3){
    morph(hero,start,end,take,0)
    hero.scale.copy(start.size).lerp(end.size,total*.96+.04*down)
    hero.position.lerpVectors(can.pos,landing,take)
    hero.position.x-=.35*wave
    hero.position.y-=2.45*rise
    hero.position.z+=1.15*wave
    hero.rotateZ(-.7*wave)
    for(let i=0;i<3;i++)morph(others[i].g,adj[i],far[i],total)
    content.visible=u>(machine?.195:.342)
    const w=ramp(u,.34,.79)
    const m=ramp(u,.19,.435)
    const a=.723+.277*down
    content.scale.set(a*(machine?1:Math.max(.005,w)),a,a)
    content.position.set(-4.82*(1-a)-(machine?0:3.61*a*(1-w)),-2.45*rise,0)
    if(machine) {
      machine.position.y=-.902-8.7*(1-m)
      machine.position.x=-.328+1.3*(1-m)
      for(const x of content.children)if(x!==machine&&x.name.startsWith("frame-"))x.visible=x.visible&&u>.375
    }
  }else{
    morph(hero,start,end,take,.844*wave)
    hero.position.y-=6.08*rise
    hero.position.x-=.5*wave
    others.forEach(o=>{o.g.position.y=o.pos.y+total*5.1;o.g.position.x=o.pos.x-.45*total})
    content.visible=u>.455
    let w=ramp(u,.46,.935)
    sheet.position.y=-8.44*(1-w)
    content.position.y=-6.08*rise
    content.position.x=2.75*(1-w)
    content.position.z=-.18*(1-w)
  }
  b.view.pens.position.y=5.8*take-13.4*down
  b.view.pens.position.x=6.9*down
 }
}
export function travel(old,now,reduced){
 const {name:a}=old,{name:b}=now
 old.ctx.moving=now.ctx.moving=true
 const forward= a==='table'&&b==='film'
 const backward=a==='film'&&b==='table'
 const trip=forward||backward
 const n=forward?now:old
 const toDesk=(a==='letter'&&b==='table'),toLetter=b==='letter'
 const letter=toDesk||toLetter
 const same=['lightbox','tray'].includes(a)&&['lightbox','tray'].includes(b)
 const film=trip?filmMotion(forward?old:now,n):null
 const dark=document.getElementById('cut')
 const holes=document.getElementById('holes')
 const master=document.getElementById('studio')
 const dur=reduced?.32:trip?1.32:letter?1.91:same?1.84:2.44
 const fx=old.ctx.focus,fy=now.ctx.focus
 let start=0
 return function render(dt){
   start+=dt
   const t=Math.min(1,start/dur)
   const j=smooth(smooth(t)*.52+t*.48),lift=Math.sin(Math.PI*j)
   const view={}
   for(let k of ['x','y','z','p','f'])view[k]=mix(fx[k],fy[k],j)
   view.tilt=0
   if(trip){
    const u=forward?t:1-t
    film(u)
    const shoulder=ramp(u,0,.44)*(1-ramp(u,.44,1))
    const glide=ramp(u,.375,1)
    view.tilt=shoulder*(n.roll===3?.028:-.035)
    view.p=mix(.594,n.ctx.focus.p,glide)-.12*shoulder
    view.z=mix(0,n.ctx.focus.z,glide)+.46*shoulder
    view.x=-.57*lift
    view.f+=.074*shoulder
    view.y=-.13*shoulder
   }else if(letter){
    const u=toDesk?t:1-t
    const l=toDesk?old:now
    const desk=toDesk?now:old
    l.root.visible=u<.55
    const slide=ramp(u,0,.38)
    l.view.envelope.rotation.z=.117+slide*.259
    l.view.envelope.position.x=-3.07+slide*.7
    l.view.envelope.position.y=-2.06-slide*.61
    l.view.msg.rotation.z=-.034-slide*.03
    const dissolve=ramp(u,.19,.556)
    l.root.traverse(m=>{
      if(!m.material)return
      m.userData.opacity??=m.material.opacity
      m.material.transparent=true;m.material.depthWrite=false
      m.material.opacity=m.userData.opacity*(1-dissolve)
    })
    desk.root.visible=u>.221
    for(let i=0;i<4;i++)glossIn(desk.view.cans,i,(u-.23)/.77)
    desk.view.pens.position.x=4*(1-ramp(u,.2,.45))
    view.p=mix(.028,.594,ramp(u,.19,.64))
    view.f+=.09*lift
   }else if(same){
    old.root.visible=j<.37;now.root.visible=!old.root.visible
    view.f+=.047*lift;view.tilt=.018*lift
   }else{
    const cover=ramp(t,.02,.236)*(1-ramp(t,.64,1))
    dark.style.opacity=cover
    holes.style.transform='translateY('+mix(114,-135,ramp(t,.2,.68))+'%)'
    holes.style.opacity=Math.min(ramp(t,.21,.31),1-ramp(t,.59,.69))
    if(t<.51){Object.assign(view,fx);view.f-=ramp(t,0,.39)*.43}
    else {Object.assign(view,fy);view.f+=.29*(1-ramp(t,.52,1));view.p-=.19*(1-ramp(t,.55,1))}
    old.root.visible=t<.51;now.root.visible=!old.root.visible
   }
   if(t===1){
     now.ctx.moving=false
     now.root.visible=true
     if(forward){
       const bg=now.root.children.find(g=>g.userData.scenery)
       if(bg)bg.visible=true
     }
     if(backward){
       for(const o of now.view.cans){o.g.visible=true;o.g.quaternion.copy(o.home);o.g.position.copy(o.pos)}
     }
     master.classList.remove('busy')
   }
   return {j,view,done:t>=1}
 }
}