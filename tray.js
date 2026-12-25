import * as T from './vendor/three.module.min.js'
import { buildPad } from './lightbox.js'
import { canister } from './objects.js'
import { label, hand, kai } from './art.js'

const PI = Math.PI
const mix = T.MathUtils.lerp
const clamp = n => Math.max(0, Math.min(1, n))
const ease = n => (n = clamp(n), n * n * (3 - 2 * n))
const span = (n, a, b) => ease((n - a) / (b - a))
const v3 = (x, y, z) => new T.Vector3(x, y, z)
const width = 1.92, height = 2.40, thickness = .014
const viewPose = {x:.16,y:2.15,z:.95,p:.985,f:1}
const pad = i => String(i).padStart(2,'0')
const rolls = ['自然', '慢日子', '远方', '还是我们']

// Keep closing punctuation with the preceding character and open quotes with
// the one that follows. Prefer a pause when one falls near the end of a line.
function wrapNote(c,text,maxWidth){
  const lines=[]
  for(const paragraph of text.trim().split(/\r?\n/)){
    const units=paragraph.trim().match(/[「『（《“‘【〈]*.[，。！？、：；…—」』）》”’】〉,.!?]*/gu)||[]
    let start=0
    while(start<units.length){
      let end=start+1,pause=0
      while(end<units.length){
        const segment=units.slice(start,end).join('')
        if(/[，。！？、：；…—」』）》”’】〉]$/u.test(segment)&&c.measureText(segment).width>maxWidth*.57)pause=end
        if(c.measureText(segment+units[end]).width>maxWidth)break
        end++
      }
      if(end<units.length&&pause)end=pause
      else if(end===units.length-1&&end>start+2)end--
      lines.push(units.slice(start,end).join(''))
      start=end
    }
  }
  return lines
}

// A separate density field for the emulsion keeps individual areas of the print
// coming up at different rates, even when the paper is at rest in the bath.
const emulsion = `
uniform float density;
uniform float grainSeed;
uniform float clarity;
uniform vec2 crop;
float grainAt(vec2 p) {
  vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  a += dot(a, a.yzx+33.33);
  return fract((a.x + a.y)*a.z);
}
float cloud(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3.0-2.0*f);
  return mix(mix(grainAt(i), grainAt(i+vec2(1,0)), f.x),
             mix(grainAt(i+vec2(0,1)), grainAt(i+vec2(1,1)), f.x), f.y);
}
`
const imageLayer = `
vec2 p = (vMapUv * vec2(1.92,2.40) - vec2(.097,.136))/vec2(1.726,2.166);
vec2 edges = min(p,1.-p);
float frame = smoothstep(-.001,.001,min(edges.x,edges.y));
vec3 img = texture2D(map, (clamp(p,0.,1.)-.5)*crop+.5).rgb;
float grain = grainAt(floor(vMapUv*vec2(1024.,768.)));
vec3 base = vec3(.958,.919,.821) * (.974+.042*grain);
vec2 cell = p * vec2(3.8,2.5) + vec2(grainSeed, .1);
float mottling = .5*cloud(cell) + .29*cloud(cell*2.7) +
                 .14*cloud(cell*6.5) + .07*cloud(cell*19.);
float soak = density*1.85 - .17 - .58*mottling - .17*p.y - .06*grain;
float dark = smoothstep(.0,.84,soak);
float color = smoothstep(.18,.92,soak);
float silver = dot(img,vec3(.299,.587,.114));
vec3 sepia = vec3(1.,.83,.61) * (silver+.034);
vec3 printColor = mix(sepia,img,color*(.46+.53*clarity));
diffuseColor.rgb *= mix(base, printColor*(.97+.06*grain), frame*dark);
`

