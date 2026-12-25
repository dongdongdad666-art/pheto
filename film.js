import * as T from './vendor/three.module.min.js'
import {canister} from './objects.js'
import {surface,group,mesh,plane,cover,shadow,smooth,mix,hand,kai} from './art.js'

const P=2.21,H=3.32,slot=-3.63,base=1.982,steps=22,count=24
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const stock=['自然 200','慢日子 400','远方 160']
const mono='Consolas, "Courier New", "Microsoft YaHei", "PingFang SC", sans-serif'
const paper=(p,w,h,map,x,y,z)=>{
  const m=plane(p,w,h,map,x,y,z,true,true)
  m.rotation.x=1.37
  m.material.depthWrite=false
  return m
}
function text(c,s,x,y,font,col,align='center',max=2000) {
  c.textAlign=align;c.textBaseline='middle';c.font=font;c.fillStyle=col;c.fillText(s,x,y,max)
}

// The strip is split at each frame boundary. All cells sample the same bend
// function where they meet, so the waved edge stays continuous while pulling.
function cell(parent,ph,index,r,copy=null) {
  const W=392,F=580
  const acetate=copy||surface(W,F,(c,w,h)=>{
    const coat=c.createLinearGradient(0,0,0,h)
    for(const [a,col] of [[0,'#70220f'],[.02,'#963119'],[.08,'#ae4422'],[.38,'#ad4322'],[.68,'#9c3318'],[.91,'#903214'],[1,'#641b09']])coat.addColorStop(a,col)
    c.fillStyle=coat;c.fillRect(0,0,w,h)
    for(let x=9;x<w;x+=49) for(const y of [16,h-58]){
      c.fillStyle=y<100?'#38050059':'#4103001d'
      c.beginPath();c.roundRect(x,y,30,37,6);c.fill()
    }
    const iso=stock[r].split(' ').at(-1)
    const number=String(index+1).padStart(2,'0')
    text(c,'◂  '+number+'   七号暗房 · '+iso,24,61,'19px '+mono,'#efac6e','left')
    text(c,stock[r]+'  ▸  第 '+number+' 格',24,549,'22px '+mono,'#f3b572','left',w-42)
    c.strokeStyle='#601904';c.lineWidth=7;c.strokeRect(22,78,w-44,420)
    c.strokeStyle='#d9662a';c.lineWidth=1;c.strokeRect(18,74,w-36,428)
    const img=c.getImageData(0,0,w,h),d=img.data
    let seed=7382+index
    for(let k=0;k<d.length;k+=4){
      const a=(seed=seed*16807%2147483647)/2147483647*17-8
      d[k]+=a;d[k+1]+=a;d[k+2]+=a
    }
    c.putImageData(img,0,0)
  })
  const uniforms={
    acetate:{value:acetate}, photo:{value:ph.tex},
    ratio:{value:ph.image.width/ph.image.height}, exposed:{value:0},
    highlight:{value:0}, mood:{value:r===0?.87:.88},
    up:{value:0}, picked:{value:0}
  }
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      varying vec2 coord;
      varying float shade;
      attribute float wave;
      void main(){
        coord=uv;shade=wave;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      varying float shade;
      uniform sampler2D acetate,photo;
      uniform float ratio,exposed,highlight,mood,up,picked;
      vec3 filmColor(sampler2D tex,vec2 uv){
        return pow(texture2D(tex,uv).rgb,vec3(1./2.2));
      }
      void main(){
        vec2 q=(coord-vec2(.056,.141)) / vec2(.888,.724);
        vec3 col=filmColor(acetate,coord);
        col+=up*vec3(.19,.21,.13);
        if(min(q.x,q.y)>0. && max(q.x,q.y)<1.){
          vec2 crop=min(vec2(1.),vec2(.827/ratio,ratio/.827));
          vec3 sky=filmColor(photo,.5+(q-.5)*crop);
          float g=dot(sky,vec3(.25,.62,.13));
          vec3 dye=mix(vec3(.87,.46,.24),vec3(.31,.047,.001),smoothstep(.06,1.,g));
          dye=mix(dye,vec3(.49,.13,.032),.36);
          vec3 printColor=sky*mix(vec3(mood,.66,.52),vec3(1.05,1.,.98),up);
          float wash=smoothstep(-.02,1.,exposed*1.22-.21*q.y);
          float flash=max(0.,1.-abs(exposed-.43)*2.5);
          col=mix(dye,printColor,wash)+flash*vec3(.145,.125,.09);
          col*=1.-.14*pow(length((q-.5)*1.4),2.);
          col+=.023*(fract(sin(dot(floor(coord*vec2(390.,580.)),vec2(12.9898,78.233)))*43758.5453)-.5);
        }
        col+=vec3(.058,.041,.018)*highlight;
        float dotD=length((coord-vec2(.94,.052))*vec2(1.,1.48));
        col=mix(col,vec3(1.,.78,.44),picked*(1.-smoothstep(.009,.012,dotD)));
        gl_FragColor=vec4(col*shade,1.);
      }`
  })
  const geo=new T.PlaneGeometry(P,H,steps,1)
  geo.setAttribute('wave',new T.BufferAttribute(new Float32Array((steps+1)*2).fill(1),1))
  const m=mesh(parent,geo,mat,0,0,0,false)
  m.name='frame-'+(index+1)
  return {m,uniforms,hover:false}
}
function warp(tile,t,offset,spread,ripple,velocity) {
  const geo=tile.m.geometry,{position,uv,wave}=geo.attributes
  for(let i=0;i<=steps;i++){
    const s=clamp(Math.max(-offset,i/steps))
    const a=(offset+s)*P
    const x=slot+a
    const response=Math.exp(-a*.21)
    const phase=3.1*a-spread*3.94+.26*Math.sin(t*1.6)
    const dim=(.04+.13*ripple+.08*velocity)*Math.sin(phase)*response
    const y=.07+dim+.10*Math.sin(a*.77-.2*spread)+.11*(1-Math.exp(-a*.27))
    const lift=.035*Math.sin(a*1.1+.7)+dim*.23
    for(let j=0;j<2;j++){
      const k=i+j*(steps+1)
      position.setXYZ(k,x,y+(1-2*j)*dim*.25,base+(1-2*j)*H/2+lift)
      uv.setX(k,s)
      wave.setX(k,1.-.14*Math.cos(phase)*response*(.21+ripple+.5*velocity)-.08*Math.exp(-a*3)+.045*Math.cos(x*.9))
    }
  }
  position.needsUpdate=wave.needsUpdate=uv.needsUpdate=true
  geo.computeBoundingSphere()
}
function mechanism(ctx,parent) {
  const p=group(parent,-.328,-.902)
  p.name='viewer'
  const metal=(color,roughness=.4,metalness=.61)=>new T.MeshStandardMaterial({color,roughness,metalness})
  const gold=metal(0xc88942,.27,.77),warm=metal(0xe9ad58,.3,.66),black=metal(0x140e0c,.35,.42)
  const green=metal(0x1a2a1b,.3,.5),enamel=metal(0x151b12,.34,.32)
  function bevel(p,w,h,d,r,x,y,z,mat,b=.04){
    b=Math.min(b,d*.4,r*.65)
    const a=w/2-b,c=h/2-b,s=new T.Shape()
    r=Math.min(r-b,a,c)
    s.moveTo(-a+r,-c);s.lineTo(a-r,-c)
    s.quadraticCurveTo(a,-c,a,-c+r);s.lineTo(a,c-r)
    s.quadraticCurveTo(a,c,a-r,c);s.lineTo(-a+r,c)
    s.quadraticCurveTo(-a,c,-a,c-r);s.lineTo(-a,-c+r)
    s.quadraticCurveTo(-a,-c,-a+r,-c)
    const g=new T.ExtrudeGeometry(s,{depth:d-b*2,bevelThickness:b,bevelSize:b,bevelSegments:5,curveSegments:6})
    g.translate(0,0,-d/2+b);g.rotateX(Math.PI/2)
    return mesh(p,g,mat,x,y,z)
  }
  shadow(p,.24,.15,.012,4.17,1.32,.9,0,.036)
  bevel(p,3.78,.20,1.05,.068,0,0,.104,enamel)
  bevel(p,3.63,.1,1,.046,0,0,.185,green)
  bevel(p,3.55,3.84,.88,.31,0,0,2.02,green,.151)
  bevel(p,3.57,3.62,.095,.28,0,.17,2.03,black,.02)
  bevel(p,2.565,2.976,.155,.165,0,-.471,2.19,black)
  bevel(p,2.505,2.912,.171,.146,0,-.523,2.213,gold,.073)
  bevel(p,2.128,2.55,.066,.036,0,-.594,2.19,black)
  bevel(p,1.61,.292,.065,.023,0,-.457,.486,gold)
  // A reflected strip light follows the top of each rounded metal lip.
  const reflection=surface(512,64,(c,w,h)=>{
    c.fillStyle=c.createLinearGradient(0,0,w,0)
    for(const [u,color] of [[0,'#ffdf8a00'],[.17,'#ffcf8080'],[.5,'#fff3c5ff'],[.83,'#ffcf8080'],[1,'#ffdf8a00']])c.fillStyle.addColorStop(u,color)
    c.fillRect(0,0,w,h)
    c.globalCompositeOperation='destination-in'
    c.fillStyle=c.createLinearGradient(0,0,0,h)
    for(const [v,opacity] of [[0,0],[.28,.12],[.45,.65],[.56,.62],[.63,.21],[1,0]])c.fillStyle.addColorStop(v,'rgba(255,255,255,'+opacity+')')
    c.fillRect(0,0,w,h)
  })
  for(const [width,y,z] of [[3.26,-.446,3.876],[2.51,-.612,3.636]]){
    const streak=paper(p,width,.156,reflection,0,y,z)
    streak.material.blending=T.AdditiveBlending
  }
  const plate=surface(536,88,(c,w,h)=>{
    text(c,'远 方',w/2,26,'46px '+hand,'#281308')
    text(c,'七号暗房  ·  35 毫米看片器',w/2,67,'24px '+mono,'#301709')
  })
  const plaque=paper(p,1.57,.263,plate,0,-.497,.488)
  plaque.rotation.x=Math.PI/2;plaque.material.opacity=.82
  const screenMap=surface(554,666,()=>{})
  const screen=paper(p,1.938,2.328,screenMap,0,-.635,2.19)
  screen.rotation.x=Math.PI/2
  screen.material.transparent=false;screen.material.depthWrite=true
  const glare=paper(p,1.938,2.328,surface(320,386,(c,w,h)=>{
    const g=c.createRadialGradient(w*.5,h*.54,80,w*.5,h*.51,250)
    g.addColorStop(0,'#160b0400');g.addColorStop(.65,'#1909001a');g.addColorStop(1,'#1b0e05a4')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    const v=c.createLinearGradient(0,0,w,h)
    v.addColorStop(0,'#ffdc9933');v.addColorStop(.37,'#ffc2800d');v.addColorStop(.371,'#fffafe00')
    c.fillStyle=v;c.fillRect(0,0,w,h)
  }),0,-.639,2.19)
  glare.rotation.x=Math.PI/2
  const handle=group(p,1.919,.03,3.064)
  const axle=(o,r,d,m,x,y,z)=>mesh(o,new T.CylinderGeometry(r,r,d,40),m,x,y,z)
  axle(handle,.141,.279,warm,-.021,0,0).rotation.z=Math.PI*.5
  axle(handle,.105,.038,black,.131,0,0).rotation.z=Math.PI*.5
  const arm=group(handle)
  axle(arm,.051,1.292,warm,0,-.646,0)
  axle(arm,.091,.123,gold,0,-1.12,0)
  const red=metal(0xe2170a,.198,.19)
  red.emissive.setHex(0x510201)
  mesh(arm,new T.SphereGeometry(.238,40,24),red,0,-1.31,0)
  mesh(arm,new T.SphereGeometry(.46,16,12),new T.MeshBasicMaterial({visible:false}),0,-1.31,0,false)
  // Keep the press target stationary during a stroke so quick consecutive
  // taps remain on the mechanism as the handle travels away from the cursor.
  mesh(handle,new T.BoxGeometry(.745,1.1,1.82),new T.MeshBasicMaterial({visible:false}),.076,-1,-.68,false)
  const callout=paper(p,1.84,1.18,surface(572,360,(c,w,h)=>{
    c.strokeStyle='#d67b62';c.lineWidth=5.4;c.lineCap='round';c.beginPath()
    c.moveTo(13,329);c.quadraticCurveTo(123,98,340,135)
    c.moveTo(20,282);c.lineTo(13,329);c.lineTo(54,305);c.stroke()
    c.translate(402,79);c.rotate(-.038)
    text(c,'按这里',0,0,'94px '+hand,'#ed9278','center',320)
  }),2.77,-1.12,2.793)
  const titleTex=surface(1272,222,()=>{})
  const title=paper(p,6.76,1.18,titleTex,0,-.095,4.706)
  const mem=ctx.memory.projector??={index:-1}
  let showing=mem.index,pending=0,cycle=1,reverse=false,pressed=false,pull=0,hover=false,shown=false
  function redraw(i){
    showing=i
    const c=screenMap.image.getContext('2d'),g=titleTex.image.getContext('2d')
    g.clearRect(0,0,1272,222)
    if(i<0){
      const q=c.createRadialGradient(270,340,0,270,340,442)
      q.addColorStop(0,'#b1896b');q.addColorStop(.3,'#895638');q.addColorStop(1,'#341c0d')
      c.fillStyle=q;c.fillRect(0,0,554,666)
    }else{
      const ph=ctx.photos[48+i]
      cover(c,ph.image,0,0,554,666)
      c.fillStyle='#6c27091d';c.fillRect(0,0,554,666)
      const date=ph.date.split('.').slice(1).join('.')
      const selected=ctx.selected.has(48+i)
      text(g,date+'  ·  第 '+String(i+1).padStart(2,'0')+' 格'+(selected?'  ·  已选':''),636,53,'32px '+mono,selected?'#eac18f':'#c6ad96')
      g.save()
      if('letterSpacing' in g)g.letterSpacing='7px'
      text(g,ph.title,636,146,'70px '+kai,'#f6e7ce','center',1190)
      g.restore()
    }
    screenMap.needsUpdate=titleTex.needsUpdate=true
    callout.visible=i<0;title.visible=i>=0
    ctx.hint(i<0?'点击拨杆，逐格看片':ctx.selected.has(48+i)?'已选中，再点一次取消':'点一下画面，选中这张')
  }
  function advance(direction=1,target=null){
    if(showing!==mem.index)redraw(mem.index)
    reverse=direction<0
    mem.index=target??(showing<0?(reverse?count-1:0):(showing+direction+count)%count)
    cycle=0;shown=false
    ctx.sfx('gear')
  }
  const operate={
    name:'按下拨杆',cursor:'pointer',
    down(){pressed=true;pull=0},
    move(e){pull=clamp(e.dy*12/innerHeight,-.86,1)},
    up(e){pressed=false;if(e.dragged) advance(pull<-.27?-1:1)},
    hover(v){hover=v}
  }
  ctx.action(handle,()=>advance(),operate)
  ctx.action(p,()=>{if(showing<0)advance();else if(cycle>.4){ctx.toggle(48+showing);redraw(showing)}},{
    name:'选中或取消这张照片',
    up(e){if(e.dragged&&Math.abs(e.dx)>30)advance(e.dx>0?1:-1)}
  })
  redraw(showing)
  return {
    get index(){return mem.index},
    visit(i){advance(1,i)},
    update(t,dt){
      cycle=clamp(cycle+dt*2.6)
      if(!shown&&cycle>.31){redraw(mem.index);shown=true}
      const facing=reverse?-1:1
      pending=mix(pending,pressed?-.12+pull*.78:0,1-Math.exp(-dt*27))
      arm.rotation.x=.468-.118*(hover?1:0)+pending+facing*.526*Math.sin(Math.PI*cycle)
      if(cycle>=.999&&!pressed)arm.rotation.x+=.017*Math.sin(t*1.35)
      const peak=Math.exp(-Math.pow((cycle-.314)/.135,2))
      screen.material.color.setScalar(1-.955*peak)
      callout.position.z=2.793+.041*Math.sin(t*2.5)
      title.material.opacity=1-peak
      red.emissiveIntensity=hover?1.1:.45
    }
  }
}

// The loose frame rises toward the lens, meets a diffuse lamp, and returns
// to the same pitch in the strip. Holding keeps it against the light.
function lamp(ctx,parent,tiles) {
  const disc=paper(parent,11.6,9,surface(384,384,(c,w,h)=>{
    const grad=c.createRadialGradient(193,168,18,193,168,183)
    grad.addColorStop(0,'#fff4d6f1');grad.addColorStop(.22,'#ffdaa8c8')
    grad.addColorStop(.50,'#ffd69d5d');grad.addColorStop(.74,'#ffca9118');grad.addColorStop(1,'#eab78500')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
  }),0,-1.25,3.02)
  disc.material.blending=T.AdditiveBlending
  const lifted=[]
  let phase=0,lit=-1,waiting=false,returning=false,elapsed=0,burn=0
  disc.visible=false
  function close(){
    if(lit<0||returning)return false
    waiting=false;returning=true;ctx.sfx('paper');return true
  }
  function open(i,held){
    if(lit===i&&!returning){close();return}
    if(lit!==-1)lifted[lit].m.visible=false
    lit=i;phase=0;waiting=held;returning=false;elapsed=0;burn=tiles[i].uniforms.exposed.value
    if(!lifted[i]){
      const item=lifted[i]=cell(parent,ctx.photos[24+i],i,1,tiles[i].uniforms.acetate.value)
      ctx.action(item.m,close,{name:'放下底片'})
    }
    lifted[i].m.visible=true
    ctx.sfx('paper')
  }
  return {
    get active(){return lit>=0&&!returning},
    get index(){return lit},
    open,close,
    release(){waiting=false;if(elapsed>1.32)close()},
    update(t,dt,spread){
      if(lit<0)return
      const tile=lifted[lit]
      elapsed+=dt
      if(!waiting&&elapsed>2.09)close()
      phase=clamp(phase+dt*(returning?-3.28:3.05))
      const h=smooth(phase),n=tile.m
      disc.visible=h>.01;disc.material.opacity=.78*h
      const gx=slot+(spread-lit-.5)*P
      n.position.set(mix(gx,-.173,h)+.04*h*Math.sin(1.8*t),-.342-h*3.01,mix(base,3.157,h)+.038*h*Math.cos(2.1*t))
      n.scale.setScalar(mix(1,1.19,h))
      n.rotation.set(Math.PI/2-h*.201,.025*h*Math.cos(1.2*t),h*(.024*Math.sin(t)-.012))
      tile.uniforms.up.value=h
      tile.uniforms.exposed.value=mix(burn,1,smooth((elapsed-.28)/1.04))
      tiles[lit].uniforms.exposed.value=Math.max(tiles[lit].uniforms.exposed.value,tile.uniforms.exposed.value)
      if(returning&&phase<=0){n.visible=false;disc.visible=false;lit=-1}
    }
  }
}

export function film(ctx) {
  const r=ctx.roll
  const can=canister(ctx.root,r,-4.82,0,0)
  can.scale.z*=1.22;can.userData.hero=true
  const main=group(ctx.root)
  main.userData.content=true
  const state=ctx.memory['negatives'+r]??={spread:1,printed:Array(count).fill(false)}
  const viewer=r===2?mechanism(ctx,main):null
  let drawn=viewer?viewer.index+2.015:state.spread
  let target=drawn,pullStart=0,holding=null,velocity=0,ripple=0
  const tiles=[]
  const varnish=shadow(main,0,.17,.012,1,.63,.92,-.001,.037)
  const tip=shadow(main,0,.2,.014,.64,.56,.8,.31,.051)
  for(let i=0;i<count;i++){
    const tile=cell(main,ctx.photos[r*count+i],i,r)
    tile.uniforms.exposed.value=ctx.selected.has(r*count+i)||state.printed[i]||viewer&&i<=viewer.index?1:0
    tiles.push(tile)
  }
  const light=r===1?lamp(ctx,main,tiles):null
  const readWidth=()=>document.getElementById('stage')?.getBoundingClientRect().width||innerWidth
  const delta=dx=>dx*ctx.frame().w/(P*readWidth())
  function pick(i,inspectOnly=false){
    const id=r*count+i
    if(!inspectOnly||!ctx.selected.has(id))ctx.toggle(id)
    state.printed[i]=ctx.selected.has(id)
  }
  function tap(i) {
    if(viewer){viewer.visit(i);return}
    if(light?.active){light.close();return}
    if(light)light.open(i,false)
    pick(i)
    if(!light)ctx.sfx('wind')
  }
  function step(dir=1){
    if(viewer){viewer.visit((viewer.index+dir+count)%count);return}
    if(light?.active){light.close();return}
    target=dir>0&&target>count-.02?1:clamp(Math.round(target)+dir,1,count)
    state.spread=target
    ctx.sfx('paper')
  }
  ctx.action(can,()=>step(viewer?1:3),{name:'拉出胶片'})
  tiles.forEach((tile,i)=>{
    ctx.action(tile.m,()=>{
      if(holding?.inspect){holding=null;return}
      tap(i)
    },{
      cursor:viewer?'pointer':'grab',
      name:'第 '+String(i+1).padStart(2,'0')+' 格底片',
      hover(v){tile.hover=v},
      down(){
        if(viewer)return
        if(light?.active){light.close();holding={inspect:true};return}
        pullStart=drawn
        holding={i,elapsed:0,drag:false,inspect:false}
      },
      move(e) {
        if(!holding||holding.inspect||!e.dragged)return
        if(light&&!holding.drag&&Math.abs(e.dy)>Math.abs(e.dx)*1.4&&e.dy<0){
          light.open(i,true);holding.inspect=true;pick(i,true);return
        }
        if(!holding.drag)ctx.sfx('paper')
        holding.drag=true
        target=clamp(pullStart+delta(e.dx),1,count)
      },
      up(e){
        if(!holding)return
        if(holding.inspect){light?.release();if(e.dragged)holding=null;return}
        if(holding.drag){
          const n=Math.sign(e.dx),dist=Math.abs(target-pullStart)
          if(dist>.147&&dist<.5)target=pullStart+n
          target=clamp(Math.round(target),1,count)
          state.spread=target;ctx.sfx('click')
        }
        holding=null
      }
    })
  })
  function wheel(e) {
    if(!main.visible||document.getElementById('studio')?.classList.contains('busy'))return
    const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
    if(Math.abs(dx)<1)return
    if(viewer){
      if(performance.now()-lastWheel<234)return
      lastWheel=performance.now()
    }
    if(!viewer&&(target===count&&dx>0||target===1&&dx<0))return
    step(Math.sign(dx))
  }
  let lastWheel=-1e4
  const canvas=document.getElementById('stage')
  canvas?.addEventListener('wheel',wheel,{passive:true})
  if(!viewer)ctx.hint(light?'向右拉出胶片，长按对光看':'向右拉出胶片，轻点一格显影')
  function update(t,dt) {
    if(holding&&!holding.inspect&&!holding.drag&&light) {
      holding.elapsed+=dt
      if(holding.elapsed>.34){
        light.open(holding.i,true);holding.inspect=true;pick(holding.i,true)
      }
    }
    if(viewer){viewer.update(t,dt);target=viewer.index+2.015}
    const rate=holding?.drag?37:viewer?12:16
    const inc=(target-drawn)*(1-Math.exp(-rate*dt))
    drawn+=inc
    velocity=mix(velocity,clamp(4.4*Math.abs(inc)),1-Math.exp(-dt*13))
    ripple=mix(ripple,clamp((2.4-drawn)*.69),1-Math.exp(-dt*7))
    const edge=ctx.frame().w*.58
    for(let i=0;i<count;i++){
      const tile=tiles[i],o=drawn-1-i
      const visible=o>-.999&&slot+P*o<edge
      tile.m.visible=visible
      const u=tile.uniforms
      const picked=ctx.selected.has(r*count+i)
      u.picked.value=picked?1:0
      const positive=viewer?i<=viewer.index:state.printed[i]||picked
      const inspecting=light?.index===i&&light.active
      if(!inspecting)u.exposed.value=clamp(u.exposed.value+(positive?1:-1)*dt*(viewer?3.65:1.41))
      u.highlight.value=mix(u.highlight.value,tile.hover?1:0,1-Math.exp(-dt*12))
      if(visible)warp(tile,t,o,drawn,ripple,velocity)
    }
    light?.update(t,dt,drawn)
    const span=clamp(drawn*P,0,edge-slot)
    varnish.scale.x=span+.2;varnish.position.x=slot+span*.5+.14
    tip.position.x=slot+span+.22
  }
  update(0,0)
  return {update,back:()=>!!light?.close(),dispose(){canvas?.removeEventListener('wheel',wheel)}}
}
