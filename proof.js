import * as T from './vendor/three.module.min.js'
import {group, box, mesh, surface, plane, grain, label, cover, shadow, mix, smooth} from './art.js'
import {canister} from './objects.js'

const W = 1628, H = 1132, width = 6.78, height = 4.72, offset = 72
const centers = Array.from({length:8}, (_,i) => [373 + 294*(i%4), 339 + 452*(i>>2)])
const ink = ['#ce0c13','#e80b1a','#2c1008']
const clamp = (v,max=1) => Math.min(max, Math.max(0,v))
const digits = n => String(n).padStart(2,'0')
const mono='Consolas, "Courier New", "Microsoft YaHei", "PingFang SC", sans-serif'

function type(c,t,x,y,size,color,align='left'){
  c.save()
  c.textAlign=align;c.textBaseline='middle'
  c.fillStyle=color;c.font='bold '+size+'px '+mono
  c.fillText(t,x,y)
  c.restore()
}

function proofFace(photos, start) {
  return surface(W,H,(c,w,h) => {
    const wash=c.createRadialGradient(860,560,120,810,640,1170)
    wash.addColorStop(0,'#eccd98')
    wash.addColorStop(.52,'#e8bf86')
    wash.addColorStop(1,'#ba864f')
    c.fillStyle=wash;c.fillRect(0,0,w,h)
    type(c,'还是我们  ·  感光度 800  ·  底片小样',260,92,34,'#362014')
    type(c,'第四卷',1360,92,34,'#362014','right')
    for(const y of [124,576]){
      c.fillStyle='#180c08'
      c.fillRect(224,y,1180,424)
      c.fillStyle='#664024'
      for(let i=0;i<34;i++){
        for(const b of [10,386]){
          c.beginPath();c.roundRect(238+i*34.25,y+b,18,25,2);c.fill()
        }
      }
    }
    for(const [i,[cx,cy]] of centers.entries()){
      const x=cx-133,y=cy-163
      c.save()
      c.filter='sepia(32%) saturate(1.07) contrast(117%) brightness(95%)'
      cover(c,photos[start+i].image,x,y,266,326)
      c.restore()
      c.fillStyle='#99420022';c.fillRect(x,y,266,326)
      c.fillStyle='#170501';c.fillRect(x+6,y+326,164,18)
      label(c,'+  '+digits(start+i-offset+1)+'  ▶ 还是我们',x+10,y+335,16,mono,'#edb478')
    }
    grain(c,w,h,14,820)
  })
}