// The liquid has an actual displaced surface. Reflections come from a strip
// light and the red safelight above the tray. All distances are in desk units.
function developer(w, h) {
  const ripples = Array.from({ length: 5 }, () => new T.Vector4(0, 0, -100, 0))
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      time: { value: 0 }, size: { value: new T.Vector2(w, h) },
      ripples: { value: ripples },
    },
    vertexShader: `
      uniform float time;
      uniform vec2 size;
      uniform vec4 ripples[5];
      varying vec2 plane;
      varying vec3 world, normalW;
      void main() {
        vec3 pos = position;
        plane = pos.xy;
        vec2 edge = size*.5-abs(pos.xy);
        float rim = min(edge.x,edge.y);
        float a = dot(pos.xy,vec2(5.2,3.1))+time*1.7;
        float b = dot(pos.xy,vec2(2.3,-8.7))-time*1.2;
        float z = .005*sin(a)+.0025*sin(b);
        vec2 slope = vec2(5.2,3.1)*.005*cos(a)+vec2(2.3,-8.7)*.0025*cos(b);
        for(int i=0;i<5;i++) {
          vec4 r = ripples[i];
          float age = time - r.z;
          if(age<0. || age>2.8) continue;
          vec2 off = pos.xy-r.xy;
          float d = length(off);
          float f = d-age*2.55;
          float amp = r.w * exp(-1.65*age-2.8*f*f) / (1.+.8*d);
          z += sin(17.*f)*amp;
          slope += off * amp * (17.*cos(17.*f)-5.6*f*sin(17.*f)) / max(d,.02);
        }
        float edgePull = exp(-24.*rim);
        slope += sign(pos.xy)*.53*edgePull*
                 vec2(step(edge.x,edge.y),step(edge.y,edge.x));
        pos.z += z*smoothstep(.0,.16,rim) + .02*edgePull;
        normalW = mat3(modelMatrix) * vec3(-slope,1.);
        world = (modelMatrix*vec4(pos,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }
    `,
    fragmentShader: emulsion + `
      uniform vec2 size;
      uniform float time;
      varying vec2 plane;
      varying vec3 world, normalW;
      void main() {
        vec2 b = abs(plane) - .5*size + .29;
        float dist = length(max(b,0.)) + min(max(b.x,b.y),0.) - .29;
        if(dist>0.) discard;
        vec3 viewDir = normalize(cameraPosition-world);
        vec3 n = normalize(normalW);
        vec3 reflection = reflect(-viewDir,n);
        vec2 p = plane+reflection.xy*3.3;
        vec2 drift = vec2(time*.094,time*.071);
        vec2 swirl = 2.4*plane + 2.8*reflection.xy;
        float fog = .54*cloud(1.13*swirl+drift) +
                    .28*cloud(swirl*3.72-drift)+.18*cloud(swirl*8.9);
        float scratch=grainAt(floor(plane*vec2(145.,340.)));
        float grazing = 1.-max(dot(n,viewDir),0.);
        float a = abs(p.y-.39*p.x-2.54);
        float bar = (1.-smoothstep(.03,.34,a))*(1.-smoothstep(-1.3,1.5,p.x));
        float spill = exp(-a*a*2.3);
        float glow = exp(-2.5*dot(p-vec2(2.15,-.32),p-vec2(2.15,-.32)));
        float glint = pow(max(0.,dot(reflection,normalize(vec3(.16,.41,1.)))),115.);
        float rim = exp(dist*38.);
        vec3 rgb = vec3(.057,.015,.006) + vec3(1.3,.27,.075)*(glow*.34+rim*.19+spill*.17)
                       + vec3(1.,.75,.5)*(bar*.26+glint+grazing*.23)
                       + vec3(.98,.54,.21)*(.44*fog*fog+.1*scratch);
        gl_FragColor=vec4(rgb,clamp(.17+bar*.09+glow*.29+spill*.075+
                                  rim*.38+grazing*.46+glint*.26,.0,.93));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const water = new T.Mesh(new T.PlaneGeometry(w,h,124,94),material)
  let cursor = 0
  water.renderOrder = 3
  water.tick = t => { material.uniforms.time.value = t }
  water.splash = (x,y,amplitude = .039) => {
    ripples[cursor].set(x,y,material.uniforms.time.value,amplitude)
    cursor = (cursor + 1) % ripples.length
  }
  return water
}


export function tray(ctx){return buildDesk(ctx, false)}
export function buildDesk(ctx, isLightbox) {
  const {root, ids, photos} = ctx
  const count=ids.length, batch=ids.join(',')
  const previous=ctx.memory.prints
  let current=previous?.batch===batch?Math.min(previous.count,count):0
  let now=0, elapsed=0, stage=current===count?'done':'stack', viewer=null
  let amount=0, bonus=0, lastStir=-1e3, seed=2147
  function random(){ seed=48271*seed%2147483647;return seed/2147483647 }
  const bathX=0,bathY=0, trayW=5.43,trayH=3.66, deskAngle=-.003
  const stackX=-4.12,stackY=-.37,stackScale=1.09,paperAngle=.061
  if(!isLightbox){Object.assign(ctx.focus,viewPose);buildPad(ctx,false)}
  const skin=(map,color=0xffffff)=>new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false})
  function writing(c,str,x,y,size,color='#40241a',max=640){
    c.fillStyle=color
    c.font=size+'px '+hand;c.fillText(str,x,y,max)
  }
  function put(parent, obj, x=0,y=0,z=0) {
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  const group = (parent,x=0,y=0,z=0) => put(parent,new T.Group(),x,y,z)
  function mat(color, roughness=.64, metalness=0, extra={}) {
    return new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
  }
  function mesh(parent, geo, material, x=0,y=0,z=0, cast=true) {
    const o = put(parent,new T.Mesh(geo,material),x,y,z)
    o.castShadow = cast
    o.receiveShadow = true
    return o
  }
  const geometries = new Map()
  function shared(key, make) {
    if (!geometries.has(key)) geometries.set(key,make())
    return geometries.get(key)
  }
  function rect(w,h,r) {
    const x=w/2, y=h/2, s=new T.Shape()
    s.moveTo(-x+r,-y)
    s.lineTo(x-r,-y)
    s.quadraticCurveTo(x,-y,x,-y+r)
    s.lineTo(x,y-r)
    s.quadraticCurveTo(x,y,x-r,y)
    s.lineTo(-x+r,y)
    s.quadraticCurveTo(-x,y,-x,y-r)
    s.lineTo(-x,-y+r)
    s.quadraticCurveTo(-x,-y,-x+r,-y)
    return s
  }
  function brick(parent,w,h,d,r,m,...pos) {
    const geo = shared(['b',w,h,d,r].join('/'), () => {
      if (!r) return new T.BoxGeometry(w,h,d)
      const bevel = Math.min(.018,d*.22,r*.35)
      const g = new T.ExtrudeGeometry(rect(w-bevel*2,h-bevel*2,r-bevel), {
        depth:d-bevel*2, curveSegments:5,
        bevelSize:bevel, bevelThickness:bevel, bevelSegments:3,
      })
      g.translate(0,0,-d/2+bevel)
      const {position,uv} = g.attributes
      for(let i=0;i<position.count;i++) {
        uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
      }
      return g
    })
    return mesh(parent,geo,m,...pos)
  }
  function disk(parent,r,d,m,...pos) {
    const geo = shared(['d',r,d].join('/'), () =>
      new T.CylinderGeometry(r,r,d,r>.2?64:16).rotateX(PI/2))
    return mesh(parent,geo,m,...pos)
  }
  function plane(parent,w,h,m,...pos) {
    const geo = shared(['p',w,h].join('/'), () => new T.PlaneGeometry(w,h))
    return mesh(parent,geo,m,...pos)
  }
  function tube(parent,points,r,m,steps=48) {
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,r,7),m)
  }
  function canvasMap(w,h,draw) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    if(draw) draw(canvas.getContext('2d'),w,h)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  function fibers(c,w,h,num) {
    for(let i=0;i<num;i++) {
      c.fillStyle = random()>.5?'rgba(116,69,23,.072)':'rgba(255,255,255,.13)'
      c.fillRect(random()*w,random()*h,random()*3+.5,.4+random()*1.5)
    }
  }
  const woodMap = canvasMap(128,512,(c,w,h)=>{
    c.fillStyle='#eeb77d'
    c.fillRect(0,0,w,h)
    for(let i=0;i<320;i++) {
      const x = random()*w
      c.strokeStyle = random()>.5?'rgba(255,225,143,.36)':'rgba(104,40,20,.19)'
      c.lineWidth = random()*1.4
      c.beginPath()
      c.moveTo(x,0)
      c.bezierCurveTo(x+9,h*.32,x-7,h*.6,x+2,h)
      c.stroke()
    }
    fibers(c,w,h,3800)
  })
  const wood = mat(0xffeacd,.51,0,{map:woodMap})
  const metal = mat(0xbcbac3,.28,.82)
  const brass = mat(0xc5965c,.34,.73)
  const black = mat(0x221c1b,.45,.12)
  const rubber = mat(0x71271c,.61)
  const edge = mat(0xe1ceb6,.8)
  const ghost = new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false})

  // A rolled metal lip, sloping glazed walls and a brushed base, all made from
  // one continuous cross section so the rim catches the lamp at any angle.
  const bath = group(root,bathX,bathY,0)
  bath.rotation.z = deskAngle
  const enamel = mat(0x936749,.26,.83)
  const glaze = mat(0x784338,.45,.54)
  const trim = mat(0xe3d5b0,.25,.92)
  const w = trayW, h = trayH
  const profile = [
    [.35,.035], [.26,.036], [.20,.085], [.164,.22],
    [.066,.438], [.041,.444], [.013,.468], [.005,.489],
    [.019,.508], [.055,.512], [.072,.49], [.081,.455],
    [.117,.26], [.15,.195], [.2,.158], [.25,.141], [.29,.139],
  ]
  const loops = profile.map(([inset,z]) => {
    const ring = [], r = .44-.46*inset
    for(let corner=0;corner<4;corner++) {
      const cx = (corner===0||corner===3?1:-1)*(w*.5-inset-r)
      const cy = (corner<2?1:-1)*(h*.5-inset-r)
      for(let s=0;s<=12;s++) {
        const phi = (corner+s/12)*PI*.5
        ring.push([cx+r*Math.cos(phi),cy+r*Math.sin(phi),z])
      }
    }
    return ring
  })
  const shell = new T.BufferGeometry(), faces = []
  const sides = loops[0].length
  shell.setAttribute('position',new T.Float32BufferAttribute(loops.flat(2),3))
  for(let j=0;j<loops.length-1;j++) {
    for(let k=0;k<sides;k++) {
      const a=j*sides+k, b=j*sides+(k+1)%sides
      faces.push(a,b,a+sides, b,b+sides,a+sides)
    }
  }
  shell.setIndex(faces)
  shell.computeVertexNormals()
  shell.addGroup(0,5*sides*6,0)
  shell.addGroup(5*sides*6,3*sides*6,1)
  shell.addGroup(8*sides*6,(loops.length-9)*sides*6,0)
  mesh(bath,shell,[enamel,trim])
  brick(bath,w-.4,h-.4,.117,.34,glaze,0,0,.081)
  const water=put(bath, developer(w-.21,h-.21),0,0,.363)
  const cans=[[3.56,1.04,.88],[4.66,.55,.27],[3.62,-.55,-.51],[4.75,-1.36,-.16]]
  cans.forEach(([x,y,a],i)=>canister(root,i,x,y,0,.423).rotation.z=a)
  // Remaining sheets are counted by the handwritten annotation on the top sheet.
  const stackZ=i=>.067+(count-i)*.024
  const pack=group(root,stackX,stackY,0)
  pack.rotation.z=paperAngle
  const mark=canvasMap(480,600), ink=plane(root,width*stackScale,height*stackScale,skin(mark),0,0,0,false)
  let top=-1
  function annotate(){
    pack.visible=current<count
    const i=current+(stage==='stack'||stage==='dip'&&elapsed<.08?0:1)
    if(i>=count){ink.visible=false;return}
    const sheet=prints[i].obj
    ink.position.copy(sheet.position);ink.position.z+=.019
    ink.rotation.z=sheet.rotation.z
    if(top===i)return
    top=i
    const c=mark.image.getContext('2d')
    c.clearRect(0,0,480,600)
    label(c,'七号暗房  ·  光面相纸',240,49,23,kai,'#84513b','center',1)
    label(c,'还剩 '+(count-i)+' 张',240,296,74,hand,'#ac3016','center')
    mark.needsUpdate=true
  }
  brick(pack,width*stackScale,height*stackScale,.062,.01,edge,0,0,.036)
  const hands=group(root)
  // The origin of the tongs is at the rubber jaws.
  const pivot=1.67
  const jaws=[-1,1].map(sign=>{
    const jaw=group(hands,pivot,0,sign*.026)
    brick(jaw,2.32,.174,.049,.062,wood,1.16-pivot,0,0)
    brick(jaw,.332,.179,.060,.04,rubber,.137-pivot,0,sign*.004)
    disk(jaw,.035,.012,black,.434,0,sign*.03)
    return jaw
  })
  disk(hands,.072,.104,metal,pivot,0,0)
  disk(hands,.039,.115,brass,pivot,0,0)
  brick(hands,2.54,.68,.21,0,ghost,1.15,0,0,false)
  function grip(a){
    jaws[0].rotation.y=-a;jaws[1].rotation.y=a
  }
  function tool(x,y,z,angle,s,aperture) {
    hands.position.set(x,y,z)
    hands.rotation.set(0,0,angle,'ZYX')
    hands.scale.setScalar(s)
    grip(aperture)
  }
  const resting = {x:1.68,y:-.92,z:.59,angle:-.912,scale:.816}
  function park(){
    const r=resting
    tool(r.x,r.y,r.z,r.angle,r.scale,.061)
  }
  park()

  const wet=mat(0x8e4129,.07,.36,{transparent:true,opacity:.64})
  const bead=new T.SphereGeometry(1,12,8)
  const falling = Array.from({length:5}, () => {
    const drop = mesh(root,bead,wet,0,0,0,false)
    drop.visible = false
    return {drop,dt:0,from:0}
  })


  const lines=group(root)
  const pitch=Math.min(2.1,10.48/count)
  const scale=Math.min(1.293,pitch*.863)/width
  const reach=12,ropeY=2.31,ropeZ=4.01
  const cordZ=x=>ropeZ+.084*(x/reach)**2
  const rope=mat(0xb59773,.88)
  const path=Array.from({length:25},(_,k)=>v3(k-12,ropeY,cordZ(k-12)))
  tube(lines,path,.012,rope,48)
  brick(lines,2*reach,.3,.618,0,ghost,0,ropeY,ropeZ,false)
  const springGeo = new T.TorusGeometry(.06,.013,6,18)
  function clip(parent) {
    const leaves = [-1,1].map(sign => {
      const leaf = group(parent,0,.074,.077*sign)
      brick(leaf,.151,.59,.072,.026,wood,0,0,0)
      brick(leaf,.147,.166,.046,.015,wood,0,-.207,-.046*sign)
      return leaf
    })
    for(const x of [-.083,.083]) {
      mesh(parent,springGeo,metal,x,.074,0).rotation.y=PI*.5
    }
    brick(parent,.204,.032,.026,.011,metal,0,.089,.118)
    return leaves
  }

  const pins=ids.map((id,i)=>{
    const x=(i-.5*(count-1))*pitch-.36
    const y=ropeY,z=cordZ(x)
    const pin=group(lines,x,y,z),size=.672,angle=(random()-.5)*.08
    pin.scale.setScalar(size)
    pin.rotation.set(1.39,0,angle)
    const leaves=clip(pin)
    return {pin,leaves,x,y,z,size,angle}
  })
  const letter=canvasMap(780,975)
  const reverse=new T.MeshBasicMaterial({map:letter,color:0xffeee3})
  function writeNote(index){
    const id=ids[index], {title,date,note}=photos[id]
    const c=letter.image.getContext('2d')
    c.fillStyle='#f3e2d5';c.fillRect(0,0,780,975)
    fibers(c,780,975,32000)
    label(c,rolls[Math.floor(id/24)]+'  ·  第 '+pad(1+id%24)+' 格',68,88,36,kai,'#854933','left',1)
    const [,month,day]=String(date||'').split('.')
    writing(c,day?Number(month)+'月'+Number(day)+'日':date||'',69,246,65)
    let size=59,rows
    do{
      c.font=size+'px '+kai
      rows=wrapNote(c,String(note||title),645)
      if(rows.length*size*1.56<=575||size<=29)break
      size-=2
    }while(true)
    rows.forEach((line,i)=>label(c,line,65,365+i*size*1.56,size,kai,'#40241a'))
    letter.needsUpdate=true
  }
  // A segmented sheet allows a continuous curl through front, back and edge.
  function paper(id,i) {
    const density = {value:0}
    const clarity = {value:0}
    const paint = mat(0xffffff,.48,0,{map:photos[id].tex})
    paint.onBeforeCompile = shader => {
      const ratio=photos[id].image.width/photos[id].image.height
      shader.uniforms.crop={value:new T.Vector2(Math.min(1,.798/ratio),Math.min(1,ratio/.798))}
      shader.uniforms.density = density
      shader.uniforms.clarity = clarity
      shader.uniforms.grainSeed = {value:.774*i}
      shader.fragmentShader = emulsion + shader.fragmentShader
        .replace('#include <map_fragment>',imageLayer)
        .replace('#include <opaque_fragment>',
          'outgoingLight = mix(outgoingLight,diffuseColor.rgb,clarity);\n#include <opaque_fragment>')
    }
    const geo = new T.BoxGeometry(width,height,thickness,26,7,1)
    const position = geo.attributes.position
    const source = position.array.slice()
    const obj = mesh(root,geo,[edge,edge,edge,edge,paint,reverse])
    const a = paperAngle+(random()-.5)*.041
    const home = v3(stackX+(random()-.5)*.076,stackY+(random()-.5)*.069,stackZ(i))
    obj.position.copy(home)
    obj.rotation.z = a
    obj.scale.setScalar(stackScale)
    let lastBend = NaN
    function bend(value) {
      if(Math.abs(lastBend-value)<.0008) return
      lastBend=value
      for(let j=0;j<position.count;j++) {
        const x = source[3*j]/width+.5, y = source[3*j+1]/height
        position.setZ(j,source[3*j+2]+value*((1-x)*(1-x)+y*y*.36))
      }
      position.needsUpdate=true
      geo.computeVertexNormals()
    }
    return {obj,a,home,bend,density,clarity,angle:(random()-.5)*.133,dried:-100}
  }
  const prints = ids.map(paper)
  prints.forEach((p,i)=>{if(i<current){p.density.value=1;hangPose(i)}})
  function pose(p,x,y,z,angle,size,tilt=0,roll=0,bend=0) {
    p.obj.position.set(x,y,z)
    p.obj.rotation.set(tilt,roll,angle,'XYZ')
    p.obj.scale.setScalar(size)
    p.bend(bend)
  }

  function hangingPose(i,t) {
    const p=prints[i],pin=pins[i]
    const age=Math.max(0,t-p.dried)
    const sway=Math.exp(-age*2.84)*Math.sin(age*10.35)
    const angle=p.angle+.008*Math.cos(t*1.3+i)+.087*sway
    const tilt=1.386+.021*Math.sin(t*1.7+i*3)+sway*.24
    const offset=height*.5*scale+.082
    return {
      x:pin.x+Math.sin(angle)*offset,
      y:pin.y-Math.cos(angle)*offset*Math.cos(tilt),
      z:pin.z-Math.cos(angle)*offset*Math.sin(tilt),
      angle,tilt
    }
  }
  function hangPose(i) {
    const h=hangingPose(i,now)
    pose(prints[i],h.x,h.y,h.z,h.angle,scale,h.tilt,0,.031)
  }
  const surround=plane(root,44,36,ghost,viewPose.x,viewPose.y,viewPose.z,false)
  surround.rotation.x=viewPose.p
  surround.visible=false
  function fold(){
    if(!viewer)return false
    if(!viewer.closing){viewer.closing=true;ctx.sfx('paper')}
    return true
  }
  function inspect(index){
    if(viewer||index>=current)return
    viewer={index,travel:0,closing:false}
    surround.visible=true
    writeNote(index)
    ctx.sfx('paper')
    ctx.memory.readNote=true
    hints()
  }
  function view(dt){
    const v=viewer
    v.travel=clamp(v.travel+dt*(v.closing?-1.68:1.33))
    const z=span(v.travel,0,.97),turn=span(v.travel,.18,.96),wave=Math.sin(turn*PI)
    const h=hangingPose(v.index,now)
    const p=prints[v.index],pin=pins[v.index]
    const tilt=mix(h.tilt,viewPose.p,z),size=mix(scale,1.96,z)*(1-.13*wave)
    const dx=viewPose.x-.047,dy=viewPose.y-3.86*Math.sin(viewPose.p)+.36*Math.cos(viewPose.p)
    const dz=viewPose.z+3.86*Math.cos(viewPose.p)+.36*Math.sin(viewPose.p)
    pose(p,mix(h.x,dx,z),mix(h.y,dy,z)-.476*wave,
      mix(h.z,dz,z)+.411*wave,
      mix(h.angle,0,z),size,tilt,turn*PI,.031+.133*wave)
    p.clarity.value=.98*z
    const offset=height*.5*size
    pin.pin.position.set(mix(pin.x,p.obj.position.x,z),
      mix(pin.y,p.obj.position.y+Math.cos(tilt)*offset,z),
      mix(pin.z,p.obj.position.z+Math.sin(tilt)*offset,z))
    pin.pin.rotation.set(tilt,turn*PI,pin.angle*(1-z))
    pin.pin.scale.setScalar(mix(pin.size,1.49,z))
    if(v.closing&&!v.travel){
      p.clarity.value=0
      viewer=null;surround.visible=false
      hangPose(v.index)
      hints()
    }
  }
  const instructions={
    stack:'轻点左边的相纸',dip:'等它显影',developing:'等它显影',
    ready:'点一下右边的夹子', lifting:'', hanging:'',
    done:'轻点照片，读读背面的留言'
  }
  function hints(){
    if(isLightbox)return
    ctx.hint(viewer?'再点一下，挂回去':instructions[stage])
    if(!viewer&&stage==='done')ctx.next('保存相册',ctx.save)
    else ctx.next('',null)
  }
  function enter(next){stage=next;elapsed=0;hints()}
  function countUp(){ctx.progress('已晾晒 '+current+' / '+count+' 张')}
  function dip() {
    if(viewer || stage!=='stack') return
    amount=bonus=0
    lastStir=-1e3
    ctx.sfx('paper')
    enter('dip')
  }
  function stir(e) {
    if(viewer || stage!=='developing' || now-lastStir<.46) return
    lastStir=now
    const pos=e?.point?bath.worldToLocal(e.point.clone()):v3(.18,-.07,0)
    water.splash(pos.x,pos.y,.059)
    bonus=Math.min(.36,bonus+.115)
    ctx.sfx('water')
  }
  function lift() {
    if(viewer || stage!=='ready') return
    ctx.sfx('click')
    enter('lifting')
  }

  function action(){
    const can=name=>()=>!viewer&&stage===name
    ctx.action(pack,dip,{name:'放入相纸',enabled:can('stack')})
    ctx.action(bath,stir,{name:'轻晃显影液',enabled:can('developing')})
    ctx.action(hands,lift,{name:'夹起照片',enabled:can('ready')})
    prints.forEach((p,i)=>{
      ctx.action(p.obj,e=>{
        if(viewer)fold()
        else if(i<current)inspect(i)
        else if(i===current){
          if(stage==='stack')dip()
          else if(stage==='developing')stir(e)
          else if(stage==='ready')lift()
        }
      },{enabled:()=>viewer?viewer.index===i:i<current||i===current&&['stack','developing','ready'].includes(stage),name:photos[ids[i]].title})
    })
    ctx.action(surround,fold,{name:'把照片挂回去',enabled:()=>!!viewer})
  }
  countUp()
  if(!isLightbox){action();hints()}
  const paperZ=.286
  const angle=.052
  const startLift=v3(bathX,bathY,paperZ)
  const raised=v3(-.106,.860,2.847)
  const contact=v3(),gripPos=v3()
  const at=(prev,next,n)=>prev<n&&next>=n
  function against(p){
    contact.set(0,1.13,0).multiplyScalar(p.obj.scale.x)
    contact.applyQuaternion(p.obj.quaternion).add(p.obj.position)
  }
  function follow(p,x=1){
    against(p)
    const r=resting
    tool(mix(r.x,contact.x,x),mix(r.y,contact.y,x),
       mix(r.z,contact.z,x)+.76*Math.sin(x*PI),
       mix(r.angle,PI*.5,x),mix(r.scale,.956,x),.057-.052*x)
    hands.rotation.y=-1.28*x
    hands.rotation.x=-1.5*x
  }
  function drip(p,index) {
    const rec=falling[index%falling.length]
    const o=rec.drop
    o.position.set(-.68+random()*1.42,-1.07+random()*.19,0)
    o.position.applyQuaternion(p.obj.quaternion).add(p.obj.position)
    rec.from=o.position.z
    rec.dt=0
    o.visible=true
  }
  function drops(dt) {
    for(const rec of falling) {
      const d=rec.drop
      if(!d.visible) continue
      rec.dt+=dt
      d.position.z=rec.from-10*rec.dt**2
      d.scale.set(.026,.026,.039+rec.dt*.23)
      if(d.position.z<.358) {
        d.visible=false
        water.splash(d.position.x-bathX,d.position.y-bathY,.032)
      }
    }
  }
  function updateStage(dt) {
    if(stage==='done'||isLightbox)return
    const p=prints[current]
    const age=elapsed
    elapsed+=dt
    const t=elapsed
    const u=now-lastStir
    const agitation=u<2?Math.exp(-u*2.8)*Math.sin(u*11):0
    const pin=pins[current]
    const bump=.5+.5*Math.sin(now*3.2)
    if(stage==='stack') {
      pose(p,p.home.x,p.home.y,p.home.z,p.a,stackScale)
      return
    }
    if(stage==='dip') {
      const k=span(t,.08,.97)
      const arc=Math.sin(PI*k)
      const skim=span(t,0,.21)*(1-span(t,.24,.79))
      pose(p,mix(p.home.x,bathX,k),mix(p.home.y,bathY,k)+.62*skim,
        mix(p.home.z,paperZ,k)+arc*.95+.21*skim,
        mix(p.a,angle,k)-.16*arc,mix(stackScale,1,k),-.095*arc,.205*arc,.17*arc)
      if(at(age,t,.812)) {
        water.splash(.99,-.38,.061)
        ctx.sfx('water')
      }
      if(at(age,t,.936)) water.splash(-1.18,.68)
      if(t>=1.04) enter('developing')
      return
    }
    if(stage==='developing' || stage==='ready') {
      const wash = stage==='developing'?Math.sin(t*6.9)*Math.exp(-t*2.6):0
      pose(p,bathX+.117*agitation,bathY+.07*wash,paperZ+.011*agitation,
        angle+.026*agitation+.017*wash,1,.014*agitation,.011*wash)
      if(stage==='developing') {
        const gain = Math.min(bonus,dt*.23)
        bonus-=gain
        amount = clamp(amount+dt/2.43+gain)
        p.density.value=amount
        if(amount>=1) {
          ctx.sfx('click')
          enter('ready')
        }
      } else {
        hands.position.z=resting.z+.048*bump
        hands.rotation.z=resting.angle+.024*Math.sin(now*3.2)
      }
      return
    }
    if(stage==='lifting'){
      const k=span(t,.585,1.51)
      const flex=Math.sin(k*PI)
      gripPos.lerpVectors(startLift,raised,k)
      pose(p,gripPos.x,gripPos.y,gripPos.z,mix(angle,.034,k),1,
        1.35*k,-.128*flex,-.089*k-.135*flex)
      follow(p,span(t,0,.55))
      if(at(age,t,.55))ctx.sfx('clip')
      if(at(age,t,.756)){
        water.splash(.056,.894,.055)
        ctx.sfx('water')
      }
      if(at(age,t,.944))water.splash(-.36,-.58,.064)
      for(let i=0;i<3;i++)if(at(age,t,1.154+i*.14))drip(p,i)
      if(t>=1.51)enter('hanging')
      return
    }
    if(stage==='hanging'){
      const k=span(t,0,.914),arc=Math.sin(k*PI)
      const q=hangingPose(current,now)
      pose(p,mix(raised.x,q.x,k),mix(raised.y,q.y,k),
        mix(raised.z,q.z,k)+arc*.339,mix(.034,q.angle,k)+arc*.082,
        mix(1,scale,k),mix(1.35,q.tilt,k),0,mix(-.089,.031,k))
      pin.leaves[0].rotation.x=.179*(1-span(t,.842,.95))
      pin.leaves[1].rotation.x=-pin.leaves[0].rotation.x
      if(at(age,t,.89)){
        p.dried=now
        ctx.sfx('clip')
      }
      follow(p,1-span(t,.043,.641))
      if(t>=.96){
        park();current++
        ctx.memory.prints={batch,count:current}
        countUp()
        enter(current===count?'done':'stack')
      }
    }
  }
  const flipHint=canvasMap(620,220,c=>{
    c.save();c.translate(10,10)
    c.strokeStyle='#ef7459';c.lineWidth=4;c.beginPath()
    c.moveTo(145,139);c.quadraticCurveTo(68,104,9,16)
    c.lineTo(18,53);c.moveTo(9,16);c.lineTo(47,31);c.stroke()
    writing(c,'翻过来看看',182,176,79,'#ff9274',420)
    c.restore()
  })
  const arrow=plane(root,2.26,.81,skin(flipHint),pins[0].x+1.84,ropeY-.43,ropeZ-.201,false)
  arrow.rotation.x=viewPose.p;arrow.material.depthTest=false;arrow.renderOrder=9
  function update(t,dt){
    now=t
    const step=Math.min(.19,Math.max(0,dt))
    water.tick(t)
    updateStage(step);drops(step)
    for(let i=0;i<current;i++)if(viewer?.index!==i)hangPose(i)
    pins.forEach(({pin},i)=>{pin.visible=i<current||i===current&&stage==='hanging'&&elapsed>.622})
    arrow.visible=!isLightbox&&current===1&&!ctx.memory.readNote&&!viewer&&!(stage==='hanging'||stage==='lifting')
    if(viewer)view(step)
    annotate()
  }
  update(0,0)
  return {update,back:fold}
}
