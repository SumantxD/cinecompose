import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { SCENE_MODELS } from '../assets/manifest'
import { group,box,oval,rod,ring,card,batch,finish,ink,brass,wood,oak,paper } from './modelling'

export type Room = 'class'|'ward'|'gate'|'court'|'lab'|'flood'|'desk'|'home'|'bus'|'office'|'yard'|'hall'|'gym'|'coach'
let pack:Promise<T.Group>|undefined
export function furniture(){
  if(!pack){
    const loader=new T.TextureLoader()
    pack=Promise.all([new GLTFLoader().loadAsync(SCENE_MODELS.roll_call_furniture.file),
      loader.loadAsync('/textures/old_wood_floor/color.webp'),loader.loadAsync('/textures/damaged_plaster/normal.webp')])
      .then(([asset,timber,plaster])=>{
        timber.colorSpace=T.SRGBColorSpace;timber.anisotropy=4
        for(const c of [wood,oak]){const m=finish(c);m.map=timber;m.color.set('#debf98');m.needsUpdate=true}
        for(const c of ['#647e84','#d3b18a','#c9c4a9']){const m=finish(c);m.normalMap=plaster;m.normalScale.setScalar(.29);m.needsUpdate=true}
        return asset.scene
      })
  }
  return pack
}
const signs:Record<Room,string>={class:'VIII  /  B',ward:'CHILDREN’S WARD',gate:'FRONT GATE',court:'GAMES COURT',lab:'LANGUAGE LAB',flood:'FLOOD LEVEL   •   1986',desk:'SCHOOL BINDERY',home:'DAS  /  17',bus:'SCHOOL  SPECIAL',office:'SCHOOL OFFICE',yard:'SCHOOL YARD',hall:'SCHOOL OFFICE',gym:'SPORTS ROOM',coach:'FRONT EXIT'}
export function roomSet(room:Room,assets:T.Group){
  const g=group();g.name=room
  const carbon=['court','lab','flood','desk','office'].includes(room)
  const outside=['gate','bus','yard'].includes(room)
  const metalColor='#8c9b9d'
  const wall=carbon?'#647e84':room==='home'?'#d3b18a':'#c9c4a9'
  const dado=carbon?'#2b4957':room==='home'?'#9f6b51':room==='ward'?'#97b4a5':'#668a78'
  function model(name:string,x:number,y:number,z:number,w:number,angle=0){
    const src=assets.getObjectByName(name);if(!src)throw Error('Missing furniture: '+name)
    const obj=src.clone();obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.setScalar(w);g.add(obj)
  }
  function window(x:number,y:number,z:number,w:number,h:number){
    box(g,x,y,z,w+.14,h+.16,.10,wood);box(g,x,y,z+.056,w,h,.03,carbon?'#a2c3c5':'#eadbb1')
    for(let k=0;k<6;k++)box(g,x-w*.5+w*k/5,y,z+.085,.026,h,.035,'#475953')
    for(const dy of [-.35,.22])box(g,x,y+h*dy,z+.09,w,.033,.04,'#596256')
    box(g,x,y-h*.5,z+.11,w+.28,.10,.28,oak)
  }
  function door(x:number,z:number){
    box(g,x,1.16,z,1.19,2.32,.14,wood);box(g,x,1.17,z+.085,1.02,2.2,.05,carbon?'#324b57':'#577966')
    for(const y of [.61,1.43])box(g,x,y,z+.127,.77,.59,.025,carbon?'#3d5663':'#6a907a')
    oval(g,x+.37,1.01,z+.18,.043,.045,.035,brass);card(g,x,1.85,z+.134,.77,.16,'label',[signs[room]])
  }
  box(g,0,-.12,-.7,16,.22,16,carbon?'#445863':outside?'#b49c7a':'#a49271')
  for(let i=-6;i<=6;i++){box(g,i,.001,-.6,.012,.008,14,carbon?'#394d56':'#82785f');box(g,0,.001,i,14,.008,.012,carbon?'#394d56':'#82785f')}
  box(g,0,2.0,-3.6,15,4,.18,wall);box(g,0,.66,-3.48,15,1.32,.12,dado)
  box(g,0,1.31,-3.40,15,.05,.07,'#dbceab');box(g,0,.11,-3.39,15,.18,.11,'#4a534a')
  if(!outside){
    for(const s of [-1,1]){box(g,s*4.65,2,-.2,.16,4,7,wall);box(g,s*4.54,.66,-.2,.06,1.32,7,dado)}
    window(-3.08,2.19,-3.44,1.7,1.32);window(3.15,2.19,-3.44,1.8,1.32)
    for(const x of [-2,2]){box(g,x,3.56,-2,1.33,.085,.16,'#acae99');box(g,x,3.50,-2,1.23,.05,.12,'#fff0bc')}
  }
  if(room==='class'||room==='lab'){
    const board=room==='class'
    box(g,0,2.12,-3.36,3.7,1.39,.12,wood)
    card(g,0,2.12,-3.284,3.57,1.27,'board',board?['Monday','Welcome back, team','Cricket practice  /  4 pm']:['Listening practice','6A    Partner test','TALK   /   PLAY'],'#314e47','#ede3bf')
    for(const z of [-2.46,-1.17])for(const x of [-2.66,-1.45,1.49,2.72]){
      model('desk',x,0,z,1.02);model('chairDesk',x,0,z-.42,.48)
      if(board)model('books',x+.21,.55,z,.27);else model('computerScreen',x,.56,z,.39)
    }
    for(const [x,title] of [[-2.48,'HOUSE DUTY'],[2.4,'TERM DATES']] as const){
      box(g,x,1.77,-3.37,.57,.74,.06,wood)
      card(g,x,1.78,-3.334,.51,.65,'rule',[title,'MON    WED    FRI','VIII A      VIII B'])
    }
    model('bookcaseOpen',-3.8,0,-2.76,1.0);model('pottedPlant',3.72,0,-2.57,.68)
    if(!board)for(const x of [-1.97,1.99]){box(g,x,2.77,-3.19,.36,.51,.2,ink);oval(g,x,2.76,-3.06,.125,.13,.021,'#768480')}
  }else if(room==='hall'){
    for(const side of [-1,1])for(const z of [-3,-1.5,0,1.5]){
      box(g,side*1.65,1.17,z,.09,2.34,.88,wood)
      box(g,side*1.59,1.15,z,.06,2.19,.74,'#536e6e')
      oval(g,side*1.52,1.01,z+.22,.036,.04,.04,brass)
    }
    door(0,-3.31);card(g,0,2.6,-3.31,1.47,.24,'label',['SCHOOL OFFICE'])
  }else if(room==='gym'){
    for(const x of [-2.5,-2.1,-1.7]){const bat=box(g,x,.48,-2.1,.12,.67,.05,oak);bat.rotation.z=-.20;rod(g,[x+.06,.78,-2.1],[x+.12,1.12,-2.1],.03,wood)}
    model('bench',1.72,0,-2.1,1.45);door(.1,-3.3)
    for(let j=0;j<5;j++)oval(g,-2.7+j*.25,.16,-1.8,.13,.13,.13,'#b0af73')
    card(g,-1.52,2.07,-3.35,1.68,.34,'label',['CRICKET  /  EQUIPMENT'])
  }else if(room==='coach'){
    for(const side of [-1,1]){
      box(g,side*1.37,.49,-.5,.08,.98,6.3,'#486773')
      for(let j=0;j<5;j++){
        const z=-3+j*1.0
        box(g,side*1.37,1.56,z,.065,.90,.043,metalColor)
        box(g,side*.88,.48,z,.56,.14,.50,'#486c72');box(g,side*.88,.76,z-.25,.56,.64,.095,'#375b68')
        box(g,side*.88,.22,z,.07,.46,.08,metalColor)
        rod(g,[side*1.17,.86,z-.22],[side*1.17,1.13,z-.22],.018,brass)
      }
      box(g,side*1.37,1.99,-.49,.08,.1,6.3,metalColor)
    }
    box(g,0,2.25,-.5,2.82,.11,6.3,'#9b9a85')
    for(const x of [-.46,.46])box(g,x,1.09,-3.32,.055,2.18,.05,brass)
    for(let i=0;i<3;i++)box(g,0,.035+i*.07,-3.05+i*.19,.89,.07,.18,'#a79b6c')
    card(g,0,1.92,-3.27,.71,.18,'label',['FRONT EXIT'])
  }else if(room==='ward'){
    model('bedSingle',-.84,0,-1.17,1.3);model('bedSingle',1.78,0,-2.17,1.24);model('lampRoundTable',-1.21,.72,-2.05,.26)
    for(const x of [-1.22,1.48]){rod(g,[x,0,-2],[x,2.18,-2],.018,'#aabbad',.55);box(g,x+.1,1.86,-2,.15,.24,.056,'#c7dfcd')}
    card(g,0,2.30,-3.36,1.7,.35,'label',['DISTRICT HOSPITAL'])
  }else if(outside){
    const bus=room==='bus'
    for(const x of [-3.6,2.9]){box(g,x,1.54,-2.48,.62,3.08,.6,'#b08a69');box(g,x,3.1,-2.48,.79,.14,.8,paper)}
    for(let j=0;j<14;j++)box(g,-3.3+j*.38,1.16,-2.43,.04,2.27,.04,ink)
    box(g,-.8,.63,-2.43,5.12,.046,.07,ink);box(g,-.8,1.75,-2.43,5.12,.051,.07,ink)
    card(g,-.47,2.86,-2.42,3.7,.47,'label',[room==='yard'?'SCHOOL YARD':'DISTRICT MUNICIPAL SCHOOL'],'#365c52','#e9deb9')
    model('bench',-2.45,0,-.64,1.7);model('pottedPlant',2.47,0,-1.26,.72)
    if(bus){
      const b=group(g,.73,0,-1.45)
      box(b,0,1.05,0,4.3,1.54,1.35,'#476e83');box(b,0,1.83,0,4.28,.15,1.36,'#e2ce9e')
      for(let j=0;j<6;j++)box(b,-1.72+j*.65,1.45,.688,.53,.51,.026,'#9ebbb9')
      box(b,0,.98,.69,4.23,.054,.015,'#e0c88e')
      for(const x of [-1.44,1.42]){oval(b,x,.41,.64,.34,.34,.1,'#303438');oval(b,x,.41,.75,.15,.15,.023,'#adb5aa')}
      card(b,0,.73,.696,1.82,.24,'label',['SCHOOL  SPECIAL'],'#496c7d','#f7d594')
    }
  }else if(room==='court'){
    card(g,0,2.26,-3.37,2.2,.63,'label',['GAMES COURT'],'#304c56','#e3dec9')
    for(const x of [-2.75,2.75])rod(g,[x,0,-1.06],[x,2,-1.06],.034,'#6d6551')
    for(let j=0;j<37;j++)box(g,-2.73+j*.151,1.5,-1.06,.012,.84,.012,'#c4c1a2')
    for(let j=0;j<8;j++)box(g,0,1.08+j*.12,-1.06,5.5,.012,.012,'#c4c1a2')
    box(g,0,1.95,-1.06,5.5,.047,.024,'#e9ddba')
    for(const x of [-2.7,2.7])box(g,x,.008,.2,.045,.01,6,'#eee1be')
    box(g,0,.009,1.22,5.46,.01,.04,'#eee1be')
  }else if(room==='home'){
    model('kitchenFridge',-2.6,0,-2.87,.86);model('kitchenSink',.25,0,-2.84,1.44)
    model('kitchenStove',1.47,0,-2.73,.87);model('kitchenCabinetUpper',.2,1.72,-3.08,1.5)
    model('pottedPlant',2.68,0,-1.83,.58);model('books',-2.57,1.66,-2.72,.31)
    box(g,0,.014,-.16,2.8,.025,1.47,'#9a6049')
    for(let i=0;i<14;i++)box(g,-1.31+i*.20,.031,-.16,.027,.005,1.43,'#d1af82')
  }else{
    for(const x of [-2.67,2.54]){model('bookcaseClosedDoors',x,0,-2.58,1.53)
      for(let j=0;j<5;j++)box(g,x-.50+j*.22,1.93,-2.55,.16,.32,.29,j%2?'#847b59':'#6f5951')}
    door(.26,-3.33)
    if(room==='flood'){
      box(g,0,.13,0,10,.25,9,'#497378',.49)
      for(let i=0;i<11;i++){const r=ring(g,Math.sin(i*3.81)*3,.263,Math.cos(i*2.83)*2,.13+.018*i,.009,'#90ae9f');r.rotation.x=Math.PI/2}
      card(g,0,1.62,-3.12,1.58,.22,'label',['FLOOD LEVEL • 1986'])
    }
  }
  batch(g);return g
}
