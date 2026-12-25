import * as T from './vendor/three.module.min.js'
import {surface,grain,group,mesh,disk,box,shadow} from './art.js'
export const names=['自然','慢日子','远方','还是我们']
const iso=[200,400,160,800]
const labelColors=[['#fff1cf','#7c170d','#8b1308'],['#ff511e','#270804','#27150c'],['#172918','#eed492','#d39c49'],['#0a0a0b','#efd3a1','#d7ab64']]
function wrapper(i){
 const [paper,ink,trim]=labelColors[i]
 return surface(1024,2304,(c,w,h)=>{
  c.fillStyle=paper;c.fillRect(0,0,w,h)
  c.fillStyle='#090606';c.fillRect(0,0,w,300);c.fillRect(0,1550,w,604)
  c.fillStyle=trim
  for(const x of [0,1006])c.fillRect(x,0,18,h)
  for(const x of [24,999])c.fillRect(x,0,2,h)
  c.fillStyle=ink;c.textAlign='center'
  c.font='206px "STXingkai","华文行楷","STKaiti",KaiTi,"Kaiti SC",serif'
  if('letterSpacing' in c)c.letterSpacing='12px'
  c.fillText(names[i],w/2+5,1106,896)
  c.font='bold 54px STKaiti,KaiTi,"Kaiti SC",serif'
  if('letterSpacing' in c)c.letterSpacing='1px'
  c.fillText('第 0'+(i+1)+' 卷 · '+iso[i]+' 度 · 24 张',512,1210)
  c.font='bold 43px STKaiti,KaiTi,"Kaiti SC",serif'
  c.fillText(['2022–2023','2024','2024 年 9 月','2025'][i],512,1400)
  c.fillStyle='#f6d498';c.fillText('七 号 暗 房   /   35 毫 米 彩 色 胶 片',512,2152)
  for(let j=0;j<62;j++){let w=j%3===0?7:3;c.fillRect(138+12*j,1910,w,142)}
  grain(c,w,h,10,140)
 })
}
const metal=(v,r=.32,m=.84)=>new T.MeshStandardMaterial({color:v,metalness:m,roughness:r})
export function canister(parent,index,x,y,z,scale=1){
 const g=group(parent,x,y,z);g.userData.roll=index;g.scale.setScalar(scale)
 const lip=metal(0x92755f,.225,.94),dark=metal(0x251e19,.42,.75),gold=metal(0xffda9d,.2,.51),steel=metal(0x7c573e,.34,.7)
 const band=(r,z1,z2,m)=>disk(g,r,z2-z1,m,0,0,(z2+z1)/2)
 const sleeve=new T.CylinderGeometry(1.256,1.256,2.9,96,1,true)
 const {uv,position}=sleeve.attributes
 for(let k=0;k<position.count;k++){
  const s=uv.getX(k),v=uv.getY(k);uv.setXY(k,1-v,s)
 }
 const body=mesh(g,sleeve,{map:wrapper(index),roughness:.5,metalness:.11},0,0,1.65)
 body.rotation.x=Math.PI/2;body.rotation.y=Math.PI
 for(const [a,b] of [[.018,.255],[3.045,3.285]]){
  band(1.333,a,b,lip)
  band(1.253,a-.01,b+.01,dark)
  band(1.343,a,a+.022,steel);band(1.344,b-.018,b+.006,gold)
 }
 band(1.3,3.275,3.296,steel);band(1.18,3.294,3.307,steel)
 band(.54,3.30,3.32,dark);band(.381,3.31,3.71,metal(0x1a1715,.45,.5));band(.364,3.708,3.735,dark)
 band(.264,3.734,3.858,lip);band(.195,3.85,3.86,dark)
 band(.45,.002,.02,dark)
 box(g,.083,.22,2.853,0x110d0a,1.25,-.07,1.65)
 box(g,.062,.085,2.835,0x25130c,1.292,-.145,1.65)
 return g
}
export function lying(g,i,x,y,angle,scale){
 const a=[.24,.285,.33,.34][i],S=Math.sin(a),C=Math.cos(a)
 g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,C,S),new T.Vector3(0,S,-C),new T.Vector3(-1,0,0)))
 g.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle))
 g.scale.set(scale,scale,scale*1.19)
 g.position.set(x+Math.cos(angle)*1.65*g.scale.z,y+Math.sin(angle)*1.65*g.scale.z,1.345*scale)
}
export function pencil(parent,x,y,r,i){
 const g=group(parent,x,y,.085,r)
 function piece(bottom,top,h,y,col){
  return mesh(g,new T.CylinderGeometry(top,bottom,h,28),{color:col,roughness:.47},0,y,0)
 }
 piece(.074,.074,1.93,0,[0x151318,0xf6eacf,0xf6bc5d][i])
 piece(.077,.077,.43,-1.135,[0xee1916,0xbd000c,0xd39026][i])
 piece(.077,.077,.035,-.965,0x322117)
 piece(.081,.081,.062,-1.33,i===2?0x2c2014:0xb80009)
 piece(.074,.018,.235,1.08,i===2?0xffcf83:0x250f0b)
 piece(.021,.003,.06,1.227,i===2?0x080606:0xa8080b)
 return g
}