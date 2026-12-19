// Small models share their meshes and finishes across film cuts, Studio and the reel renderer.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const ink = '#182b36', brass = '#b59552', wood = '#925d38', oak = '#b77d50', paper = '#f0dfb6'
export const group = (parent?: T.Object3D, x=0,y=0,z=0) => {
  const g=new T.Group(); g.position.set(x,y,z); parent?.add(g); return g
}
const materials=new Map<string,T.MeshStandardMaterial>()
export function finish(color:string, metal=0) {
  const key=color+metal
  if (!materials.has(key)) materials.set(key,new T.MeshStandardMaterial({color,roughness:metal ? .37 : .78,metalness:metal}))
  return materials.get(key)!
}
const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,24,16), cylinder=new T.CylinderGeometry(1,1,1,24)
export function mesh(p:T.Object3D,geometry:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1){
  const o=new T.Mesh(geometry,m); o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o
}
export const box=(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:string,m=0)=>mesh(p,cube,finish(c,m),x,y,z,w,h,d)
export const oval=(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:string,m=0)=>mesh(p,sphere,finish(c,m),x,y,z,w,h,d)
export const drum=(p:T.Object3D,x:number,y:number,z:number,r:number,h:number,c:string,m=0)=>mesh(p,cylinder,finish(c,m),x,y,z,r,h,r)
export function rod(p:T.Object3D,a:number[],b:number[],r:number,c:string,m=0){
  const av=new T.Vector3(...a),bv=new T.Vector3(...b);const o=drum(p,(av.x+bv.x)/2,(av.y+bv.y)/2,(av.z+bv.z)/2,r,av.distanceTo(bv),c,m)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return o
}
const rings=new Map<number,T.TorusGeometry>()
export function ring(p:T.Object3D,x:number,y:number,z:number,r:number,width:number,c:string){
  const ratio=Number((width/r).toFixed(3));if(!rings.has(ratio))rings.set(ratio,new T.TorusGeometry(1,ratio,8,40))
  return mesh(p,rings.get(ratio)!,finish(c,.36),x,y,z,r,r,r)
}
export type Art = 'label'|'register'|'phone'|'map'|'poster'|'ticket'|'portrait'|'rule'|'clock'|'board'
const cards=new Map<string,T.MeshBasicMaterial>()
function portrait(g:CanvasRenderingContext2D,x:number,y:number,size:number,ward=false){
  g.save();g.translate(x,y);g.scale(size,size)
  g.fillStyle=ward?'#a6beb0':'#708b91';g.fillRect(-.48,-.5,.96,1)
  g.fillStyle=ward?'#dde5ce':'#243e4b';g.beginPath();g.ellipse(0,.51,.41,.36,0,0,7);g.fill()
  g.fillStyle='#b98161';g.fillRect(-.075,.1,.15,.21);g.fillStyle='#dbab83';g.beginPath();g.ellipse(0,-.04,.236,.31,0,0,7);g.fill()
  g.fillStyle=ink;g.beginPath();g.moveTo(-.23,-.04);g.quadraticCurveTo(-.34,-.44,.06,-.38);g.quadraticCurveTo(.28,-.37,.24,-.05);g.lineTo(.14,-.2);g.quadraticCurveTo(0,-.08,-.19,-.1);g.fill()
  for(const dx of [-.09,.09]){g.beginPath();g.ellipse(dx,-.035,.021,.035,0,0,7);g.fill()}
  g.lineWidth=.012;g.strokeStyle='#754333';g.beginPath();g.arc(0,.077,.064,.12,3.0);g.stroke();g.restore()
}
function artMaterial(kind:Art,lines:string[],bg:string,fg:string){
  const key=[kind,...lines,bg,fg].join('|');if(cards.has(key))return cards.get(key)!
  const cv=document.createElement('canvas'); cv.width=768;cv.height=kind==='phone'?1024:kind==='label'?160:512
  const g=cv.getContext('2d')!,w=cv.width,h=cv.height
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.globalAlpha=.22;g.lineWidth=2;g.strokeRect(12,12,w-24,h-24);g.globalAlpha=1
  function txt(t:string,x:number,y:number,size:number,align:CanvasTextAlign='left',serif=false){
    g.font=(serif?'italic 600 ':'650 ')+size+'px '+(serif?'Georgia':'Arial');g.fillStyle=fg;g.textAlign=align;g.fillText(t,x,y,w-48)
  }
  if(kind==='register'){
    txt('MUNICIPAL SCHOOL     /     ATTENDANCE',32,46,23);g.fillStyle='#ac4c37';g.fillRect(32,65,w-64,4)
    portrait(g,208,205,206,true);portrait(g,562,205,206)
    txt(lines[0]||'WARD COPY',208,348,33,'center');txt(lines[1]||'CLASS COPY',562,348,33,'center')
    for(const x of [66,429]){g.strokeStyle='#787169';g.strokeRect(x,383,260,65);txt('Initial here',x+18,427,24,'left',true)}
    txt(lines[2]||'8B      •      CORRECTION SLIP',36,485,21)
  } else if(kind==='phone'||kind==='portrait'){
    portrait(g,w/2,h*.48,Math.min(w*.94,h*.91),kind==='phone')
    txt(lines[0]||'KABIR',w/2,h*.93,46,'center');if(kind==='phone'){txt('●  LIVE     WARD 04',40,74,32);g.fillStyle='#d26351';g.beginPath();g.arc(w/2,h*.978,14,0,7);g.fill()}
  } else if(kind==='clock'){
    g.translate(w/2,h/2);const r=210;g.fillStyle=bg;g.beginPath();g.arc(0,0,r,0,7);g.fill()
    for(let i=0;i<60;i++){g.save();g.rotate(i*Math.PI/30);g.fillStyle=fg;g.fillRect(-2,-r,i%5?2:5,i%5?9:20);g.restore()}
    const [hh,mm]=(lines[0]||'08:58').split(':').map(Number)
    for(const [n,len] of [[hh*5+mm/12,.54],[mm,.84]]){g.save();g.rotate(n*Math.PI/30);g.fillStyle=fg;g.fillRect(-4,-r*len,8,r*len);g.restore()}txt(lines[0],0,100,28,'center')
  } else if(kind==='map'){
    txt('RELIEF SCHOOL   ·   JULY 1986',32,65,32)
    for(let j=0;j<5;j++){g.strokeStyle='#627f85';g.lineWidth=5;g.strokeRect(55+j*95,96+j*39,180,110)}
    g.setLineDash([9,8]);g.beginPath();g.moveTo(70,188);g.lineTo(323,201);g.lineTo(323,360);g.lineTo(630,360);g.stroke();g.setLineDash([]);txt(lines[0]||'BINDERY  →',w/2,465,42,'center')
  } else if(kind==='label'){
    txt(lines[0],w/2,h*.68,Math.min(85,1150/Math.max(10,lines[0].length)),'center')
  } else{
    const board=kind==='board';txt(board?'CLASS VIII  /  B':'DISTRICT SCHOOL   •   RECORD OFFICE',36,56,25)
    g.strokeStyle=fg;g.globalAlpha=.3
    for(let y=96;y<h-20;y+=48){g.beginPath();g.moveTo(28,y);g.lineTo(w-28,y);g.stroke()}g.globalAlpha=1
    lines.forEach((l,i)=>txt(l,42,145+i*Math.min(69,285/Math.max(1,lines.length-1)),Math.min(52,Math.floor(1000/Math.max(l.length,15))), 'left',i>0))
  }
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:tx,side:T.DoubleSide,toneMapped:false});cards.set(key,mat);return mat
}
const plane=new T.PlaneGeometry()
export function card(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,kind:Art,lines:string[],bg=paper,fg=ink){
  return mesh(p,plane,artMaterial(kind,lines,bg,fg),x,y,z,w,h,1)
}
// Batch stationary set dressing by finish. Actors and moving props stay articulated.
export function batch(g:T.Group){
  g.updateWorldMatrix(true,true);const inverse=g.matrixWorld.clone().invert()
  const buckets=new Map<T.Material,T.BufferGeometry[]>()
  g.traverse(o=>{if(!(o instanceof T.Mesh)||Array.isArray(o.material))return
    const geo=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    const arr=buckets.get(o.material)??[];arr.push(geo);buckets.set(o.material,arr)})
  g.clear();for(const [m,geos] of buckets){const geo=mergeGeometries(geos);geos.forEach(v=>v.dispose());if(geo){const o=new T.Mesh(geo,m);o.userData.batched=true;g.add(o)}}
}
export function releaseSet(g:T.Object3D){g.traverse(o=>{if(o instanceof T.Mesh&&o.userData.batched)o.geometry.dispose()})}
