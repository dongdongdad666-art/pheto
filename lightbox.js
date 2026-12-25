import * as T from './vendor/three.module.min.js'
import {surface,plane,shadow,group,label,mono,kai,hand,tube,disk,mesh,box,smooth,mix,grain,cover} from './art.js'
import {buildDesk} from './tray.js'

const view={x:-1.48,y:-4.47,z:.05,p:.76,f:1.02}
const span=(x,a,b)=>smooth((x-a)/(b-a))
const clamp=T.MathUtils.clamp
const pad=i=>String(i).padStart(2,'0')

export function lightbox(ctx){
  Object.assign(ctx.focus,view)
  const desk=buildDesk(ctx,true)
  const pad=buildPad(ctx,true)
  return {
    update(t,dt){desk.update(t,dt);pad.update(t,dt)},
    back:pad.back,dispose:pad.dispose
  }
}

// The same drawing table is built for both views. It stays at the same desk
// coordinates while the camera rises from the light to the tray.
export function buildPad(ctx,active){
  const {root,ids,photos,memory}=ctx
  const n=ids.length,w=6.92,h=5.57
  if(active&&memory.lightBatch!==ids.join(',')){
    memory.lightBatch=ids.join(',')
    memory.power=false
    memory.lens=-1
  }
  const bx=-1.94,by=-5.71,bz=.012
  const frame=group(root,bx,by,bz)
  const dark={metalness:.52,color:0x241b1b,roughness:.39}
  const plastic={metalness:.18,color:0x171517,roughness:.45}
  const ghost=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})
  function rounded(parent,w,h,d,r,x,y,z,mat,b=.015){
    const a=-w/2,c=-h/2,s=new T.Shape()
    s.moveTo(a+r,c);s.lineTo(-a-r,c);s.quadraticCurveTo(-a,c,-a,c+r)
    s.lineTo(-a,-c-r);s.quadraticCurveTo(-a,-c,-a-r,-c)
    s.lineTo(a+r,-c);s.quadraticCurveTo(a,-c,a,-c-r)
    s.lineTo(a,c+r);s.quadraticCurveTo(a,c,a+r,c)
    return mesh(parent,new T.ExtrudeGeometry(s,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:3}),mat,x,y,z)
  }
  shadow(root,bx+.05,by-.075,.004,w+.21,h+.18,.77,0,.06)
  rounded(frame,w,h,.32,.103,0,0,0,dark)
  rounded(frame,w-.07,h-.07,.047,.088,0,0,.313,0x130f11)
  const plate=surface(1400,1100,(c,w,h)=>{
    const g=c.createRadialGradient(w*.5,h*.48,h*.16,w*.5,h*.48,h*.83)
    g.addColorStop(0,'#ffffff');g.addColorStop(.79,'#f6f7f9');g.addColorStop(1,'#d9dee4')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.strokeStyle='#d8cec0';c.lineWidth=1.55;c.strokeRect(117,53,w-234,h-102)
    c.fillStyle='#f7f2e9';c.fillRect(118,54,w-236,63)
    const ix=Math.floor(ids[0]/24),name=['自然','慢日子','远方','还是我们'][ix]
    const mixed=ids.some(i=>Math.floor(i/24)!==ix)
    label(c,mixed?'七号暗房  ·  选片样张':'第 '+pad(ix+1)+' 卷  ·',146,86,35,kai,'#855b3d')
    if(!mixed){
      label(c,name,322,86,44,hand,'#784e32')
    }
    label(c,'共 '+n+' 张  ♡',w-141,86,34,kai,'#855b3d','right')
    c.setLineDash([4,3]);c.beginPath();c.moveTo(117,130);c.lineTo(w-117,130);c.stroke()
    grain(c,w,h,3,180)
  })
  const milk=plane(frame,w-.397,h-.426,plate,0,.025,.39,true)
  tube(frame,[[-2.93,2.74,.195],[-2.96,2.978,.12],[-3.27,3.37,.068],[-4.35,3.88,.058],[-6.41,4.42,.047],[-10,4.76,.04]],.044,0x100b0d)
  // Tiny rocker switch, engraved nameplate and a softbox reflection on the rim.
  const sw=group(frame,w*.351,-h*.5-.03,.209)
  sw.rotation.x=1.22
  rounded(sw,.457,.233,.054,.052,0,0,0,plastic)
  const toggle=box(sw,.327,.123,.063,{color:0x7b6a5e,metalness:.23,roughness:.37},0,0,.076)
  const rocker=box(sw,.314,.042,.01,new T.MeshBasicMaterial({color:0xffdea5}),0,.019,.115)
  box(sw,1.04,.7,.27,ghost,0,0,.098).castShadow=false
  plane(frame,2.32,.172,surface(1072,80,c=>{
    label(c,'观片灯箱  ·  5000 K  ·  显色指数 95',14,40,51,kai,'#e8d8be','left',2)
  }),-w/2+1.32,-h/2-.02,.194,true,true).rotation.x=1.54

  const slip=group(root,-7.055,-4.437,.03,.119)
  const note=surface(834,329,(c,w,h)=>{
    c.fillStyle='#f5dcc5';c.fillRect(0,0,w,h)
    label(c,'七号暗房  ·  冲印手记',236,42,31,kai,'#664330','left',3)
    label(c,'显影液  20 ℃',236,122,43,kai,'#53271d','left',4)
    label(c,'10 分钟  ·  轻轻摇晃',236,179,43,kai,'#53271d','left',4)
    label(c,'这一张，慢慢来。',236,261,61,hand,'#a14a30')
    grain(c,w,h,14,290)
  })
  plane(slip,3.72,1.48,note)
  shadow(slip,.041,-.04,-.024,3.71,1.47,.73,0,.084)
  const pen=group(root,3.33,-6.55,.134,.411)
  const red={color:0xd51d14,metalness:.12,roughness:.54}
  function barrel(r,len,x,col){disk(pen,r,len,col,x,0,0).rotation.set(0,0,-Math.PI*.5)}
  barrel(.107,1.57,.144,red);barrel(.121,.516,-.867,red)
  barrel(.119,.038,-.6,0xfbe4d1);barrel(.106,.014,-1.125,0xc73324)
  mesh(pen,new T.CylinderGeometry(.041,.108,.165,36),red,1,0,0).rotation.z=-Math.PI*.5
  barrel(.031,.093,1.118,0x8a0e07)
  let lit=active?!!memory.power:true,lum=lit?1:0
  let zoom=0,target=0,auto=false,current=-1,move=false
  const cells=[]
  const cols=n>6?4:3
  const cellW=5.321/cols,cellH=cols===4?1.273:1.413
  const trackY=.328,parkY=1.596
  const guideX=-(cols-1)*cellW*.5
  const seen=memory.seen??=new Set()
  // Straight-cut strips with head and tail rebate marks. Negative numbers are
  // the actual roll positions, shared by the hanging print and its message.
  ids.forEach((id,i)=>{
    const x=guideX+i%cols*cellW,y=trackY-Math.floor(i/cols)*cellH
    const tile=surface(634,500,(c,w,h)=>{
      c.fillStyle='#1f1a1b';c.fillRect(0,0,w,h)
      label(c,'▶ '+pad(id%24+1),55,19,19,mono,'#f9c887')
      label(c,'七号暗房  ·  反转片  100',316,18,21,kai,'#ffdfaa','center',2)
      label(c,'第 '+pad(id%24+1)+' 格',581,482,21,kai,'#f3d2a6','right',1)
      cover(c,photos[id].image,30,34,w-60,h-69)
    })
    const pic=plane(frame,cellW-.016,cellH-.017,tile,x,y,.404,true)
    cells.push({id,i,x,y,pic})
    if(active)ctx.action(pic,()=>enter(i),{name:photos[id].title,enabled:canMove})
  })
  if(lit&&Number.isInteger(memory.lens))current=clamp(memory.lens,-1,n-1)
  const dock={x:guideX,y:parkY,id:ids[0],i:-1}
  const at=()=>cells[current]||dock
  const eye=group(frame,at().x,at().y,.421)
  const body=group(eye)
  const mag=Math.min(.98,cellW*.579)
  body.scale.setScalar(mag)
  const brass={color:0xaa9b89,metalness:.84,roughness:.38}
  // A photographic magnifier stands on two folding blackened steel legs.
  const leg={color:0x161316,metalness:.43,roughness:.37}
  const hood={color:0x33282a,metalness:.36,roughness:.49}
  for(const sign of [-1,1]){
    const arm=box(body,.024,1.35,.697,leg,.829*sign,.002,.352)
    arm.rotation.y=-sign*.051
    arm.rotation.x=.02
    box(body,.038,1.348,.041,0x100e10,.851*sign,0,.019)
  }
  tube(body,[[-.85,-.553,.04],[-.827,-.668,.032],[-.69,-.713,.027],[.7,-.713,.027],[.83,-.655,.031],[.85,-.551,.042]],.018,leg)
  rounded(body,1.627,1.363,.034,.119,0,0,.673,hood,.019)
  disk(body,.339,.05,plastic,0,0,.737)
  disk(body,.317,.19,plastic,0,0,.839)
  disk(body,.277,.079,0x191618,0,0,.946)
  mesh(body,new T.TorusGeometry(.274,.046,10,72),plastic,0,0,.964)
  mesh(body,new T.TorusGeometry(.225,.013,6,72),brass,0,0,.968)
  const glass=new T.ShaderMaterial({
    uniforms:{
      photo:{value:photos[ids[0]].tex},shift:{value:new T.Vector2()},
      endUV:{value:new T.Vector4()},scale:{value:new T.Vector2()},
      through:{value:0},light:{value:0}
    },
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D photo;uniform vec2 shift,scale;
    uniform vec4 endUV;uniform float through,light;varying vec2 v;
    void main(){
      vec2 uv=2.*v-1.;float r=length(uv);
      vec2 p=.5+shift+uv*scale*(.94+.12*r*r);
      vec2 windowUV=.5+(gl_FragCoord.xy*endUV.xy-.5)*endUV.zw;
      p=mix(p,windowUV,through);
      vec3 c=texture2D(photo,clamp(p,0.,1.)).rgb*light+.002;
      c*=1.-.78*smoothstep(.67,1.,r)*(1.-through);
      vec2 sh=uv-vec2(-.33,.56);float shine=pow(max(0.,1.-dot(sh,sh)),16.);
      c+=vec3(.74,.84,1.)*(shine*.078+.002+smoothstep(.76,.98,r)*.018)*(1.-through);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  mesh(body,new T.CircleGeometry(.229,80),glass,0,0,.991,false)
  const u=glass.uniforms
  const viewport=document.getElementById('stage')||document.querySelector('canvas')

  function updateLight(){
    milk.material.color.setRGB(.065+.98*lum,.036+.97*lum,.034+.99*lum)
    toggle.rotation.x=.211-.47*lum
    rocker.position.z=.124-.013*lum
    rocker.material.color.setHex(lit?0xffefcb:0x6d5131)
    cells.forEach(a=>a.pic.material.color.setScalar(.157+.854*lum))
    u.photo.value=photos[at().id].tex
    const source=photos[at().id].image
    const ar=source.width/source.height,ratio=viewport.width/viewport.height
    u.scale.value.set(.449*Math.min(1,1/ar),.449*Math.min(1,ar))
    u.endUV.value.set(1/viewport.width,1/viewport.height,Math.min(1,ratio/ar),Math.min(1,ar/ratio))
    u.light.value=current<0?0:lum
  }
  updateLight()
  if(!active)return
  function hint(text,x,y,z,w,h,mirror=false){
    const tx=surface(705,228,(c,W,H)=>{
      c.save()
      if(mirror){c.translate(0,H);c.scale(1,-1)}
      c.shadowColor='rgba(40,0,0,.74)';c.shadowBlur=10
      c.strokeStyle='#b54c3a';c.fillStyle='#bc4a32'
      c.lineWidth=4.5;c.beginPath()
      c.moveTo(175,150);c.quadraticCurveTo(58,122,22,27)
      c.lineTo(20,79);c.moveTo(22,27);c.lineTo(70,55);c.stroke()
      c.restore()
      c.shadowColor='rgba(40,0,0,.51)';c.shadowBlur=8
      c.fillStyle=mirror?'#ffac8b':'#ac372a';c.font=(mirror?'96px ':'86px ')+hand
      c.fillText(text,197,mirror?105:176,486)
    })
    const mark=plane(frame,w,h,tx,x,y,z,true,true)
    mark.material.depthTest=false;mark.material.depthWrite=false
    mark.renderOrder=23;mark.rotation.x=view.p
    return mark
  }
  const power=hint('点亮灯箱',3.343,-2.483,.267,1.972,.744,true)
  const peek=hint('凑近看看',0,0,1.498,3.13,.937)
  const another=hint('再看一张',0,0,.494,2.683,.807)
  const fill=document.createElement('div')
  fill.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background-color:#080604;background-size:cover;background-repeat:no-repeat;background-position:center;will-change:opacity;z-index:12'
  document.querySelector('#shade').before(fill)
  const lid=plane(root,260,260,null,0,0,-.205,true,true)
  lid.material.opacity=0;lid.material.depthWrite=false
  function canMove(){return !target&&!zoom&&!auto}
  function off(){
    if(zoom||target||auto){auto=false;target=0;ctx.sfx('paper');if(!zoom)refresh();return true}
    return false
  }
  function activate(){
    if(!canMove())return
    lit=!lit;memory.power=lit;ctx.sfx('switch');refresh()
  }
  function refresh(){
    ctx.hint('')
    const progress=memory.prints
    ctx.progress('已晾晒 '+(progress?.batch===ids.join(',')?progress.count:0)+' / '+n+' 张')
    if(canMove()&&lit)ctx.next('开始冲印',()=>{if(canMove())ctx.go('tray')})
    else ctx.next('',null)
  }
  function enter(i){
    if(!canMove())return
    if(!lit){activate();return}
    current=i;memory.lens=i;auto=true;ctx.sfx('slide')
    refresh()
  }
  ctx.action(sw,activate,{name:'灯箱开关',enabled:canMove})
  ctx.action(milk,activate,{name:'点亮灯箱',enabled:()=>canMove()&&!lit})
  ctx.action(lid,off,{name:'回到灯箱',enabled:()=>target>0})
  let grabX,grabY
  ctx.action(eye,()=>{if(!move)enter(Math.max(current,0))},{
    name:'放大镜',enabled:canMove,cursor:'grab',
    down:e=>{
      move=false
      const p=e.world(.919)
      grabX=eye.position.x+bx-p.x;grabY=eye.position.y+by-p.y
    },
    move:e=>{
      if(!e.dragged||!lit)return
      move=true
      const p=e.world(.919)
      eye.position.x=clamp(p.x-bx+grabX,-w/2+.836,w/2-.836)
      eye.position.y=clamp(p.y-by+grabY,-h/2+.825,h/2-.765)
      current=cells.reduce((a,b)=>Math.hypot(a.x-eye.position.x,a.y-eye.position.y)<Math.hypot(b.x-eye.position.x,b.y-eye.position.y)?a:b).i
    },
    up:e=>{
      if(move&&lit){
        move=false;ctx.sfx('slide')
        const d=Math.hypot(at().x-eye.position.x,at().y-eye.position.y)
        if(d<1.18)enter(current)
        else {current=-1;memory.lens=-1}
      }
    }
  })
  refresh()
  function update(t,dt){
    const k=1-Math.exp(-dt*10)
    lum+=((lit?1:0)-lum)*k
    updateLight()
    document.getElementById('studio').style.setProperty('--glow',(lum*(1-zoom)).toFixed(2))
    const cell=at()
    if(!move){
      eye.position.x=mix(eye.position.x,cell.x,k)
      eye.position.y=mix(eye.position.y,cell.y,k)
    }
    power.visible=!lit
    peek.visible=lit&&canMove()&&!move&&!ids.some(i=>seen.has(i))
    peek.position.set(eye.position.x+1.745,eye.position.y-.773,1.26)
    another.visible=lit&&canMove()&&!move&&ids.some(i=>seen.has(i))&&ids.some(i=>!seen.has(i))
    if(another.visible){
      const next=cells.find(cell=>!seen.has(cell.id))
      another.position.set(next.x+1.341,next.y-1.189,.705)
    }
    const dx=eye.position.x-cell.x,dy=eye.position.y-cell.y
    u.shift.value.set(dx/cellW,dy/cellH)
    u.light.value*=1-span(Math.hypot(dx,dy),.451,1.14)
    if(auto&&Math.hypot(dx,dy)<.043){
      auto=false;target=1
      seen.add(cell.id)
      fill.style.backgroundImage='url("'+photos[cell.id].image.src+'")'
      refresh();ctx.sfx('camera')
    }
    const was=zoom
    zoom=clamp(zoom+dt*(target?.524:-.803),0,1)
    u.through.value=span(zoom,.812,.893)
    const a=span(zoom,0,.677),b=span(zoom,.591,.948)
    body.rotation.z=.078*a
    // Camera path goes from the full desk to the physical glass, then crosses
    // its inside edge until the selected picture fills the viewport.
    const f=mix(mix(view.f,.267,a),.018,b)
    const q=span(zoom,0,.554)
    Object.assign(ctx.focus,{
      x:mix(view.x,bx+eye.position.x,q),y:mix(view.y,by+eye.position.y,q),
      z:mix(view.z,bz+.421+.991*mag,q),p:view.p*(1-span(zoom,0,.608)),f
    })
    if(zoom||was){
      fill.style.opacity=span(zoom,.889,.946)
      fill.style.filter='blur('+((1-span(zoom,.863,1))*5.81).toFixed(2)+'px)'
      if(!zoom)refresh()
    }
  }
  update(0,0)
  return {update,back:off,dispose(){fill.remove()}}
}
