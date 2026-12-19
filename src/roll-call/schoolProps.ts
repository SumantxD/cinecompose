// Scale and pivots are in metres. The camera and the actors share these object positions.
import * as T from 'three'
import {ballDoor} from './ballDoor'
import { group,box,oval,rod,ring,card,batch,ink,brass,wood,oak,paper } from './modelling'

const red='#ce473e',metal='#8d9c9e',rubber='#293038',blue='#284d66',cream='#dfcda2'
function makeKey(p:T.Group,x:number,y:number,z:number){
  ring(p,x,y,z,.038,.009,brass);box(p,x,y-.079,z,.016,.106,.014,brass)
  box(p,x+.014,y-.116,z,.04,.015,.015,brass)
}
function bench(p:T.Group){
  for(let j=0;j<3;j++)box(p,0,.49,j*.088-.1,1.45,.048,.075,oak)
  for(const x of [-.59,.59])for(const z of [-.1,.1])box(p,x,.235,z,.045,.48,.045,metal)
}
function schoolBag(p:T.Group){
  box(p,0,.245,0,.32,.46,.19,'#ad673e');box(p,0,.155,.11,.27,.15,.055,'#b87949')
  for(const x of [-.1,.1])ring(p,x,.25,-.09,.105,.014,'#563e39')
  ring(p,0,.49,0,.042,.011,ink);card(p,0,.32,.105,.20,.055,'label',['V. DAS'],paper,ink)
}
function wheel(p:T.Group,x:number,z:number){
  const pivot=group(p,x,.125,z);const rim=ring(pivot,0,0,0,.079,.028,rubber);rim.rotation.y=Math.PI/2
  for(let j=0;j<3;j++){
    const a=j*2.094;rod(pivot,[0,0,0],[0,.073*Math.cos(a),.073*Math.sin(a)],.008,metal)
  }
  return pivot
}
export function trolley(p:T.Group){
  const cart=group(p)
  box(cart,0,.25,0,.65,.075,.80,blue)
  for(const x of [-.306,.306])for(const z of [-.375,.375])rod(cart,[x,.23,z],[x,.79,z],.017,metal)
  for(const z of [-.375,.375]){
    for(let j=0;j<6;j++)rod(cart,[-.306+j*.122,.26,z],[-.306+j*.122,.65,z],.007,metal)
    rod(cart,[-.306,.65,z],[.306,.65,z],.017,metal)
  }
  for(const x of [-.306,.306]){
    rod(cart,[x,.65,-.375],[x,.65,.375],.018,metal)
    for(let j=0;j<7;j++)rod(cart,[x,.26,-.375+j*.125],[x,.65,-.375+j*.125],.007,metal)
  }
  rod(cart,[-.306,.79,-.375],[.306,.79,-.375],.022,rubber)
  return {cart,wheels:[wheel(cart,-.30,.29),wheel(cart,.30,.29),wheel(cart,-.30,-.29),wheel(cart,.30,-.29)]}
}
export function whistle(p:T.Group,x:number,y:number,z:number){
  const w=group(p,x,y,z);oval(w,0,0,0,.048,.046,.034,brass);box(w,.052,.013,0,.081,.027,.056,brass)
  box(w,.003,.041,.002,.024,.008,.05,ink);ring(w,-.041,0,.003,.018,.004,metal);return w
}
function shoe(p:T.Group,x:number,y:number,z:number){
  oval(p,x,y+.035,z,.062,.042,.115,'#954d37')
  for(const side of [-1,0,1])oval(p,x+side*.032,y+.076,z+.018,.014,.015,.014,brass)
}
export function schoolProp(kind:string,words:string[]){
  if(kind==='ballDoor')return ballDoor()
  const root=group(),fixed=group(root),moving=group(root),second=group(root)
  const sign=(p:T.Group,x:number,y:number,z:number,w:number,h:number,lines:string[],bg=cream)=>card(p,x,y,z,w,h,lines.length>1?'rule':'label',lines,bg,ink)
  if(kind==='gate'||kind==='chain'||kind==='gateClosing'){
    for(const side of [-1,1]){
      const leaf=side<0?fixed:moving
      for(let j=0;j<7;j++)box(leaf,side*(.22+j*.16),.88,-.17,.027,1.75,.028,'#536567')
      for(const y of [.32,1.34])box(leaf,side*.71,y,-.17,1.06,.038,.04,metal)
    }
    for(let j=0;j<12;j++){const r=ring(second,-.30+j*.052,.82-.13*Math.sin(j*Math.PI/11),-.13,.033,.007,brass);r.rotation.y=j%2?.77:.06}
  }else if(['door','vent','lock','keySign','keySticker','lockedDoor'].includes(kind)){
    for(const x of [-.6,.6])box(fixed,x,1.14,-.23,.10,2.28,.15,wood)
    box(fixed,0,2.28,-.23,1.28,.11,.15,wood)
    if(kind==='lockedDoor'){
      box(moving,0,.48,-.21,1.08,.91,.095,'#426561')
      box(moving,0,1.87,-.21,1.08,.64,.095,'#426561')
      for(const x of [-.465,.465])box(moving,x,1.245,-.21,.15,.62,.095,'#426561')
      for(const x of [-.23,.23])box(moving,x,1.245,-.21,.016,.62,.032,metal)
    }else box(moving,0,1.11,-.21,1.08,2.15,.095,'#426561')
    sign(moving,0,1.82,-.155,.77,.17,['SPORTS ROOM'])
    box(moving,0,.82,-.145,.59,.255,.035,rubber)
    for(let j=0;j<6;j++)box(moving,-.24+j*.096,.82,-.12,.017,.25,.035,metal)
    if(kind==='vent'){for(let j=0;j<4;j++)oval(moving,-.19+j*.09,.8+.02*Math.sin(j),-.095,.026,.059,.044,'#cd9c76')}
    box(moving,.35,1.08,-.131,.24,.037,.04,metal)
    ring(second,.35,1.07,-.075,.055,.012,metal);box(second,.35,1.005,-.075,.121,.103,.045,brass)
    if(kind==='keySticker'){
      box(moving,0,1.39,-.154,.72,.26,.018,paper)
      card(moving,0,1.438,-.141,.62,.098,'label',['SPARE KEY'],paper,ink)
      card(moving,0,1.332,-.140,.65,.10,'label',['SCHOOL OFFICE'],paper,ink)
    }
    if(kind==='keySign')sign(moving,0,1.39,-.144,.78,.24,['SPARE KEY','School office'])
  }else if(kind==='hallbell'||kind==='bell'){
    rod(fixed,[-.19,1.79,-.22],[.18,1.79,-.22],.025,wood)
    rod(fixed,[0,1.79,-.22],[0,1.69,-.03],.014,metal)
    const shell=new T.LatheGeometry([[.025,.10],[.055,.07],[.074,-.02],[.107,-.078],[.118,-.09],[.09,-.096]].map(([x,y])=>new T.Vector2(x,y)),24)
    const bell=new T.Mesh(shell,new T.MeshStandardMaterial({color:brass,metalness:.51,roughness:.3,side:T.DoubleSide}));moving.add(bell);bell.position.y=1.58
    oval(second,0,1.49,.014,.027,.027,.024,metal)
  }else if(kind==='deskTap'){
    box(fixed,0,.74,.08,.94,.08,.55,oak)
    box(fixed,-.24,.79,.09,.23,.016,.29,'#c1b394')
    for(let j=0;j<5;j++)box(fixed,-.24,.799,-.005+j*.042,.19,.002,.005,'#82918f')
    oval(moving,.25,.83,.08,.23,.043,.052,'#c89973')
    oval(moving,.068,.819,.11,.070,.031,.056,'#c89973')
    oval(moving,.038,.806,.171,.018,.020,.061,'#c89973')
    box(moving,.43,.845,.08,.13,.12,.15,'#ece1ca')
  }else if(kind==='bag'){schoolBag(moving)
  }else if(kind==='ball'||kind==='bouncingBall'||kind==='looseBall'){oval(moving,0,.115,0,.106,.106,.106,'#bbc267');ring(moving,0,.115,0,.104,.004,paper).rotation.y=.65
  }else if(kind==='bench'||kind==='phone'){
    bench(fixed)
    if(kind==='phone'){
      box(moving,0,.066,.29,.22,.035,.36,ink)
      const face=group(moving,0,.091,.29);face.rotation.x=-1.30
      card(face,0,0,0,.196,.321,'label',['DAD CALLING'],'#87a68d','#152b2a')
    }
  }else if(['hook','ribbon','key','tray','chair'].includes(kind)){
    box(fixed,0,.753,-.18,.88,.06,.54,oak)
    for(const x of [-.37,.37])box(fixed,x,.37,-.28,.055,.72,.055,wood)
    box(fixed,0,1.51,-.425,.73,.49,.06,'#847656')
    rod(fixed,[0,1.62,-.40],[0,1.62,-.24],.012,brass)
    box(moving,-.018,1.55,-.235,.038,.153,.008,red);makeKey(moving,0,1.477,-.228)
    box(fixed,0,.806,-.08,.46,.022,.27,metal)
    for(const x of [-.23,.23])box(fixed,x,.83,-.08,.019,.06,.27,metal)
    if(kind==='chair'){box(fixed,0,.47,.27,.42,.065,.42,oak);for(const x of [-.17,.17])for(const z of [.11,.43])box(fixed,x,.23,z,.043,.46,.043,wood);box(fixed,-.18,.68,.1,.04,.45,.04,wood);box(fixed,.18,.68,.1,.04,.45,.04,wood);box(fixed,0,.87,.1,.4,.14,.04,oak)}
  }else if(kind==='officeSign'||kind==='busSign'||kind==='alarm'){
    sign(fixed,0,1.4,0,.83,.27,words)
  }else if(kind==='whistle'){
    whistle(moving,0,.96,.14);for(const x of [-.12,.12])rod(moving,[x,1.20,0],[-.04,.97,.14],.006,red)
  }else if(kind==='shoes'){
    shoe(moving,-.07,.23,0);shoe(moving,.07,.23,.02)
    for(const x of [-.07,.07])ring(moving,x,.36,0,.07,.008,red)
  }else if(kind==='window'||kind==='handle'){
    for(const x of [-.46,.46])box(fixed,x,1.05,-.15,.051,.72,.055,blue)
    for(const y of [.70,1.4])box(fixed,0,y,-.15,.96,.052,.055,blue)
    box(moving,.25,1.09,-.082,.18,.036,.041,red)
    if(kind==='window'){
      const fog=oval(fixed,0,1.15,-.161,.21,.15,.008,'#92a9ae');fog.material=new T.MeshBasicMaterial({color:'#bccfd0',transparent:true,opacity:.40})
      for(const k of [-.045,.045]){box(fixed,k,1.15,-.135,.006,.179,.009,'#536971');box(fixed,0,1.15+k,-.134,.18,.006,.009,'#536971')}
    }
  }
  batch(fixed);batch(moving);batch(second)
  return {root,update(action:string,u:number,t:number){
    moving.position.set(0,0,0);moving.rotation.set(0,0,0);second.position.set(0,0,0)
    if(kind==='hallbell'||kind==='bell'){
      moving.rotation.z=.13*Math.sin(t*6);moving.position.x=1.58*Math.sin(moving.rotation.z)
      if(action==='recoil')second.position.y=-.9*u
    }else if(kind==='chain'||kind==='gate'){
      moving.position.x=action==='pull'?.12*u:0;second.position.y=.026*Math.sin(t*5)
    }else if(kind==='gateClosing')moving.position.x=.68*Math.max(0,1-u*1.7)
    else if(kind==='bouncingBall'){moving.position.x=.19-.38*u;moving.position.y=.165*Math.abs(Math.sin(u*Math.PI*2))}
    else if(kind==='looseBall'){
      moving.position.set(.11,-.002,-.55)
      moving.scale.setScalar(.73)
      if(action==='shoeBall'||action==='walk')moving.position.set(-.31+.12*u,-.002,.045-.10*u)
      if(action==='ballDrop'){
        moving.position.z=-.04-.51*u
        moving.position.y+=.24*Math.abs(Math.sin(Math.PI*2*u))
      }
    }
    else if(kind==='ball')moving.position.x=.8-u*1.6
    else if(kind==='phone')moving.position.x=.008*Math.sin(t*25)
    else if(['hook','key','ribbon','tray'].includes(kind)&&['fall','grab','pull'].includes(action))moving.position.y=-(action==='fall'?.62:.13)*u
    else if(kind==='handle')moving.rotation.z=.06*Math.sin(u*Math.PI)
    else if(kind==='shoes')moving.rotation.z=.1*Math.sin(t*6)
    if(kind==='deskTap')moving.position.y=.028*Math.max(0,Math.sin(t*9))
    if(kind==='lock'&&action==='pull')second.position.x=.018*Math.sin(t*6)
  }}
}
