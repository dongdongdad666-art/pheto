import * as T from './vendor/three.module.min.js'
export const hand='"STXingkai","华文行楷",STKaiti,KaiTi,"Kaiti SC","DFKai-SB",serif', kai='"STKaiti","KaiTi","Kaiti SC",serif', serif='"Noto Serif SC","Songti SC",SimSun,serif', mono='"Courier New",monospace'
export function surface(w,h,fn) {
 const can=document.createElement('canvas');can.width=w;can.height=h;const c=can.getContext('2d',{willReadFrequently:true})
 fn(c,w,h);const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=6;return map
}
export function grain(c,w,h,a=12,count=500){
 const img=c.getImageData(0,0,w,h),data=img.data
 let seed=8;const ran=()=>((seed=(seed*16807)%2147483647)/2147483647)
 for(let i=0;i<data.length;i+=4){const v=a*(ran()+ran()-1);data[i]+=v;data[i+1]+=v;data[i+2]+=v}
 c.putImageData(img,0,0)
 c.lineWidth=.7
 for(let i=0;i<count;i++){let x=ran()*w,y=ran()*h;c.strokeStyle=ran()>.56?'#5c34132e':'#fffaee55';c.beginPath();c.moveTo(x,y);c.lineTo(x+ran()*12-6,y+ran()*9);c.stroke()}
}
export function tint(c,w,h,col='#f4e6ce',a=14){
 c.fillStyle=col;c.fillRect(0,0,w,h)
 let grad=c.createLinearGradient(0,0,w,h)
 for(const [p,color] of [[0,'#6336101c'],[.12,'#713b0702'],[.35,'#fffff718'],[.63,'#53280008'],[.88,'#fff5e419'],[1,'#6a37081c']])grad.addColorStop(p,color)
 c.fillStyle=grad;c.fillRect(0,0,w,h);grain(c,w,h,a)
}
export function label(c,str,x,y,size,font=serif,color='#3a2318',align='left',space=0){
 c.save();c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=size+'px '+font;if('letterSpacing' in c)c.letterSpacing=space+'px';c.fillText(str,x,y);c.restore()
}
export function line(c,x,y,x2,y2,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
export function cover(c,i,x,y,w,h){
 const q=Math.min(i.width/w,i.height/h)
 c.drawImage(i,(i.width-w*q)/2,(i.height-h*q)/2,w*q,h*q,x,y,w,h)
}
export function group(p,x=0,y=0,z=0,r=0){
 const m=new T.Group();p.add(m);m.position.set(x,y,z);m.rotation.z=r;return m
}
export function mesh(p,geo,mat,x=0,y=0,z=0,sh=true){
 const m=new T.Mesh(geo,(mat?.isMaterial||Array.isArray(mat))?mat:new T.MeshStandardMaterial(typeof mat==='object'?mat:{color:mat}));m.castShadow=sh;m.receiveShadow=sh;m.position.set(x,y,z);p.add(m);return m
}
export function box(p,w,h,d,mat,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),mat,x,y,z)}
export function disk(p,r,d,mat,x,y,z){const m=mesh(p,new T.CylinderGeometry(r,r,d,56),mat,x,y,z);m.rotation.x=Math.PI/2;return m}
export function tube(p,pts,rad,mat){
 const path=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q)));return mesh(p,new T.TubeGeometry(path,pts.length*5,rad,8,false),mat)
}
export function plane(p,w,h,map,x=0,y=0,z=0,basic=false,alpha=false){
 const m=mesh(p,new T.PlaneGeometry(w,h),basic?new T.MeshBasicMaterial({map,transparent:alpha,side:T.DoubleSide}):new T.MeshStandardMaterial({map,roughness:.93,transparent:alpha,side:T.DoubleSide}),x,y,z,false);m.receiveShadow=!basic;return m
}
export function sheet(p,w,h,map,x,y,z,r=0,thick=.027){
 const g=group(p,x,y,z,r)
 box(g,w-.002,h-.002,thick,0xc5ae8f,0,0,thick/2);plane(g,w,h,map,0,0,thick+.001);return g
}
export function shadow(p,x,y,z,w,h,opacity=.75,angle=0,blur=.1){
 const tx=surface(256,256,(c)=>{c.filter='blur('+Math.round(256*blur*.5)+'px)';c.fillStyle='#120501';c.fillRect(42,42,172,172)})
 const m=plane(p,w*1.49,h*1.49,tx,x,y,z,true,true);m.material.opacity=opacity;m.material.depthWrite=false;m.rotation.z=angle;return m
}
export function clip(p,x,y,z,scale=1){
 const q=group(p,x,y,z,-.18);q.scale.setScalar(scale)
 tube(q,[[-.135,-.03,.015],[-.135,.105,.01],[-.10,.16,-.02],[.057,.16,-.02],[.1,.1,.003],[.1,-.59,.013],[.06,-.665,.022],[0,-.69,.025],[-.075,-.655,.024],[-.084,-.59,.027],[-.084,-.02,.026],[-.065,.036,.023],[-.018,.045,.022],[.021,.014,.025],[.022,-.52,.023]],.016,{color:0xdbc29b,metalness:.8,roughness:.28})
}
export function stamp(c,x,y,r=120,color='#ac3d25'){
 c.save();c.translate(x,y);c.rotate(.24);c.scale(r/100,r/100);c.globalAlpha=.85;c.lineWidth=3.4;c.strokeStyle=color
 for(const d of [98,92,65]){c.beginPath();c.arc(0,0,d,0,Math.PI*2);c.stroke()}
 let str='七号暗房  ·  胶片冲印';for(let i=0;i<str.length;i++){c.save();c.rotate((i-(str.length-1)/2)*.18);label(c,str[i],0,-78,17,mono,color,'center');c.restore()}
 c.beginPath();c.arc(0,-6,29,Math.PI,Math.PI*2);c.stroke()
 for(let i=0;i<9;i++){let r=Math.PI*i/8;c.beginPath();c.moveTo(35*Math.cos(r),-6-35*Math.sin(r));c.lineTo(44*Math.cos(r),-6-44*Math.sin(r));c.stroke()}
 for(let i=0;i<3;i++){let u=-4+9*i;c.beginPath();for(let x=-49;x<52;x++)c.lineTo(x,u+2*Math.sin(x/6));c.stroke()}
 label(c,'35 毫米',0,36,18,mono,color,'center',3)
 label(c,'✶   邮戳   ✶',0,78,14,mono,color,'center')
 for(let i=0;i<4;i++){c.beginPath();for(let x=-173;x<-42;x++)c.lineTo(x,32+i*12+4*Math.cos(x/10));c.stroke()}
 c.restore()
}
export function printMap(ph,caption,form='square'){
 return surface(780,form==='square'?864:626,(c,w,h)=>{
 tint(c,w,h,'#ffefd9');cover(c,ph.image,38,38,w-76,h-180)
 c.save();c.translate(w/2,h-79);c.rotate(-.026)
 label(c,caption||ph.title,0,0,54,hand,'#34241a','center',6)
 c.restore()
 })
}
export function mix(a,b,f){return a+(b-a)*f}
export function smooth(f){f=Math.max(0,Math.min(1,f));return f*f*(3-2*f)}