// The strip feeds out in reverse order. Only the exposed portion is modelled.
function acetate(parent,ctx,first){
  const fw=320,fh=446
  const atlas=surface(8*fw,fh,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,0,h)
    for(const [p,col] of [[0,'#80260f'],[.06,'#a93811'],[.5,'#ad4021'],[.93,'#9d3417'],[1,'#762107']])wash.addColorStop(p,col)
    c.fillStyle=wash;c.fillRect(0,0,w,h)
    for(let i=0;i<8;i++){
      const x=i*fw
      c.fillStyle='#79220b';c.fillRect(x+10,54,300,338)
      cover(c,ctx.photos[first+7-i].image,x+13,57,294,332)
      c.fillStyle='#b43e121e';c.fillRect(x+13,57,294,332)
      for(let j=0;j<8;j++){
        for(const y of [13,405]){
          c.save()
          c.fillStyle='#79240b'
          c.beginPath();c.roundRect(x+7+j*40,y-1,26,31,5);c.fill()
          c.globalCompositeOperation='destination-out'
          c.beginPath();c.roundRect(x+9+j*40,y,22,28,4)
          c.fill();c.restore()
        }
      }
      const tag=digits(first-offset+8-i)
      type(c,'▸ '+tag+'  七号暗房  ·  800',x+12,47,14,'#fbb96e')
      type(c,'还是我们 800  ·  第 '+tag+' 格',x+12,399,14,'#f9b675')
    }
    grain(c,w,h,19,1540)
  })
  const values=new Float32Array(8)
  const mat=new T.ShaderMaterial({
    uniforms:{shots:{value:atlas}, light:{value:values}},
    side:T.DoubleSide,transparent:true,
    vertexShader:`
      varying vec2 xy;
      void main(){ xy=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
      varying vec2 xy;
      uniform sampler2D shots;
      uniform float light[8];
      void main(){
        vec4 source=texture2D(shots,xy);
        if(source.a<.35)discard;
        float f=xy.x*8.;
        int id=7-int(min(f,7.999));
        vec3 developed=source.rgb*vec3(.79,.54,.39);
        float value=dot(sqrt(source.rgb),vec3(.35,.5,.15));
        vec3 negative=mix(vec3(.087,.006,.001),vec3(.59,.144,.039),1.-smoothstep(.06,1.,value));
        float edge=min(fract(f),1.-fract(f));
        if(edge>.04 && abs(xy.y-.5)<.372)
          source.rgb=mix(negative,developed,light[id]);
        float wave=sin(21.*xy.x+1.3*xy.y);
        source.rgb*=.88+.1*wave;
        gl_FragColor=vec4(source.rgb,.93);
        #include <colorspace_fragment>
      }`
  })
  const geo=new T.PlaneGeometry(1,1,152,2), strip=mesh(parent,geo,mat)
  strip.frustumCulled=false
  const depth=new T.MeshDepthMaterial({map:atlas,alphaTest:.35,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  strip.customDepthMaterial=depth
  let exposed=0, target=0, tick=0, old=-1
  const p=geo.attributes.position,uv=geo.attributes.uv
  function curl(amplitude){
    const size=exposed*1.985
    for(let i=0;i<p.count;i++){
      const a=(i%153)/152, v=uv.getY(i),u=size*a
      const k=Math.min(1,u*1.82)
      const short=1-smooth((exposed-1.4)/3)
      const sway=.044+.055*short+.095*amplitude
      const y=3.0+.72*Math.exp(-u*1.42)+sway*k*Math.sin(u*1.44+tick*2.05)+short*k*(.204*Math.sin(3.12*u-1.16)+.22)
      p.setXYZ(i,-3.82+u,y,.255+2.76*v+.018*k*Math.sin(u*2.4+tick))
      uv.setX(i,1-exposed*(1-a)/8)
    }
    p.needsUpdate=uv.needsUpdate=true
  }
  function advance(count){
    if(count!==target){
      target=count
      if(tick>0)ctx.sfx('wind')
    }
  }
  function update(t,dt){
    tick+=dt
    exposed=mix(exposed,target,1-Math.exp(-8.8*dt))
    const diff=Math.abs(exposed-target)
    if(diff<.002)exposed=target
    if(old!==exposed){
      curl(Math.min(diff,1));old=exposed
    }
    for(let i=0;i<8;i++){
      const id=first+i
      const lit=ctx.selected.has(id)||ctx.memory.proofs.pages[(first-offset)/8].hearts[i]
      values[i]=mix(values[i],lit?1:0,1-Math.exp(-dt*4.1))
    }
  }
  return {strip,advance,update,dispose(){depth.dispose()}}
}

function pen(parent,index,x,y){
  const g=group(parent,x,y,.151,[.008,.038,.013][index])
  const plastic=[0x110d0d,0xfff7d7,0xe8ad45][index], tip=[0xd61c23,0xe01a38,0x211817][index]
  const pencil=index===2
  const rod=(a,b,h,at,col,rough=.4,metal=.02)=>{
    return mesh(g,new T.CylinderGeometry(a,b,h,pencil?8:30),{color:col,roughness:rough,metalness:metal},0,at,0)
  }
  if(pencil){
    rod(.123,.123,2.56,-.076,plastic)
    rod(.022,.125,.327,1.367,0xf5daa0)
    rod(.003,.026,.066,1.563,tip)
    rod(.133,.133,.19,-1.436,0x957954,.32,.72)
    rod(.13,.13,.044,-1.548,0x201816)
  }else{
    rod(.139,.139,2.044,.303,plastic,.29)
    rod(.131,.139,.045,1.347,plastic)
    rod(.029,.108,.213,1.475,0x15100e,.29)
    rod(.009,.031,.07,1.615,tip,.65)
    rod(.148,.148,.66,-1.05,tip,.32)
    rod(.149,.149,.02,-.736,tip)
    rod(.143,.135,.03,-1.393,tip)
  }
  return g
}

function nib(color) {
  const icon='<svg xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 25 25"><g transform="rotate(43 12 12)" stroke="#36130d" stroke-width="1.3"><path d="M9 1h6v16l-3 6-3-6z" fill="'+color+'"/><path d="M9 17h6l-3 6z" fill="#efcb8a"/><path d="M11 21h2l-1 2z" fill="#140705"/></g></svg>'
  return 'url("data:image/svg+xml,'+encodeURIComponent(icon)+'") 5 20,crosshair'
}

function line(c,pts,col,size,progress=1){
  c.strokeStyle=c.fillStyle=col;c.lineCap=c.lineJoin='round';c.lineWidth=size
  if(pts.length===1){
    c.beginPath();c.arc(pts[0][0],pts[0][1],size*.6,0,Math.PI*2);c.fill()
    return
  }
  c.beginPath();c.moveTo(...pts[0])
  const count=Math.ceil(pts.length*progress)
  for(let i=1;i<count-1;i++){
    const [a,b]=pts[i],[x,y]=pts[i+1]
    c.quadraticCurveTo(a,b,(a+x)*.5,(b+y)*.5)
  }
  if(count>1)c.lineTo(...pts[count-1])
  c.stroke()
}
function circle(i) {
  const [x,y]=centers[i]
  return Array.from({length:146},(_,j)=>{
    const a=j*.082 - .17 + i*.051
    const r=1.045-.095*j/145+.012*Math.sin(a*3+i)+.012*Math.sin(a*4-i)
    return [x+183*r*Math.cos(a)+11*Math.sin(a*.6+i), y+222*r*Math.sin(a)+6*Math.sin(a*.41-i)]
  })
}
function heart(i){
  const [x,y]=centers[i]
  return Array.from({length:58},(_,j)=>{
    const a=j/9
    return [x+122+52*Math.pow(Math.sin(a),3)+j*.07, y-106-42*Math.cos(a)+19*Math.cos(2*a)+8*Math.cos(3*a)+5*Math.cos(4*a)+15*Math.sin(a)]
  })
}
function contains(points,[x,y]){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [ax,ay]=points[i],[bx,by]=points[j]
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside
  }
  return inside
}

export function proof(ctx){
  Object.assign(ctx.focus,{x:0,y:0,z:0,p:.8,f:1})
  const can=canister(ctx.root,3,-5.06,3.76,0,1)
  can.userData.hero=true
  const content=group(ctx.root)
  content.userData.content=true
  const mem=ctx.memory.proofs??={page:0,mode:0,pages:Array.from({length:3},()=>({strokes:[],history:[],rings:{},hearts:{},fed:1.4}))}
  const leaf=group(content)
  leaf.userData.sheet=true
  const sheets=group(leaf,-.80,-1.35,.013,.038)
  shadow(leaf,-.82,-1.374,.005,width+.022,height+.044,.44,.038,.018)
  box(sheets,width,height,.021,0xd7b381,0,0,0)
  const page=plane(sheets,width,height,null,0,0,.012,true)
  const drawing=surface(W,H,()=>{})
  drawing.anisotropy=2
  const overlay=plane(sheets,width,height,drawing,0,0,.017,true,true)
  overlay.material.depthWrite=false;overlay.renderOrder=3
  const pens=[pen(content,0,3.80,-1.72),pen(content,1,4.40,-1.97),pen(content,2,4.93,-1.43)]
  let active,base,feed,points=null,anim=null,flip=null,dirty=false
  const cache=[], penHover=[false,false,false], cursors=['#ef3033','#fff2d7','#ffdf85'].map(nib)
  const intro='圈出想洗的照片，也可以直接点选'
  const hints=[intro,'轻点画颗心，拖动用红笔涂鸦','在留白处写几笔吧']
  const gc=drawing.image.getContext('2d')
  function refresh(){
    dirty=false
    gc.clearRect(0,0,W,H)
    for(let i=0;i<8;i++){
      const progress=anim?.i===i?clamp(anim.time/.29):1
      if(ctx.selected.has(base+i))line(gc,active.rings[i]||circle(i),ink[0],7.1,anim?.mode===0?progress:1)
      if(active.hearts[i])line(gc,heart(i),ink[1],6.4,anim?.mode===1?progress:1)
    }
    for(const stroke of active.strokes)line(gc,stroke.pts,ink[stroke.color],stroke.color===2?4.3:6)
    if(points?.length)line(gc,points,ink[mem.mode],mem.mode===2?4.3:6)
    type(gc,'↶  撤销',260,1063,40,active.history.length?'#582b10':'#946844')
    type(gc,'‹   '+digits(mem.page+1)+' / 03   ›',1216,1061,40,'#582b10','center')
    drawing.needsUpdate=true
  }
  function mount(){
    active=mem.pages[mem.page];base=offset+mem.page*8
    if(feed)feed.strip.visible=false
    const data=cache[mem.page]??={tex:proofFace(ctx.photos,base),film:acetate(content,ctx,base)}
    page.material.map=data.tex;page.material.needsUpdate=true
    feed=data.film;feed.strip.visible=true
    for(let i=0;i<8;i++)if(ctx.selected.has(base+i)||active.hearts[i])active.fed=Math.max(active.fed,i+1)
    feed.advance(active.fed);anim=null;refresh()
  }
  function change(n){
    if(flip||points)return
    flip={dir:n,t:0,changed:false}
    ctx.sfx('paper')
  }
  function undo(){
    if(points||flip)return
    const last=active.history.at(-1)
    if(!last)return
    if(last.type==='print'){
      const order=last.ids.filter(i=>ctx.selected.has(base+i)!==last.states[i]).sort((a,b)=>Number(last.states[a])-Number(last.states[b]))
      if(ctx.selected.size+order.reduce((k,i)=>k+(last.states[i]?1:-1),0)>8){
        ctx.show('最多选 8 张，请先取消一张再撤销')
        return
      }
      for(const i of order){
        if(ctx.selected.has(base+i)!==last.states[i])ctx.toggle(base+i)
        if(ctx.selected.has(base+i)!==last.states[i])return
      }
      active.rings=last.rings
    }else if(last.type==='heart'){
      active.hearts[last.i]=!active.hearts[last.i]
    }else active.strokes.pop()
    anim=null;active.history.pop()
    active.fed=last.fed;feed.advance(active.fed)
    ctx.sfx('paper');refresh()
  }
  function mark(ids,stroke){
    const snap={type:'print',fed:active.fed,ids:[],states:{},rings:{...active.rings}}
    for(const i of ids){
      const id=base+i,was=ctx.selected.has(id)
      ctx.toggle(id)
      if(ctx.selected.has(id)===was)continue
      snap.ids.push(i);snap.states[i]=was
      delete active.rings[i]
      if(!was){
        if(stroke&&ids.length===1)active.rings[i]=stroke
        else anim={time:0,i,mode:0}
        active.fed=Math.max(active.fed,i+1)
      }
    }
    if(snap.ids.length){
      active.history.push(snap);feed.advance(active.fed)
    }
    refresh()
  }
  function love(i){
    active.history.push({type:'heart',fed:active.fed,i})
    active.hearts[i]=!active.hearts[i];active.fed=Math.max(active.fed,i+1)
    anim={time:0,i,mode:1};ctx.sfx('pen');feed.advance(active.fed);refresh()
  }
  function stroke(pts){
    active.strokes.push({color:mem.mode,pts})
    active.history.push({type:'stroke',fed:active.fed})
    ctx.sfx('pen');refresh()
  }
  function location(e){
    if(e.uv)return [W*e.uv.x,H*(1-e.uv.y)]
    const local=sheets.worldToLocal(e.world(sheets.position.z+.012))
    return [clamp(.5+local.x/width)*W,clamp(.5-local.y/height)*H]
  }
  function pick([x,y]){
    return centers.findIndex(([cx,cy])=>Math.abs(x-cx)<148&&Math.abs(y-cy)<213)
  }
  const action=ctx.action(page,e=>{
    if(flip)return
    const pt=location(e),i=e.keyboard?0:pick(pt)
    if(i!==-1&&mem.mode===0)mark([i])
    else if(i!==-1&&mem.mode===1)love(i)
    else stroke([pt])
  },{
    cursor:cursors[mem.mode],name:'底片小样',enabled:()=>!flip,
    down(e){points=[location(e)]},
    move(e){
      if(!points)return
      const a=location(e),b=points.at(-1)
      if(Math.hypot(a[0]-b[0],a[1]-b[1])>2.1){points.push(a);dirty=true}
    },
    up(e){
      if(!points)return
      const path=points;points=null
      if(e.dragged&&path.length>1){
        const a=path[0],b=path.at(-1)
        if(mem.mode===0&&Math.hypot(a[0]-b[0],a[1]-b[1])<176){
          const ids=centers.map((pt,i)=>contains(path,pt)?i:-1).filter(i=>i>=0)
          if(ids.length){mark(ids,path);return}
        }
        stroke(path)
      }else refresh()
    }
  })
  function hit(parent,w,h,x,y,z){
    const planeMesh=plane(parent,w,h,null,x,y,z,true,true)
    planeMesh.material.opacity=0;planeMesh.material.depthWrite=false
    return planeMesh
  }
  for(const [x,size,fn,name] of [[340,288,undo,'撤销'],[1074,256,()=>change(-1),'上一页'],[1360,298,()=>change(1),'下一页']]){
    const zone=hit(sheets,size/W*width,130/H*height,(x/W-.5)*width,-height*.438,.023)
    ctx.action(zone,fn,{enabled:()=>!flip,name,hover:on=>ctx.hint(on?name.toLowerCase():hints[mem.mode])})
  }
  pens.forEach((g,i)=>{
    const zone=hit(g,.45,3.3,0,0,.155)
    ctx.action(zone,()=>{
      mem.mode=i;action.cursor=cursors[i]
      ctx.hint(hints[i]);ctx.sfx('click')
    },{name:hints[i],hover:on=>{penHover[i]=on;ctx.hint(hints[on?i:mem.mode])}})
  })
  function shortcut(e){
    if(document.getElementById('studio')?.classList.contains('busy'))return
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
  }
  mount();ctx.hint(hints[mem.mode])
  window.addEventListener('keydown',shortcut)
  return {
    update(t,dt){
      feed.update(t,dt)
      if(anim){
        anim.time+=dt
        if(anim.time>.29)anim=null
        dirty=true
      }
      if(dirty)refresh()
      if(flip){
        flip.t=clamp(flip.t+dt/.62)
        const f=smooth(flip.t)
        if(!flip.changed&&f>=.5){
          flip.changed=true;mem.page=(mem.page+flip.dir+3)%3;mount()
        }
        const k=flip.changed?f-1:f
        const angle=flip.dir*k*Math.PI
        sheets.position.x=-.8-flip.dir*Math.sin(f*Math.PI)*.54
        sheets.rotation.order='ZXY'
        sheets.rotation.y=angle
        sheets.position.z=.013+3.65*Math.abs(Math.sin(angle))
        sheets.rotation.x=Math.sin(Math.PI*f)*.086
        if(flip.t>=1)flip=null
      }
      pens.forEach((g,i)=>{
        const focus=(i===mem.mode?.34:0)+(penHover[i]?.13:0)
        g.position.z=mix(g.position.z,.152+focus,1-Math.exp(-dt*13))
      })
    },
    dispose(){
      window.removeEventListener('keydown',shortcut)
      for(const data of cache)if(data){
        if(data.tex!==page.material.map)data.tex.dispose()
        data.film.dispose()
      }
    }
  }
}
