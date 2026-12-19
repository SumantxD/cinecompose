import * as T from 'three'
import { group,box,oval,drum,rod,ring,card,ink,brass,wood,paper,oak,batch } from './modelling'

export function objectModel(kind:string, lines:string[], action:string){
  const root=group();root.name=kind
  const moving=group(root), second=group(root), fixed=group(root)
  const blue='#34546e',steel='#b6bcb0',red='#a6553f'
  const pen=(p:T.Group,x:number,y:number,z:number)=>{
    const body=group(p,x,y,z);body.rotation.z=-.52;drum(body,0,.18,0,.018,.32,ink);drum(body,0,.34,0,.021,.047,brass)
    const nib=oval(body,0,.011,0,.014,.036,.014,brass);nib.rotation.z=.03;return body
  }
  const sheet=(p:T.Group,kind:'rule'|'register'|'map'|'portrait'|'ticket',words:string[],w=.69,h=.48)=>{
    box(p,0,h/2,0,w,h,.022,paper);card(p,0,h/2,.013,w*.98,h*.98,kind,words);p.rotation.x=-.26
  }
  const reel=(p:T.Group,x:number,y:number,z:number,r:number)=>{
    const rotor=group(p,x,y,z);oval(rotor,0,0,0,r,r,.026,ink)
    ring(rotor,0,0,.027,r*.89,.013,steel)
    for(let i=0;i<5;i++){const a=i*Math.PI*.4;oval(rotor,Math.cos(a)*r*.55,Math.sin(a)*r*.55,.03,r*.233,r*.233,.005,'#9ba796')}
    oval(rotor,0,0,.036,.021,.021,.012,brass);return rotor
  }
  const spoon=(p:T.Group,x:number,z:number)=>{
    rod(p,[x,.06,z-.12],[x,.064,z+.13],.014,steel,.68);oval(p,x,.06,z+.17,.048,.015,.079,steel,.68)
  }
  const vessel=(p:T.Group)=>{
    drum(p,0,.095,0,.175,.16,steel,.45);drum(p,0,.181,0,.18,.02,'#dee0cb',.53)
    for(let i=0;i<8;i++)oval(p,Math.cos(i)*.077,.183,Math.sin(i*1.4)*.063,.044,.031,.049,i%2?'#826437':'#927049')
    ring(p,0,.176,0,.176,.009,brass).rotation.x=Math.PI/2
  }
  const rope=(p:T.Group,x:number)=>{
    for(let i=0;i<30;i++){const k=i*.23;rod(p,[x+Math.cos(k)*.022,i*.023,Math.sin(k)*.023],[x+Math.cos(k+.23)*.022,(i+1)*.023,Math.sin(k+.23)*.023],.018,'#526a79')}
  }
  const meshNet=(p:T.Group)=>{
    for(let i=0;i<9;i++)rod(p,[-.32+i*.08,.045,0],[-.32+i*.08,.52,0],.005,'#ccba8b')
    for(let i=0;i<7;i++)rod(p,[-.34,.045+i*.08,0],[.34,.045+i*.08,0],.005,'#ccba8b')
    rod(p,[-.37,.54,0],[.37,.54,0],.016,'#f4e6c8')
  }
  if(kind==='wet-test'){
    sheet(fixed,'rule',['VIHAAN     •     TODAY','KABIR       •     AUGUST'])
    rod(fixed,[-.22,.155,.018],[-.193,.119,.018],.009,blue)
    rod(fixed,[-.193,.119,.018],[-.16,.165,.018],.009,blue)
    // Keep the hand in the insert as the thumb lifts ink from the page.
    const skin='#d9ae86'
    rod(moving,[.11,-.14,.035],[.32,-.24,.09],.064,skin)
    rod(moving,[.27,-.22,.08],[.42,-.30,.12],.079,'#e7e1c9')
    oval(moving,.11,-.105,.025,.086,.094,.045,skin).rotation.z=-.60
    for(let i=0;i<3;i++){
      oval(moving,.082+i*.034,-.055-i*.016,.048,.025,.050,.031,skin).rotation.z=-.6
    }
    rod(moving,[.068,-.083,.015],[.012,-.012,0],.036,skin)
    oval(moving,0,0,0,.045,.055,.035,skin)
    oval(moving,-.002,.019,.029,.022,.022,.008,'#e7bfa0')
    rod(second,[-.019,.012,0],[0,-.014,0],.006,blue)
    rod(second,[0,-.014,0],[.028,.017,0],.006,blue)
  }else if(kind==='visit-choice'){
    const pass=group(fixed,-.205,.024,0),page=group(fixed,.195,.03,.01)
    sheet(pass,'ticket',['HOME VISIT','Back by 3:30'],.34,.28)
    sheet(page,'rule',['VIHAAN','Lift while wet'],.37,.36)
    for(const x of [.081,.26])ring(fixed,x,.064,.13,.039,.007,brass)
  }else if(kind==='gate-choice'){
    const pass=group(fixed,-.19,.035,0)
    sheet(pass,'ticket',['GATE PASS','One boy goes home'],.43,.34)
    for(let i=0;i<22;i++){
      const x=.05+i*.013
      rod(fixed,[x,.024,.13+.08*Math.sin(i*.35)],[x+.013,.024,.13+.08*Math.sin((i+1)*.35)],.012,paper)
    }
    card(fixed,.18,.09,.04,.24,.07,'label',['UNDER SCHOOL'])
  }else if(['photos','rings','book','ink','pen','press','file'].includes(kind)){
    box(fixed,0,.028,-.018,.80,.056,.58,'#31544a');box(fixed,0,.066,-.012,.77,.028,.55,'#d6c39c')
    const leaf=group(moving,0,.103,.145)
    sheet(leaf,kind==='photos'||kind==='rings'?'register':'rule',lines.length?lines:['VIHAAN DAS','Witness copy  •  8B','Closing roll   15:30'],.73,.44);leaf.rotation.x=-.78
    for(const x of [-.20,.18])ring(fixed,x,.14,.196,.063,.009,brass)
    pen(second,.31,.105,.16)
    if(kind==='press'){for(const x of [-.42,.42])box(fixed,x,.30,-.16,.065,.50,.12,ink)
      rod(fixed,[-.45,.48,-.16],[.45,.48,-.16],.083,blue);rod(second,[.36,.1,0],[.42,.45,.13],.018,brass);oval(second,.42,.46,.13,.043,.04,.043,red)}
  }else if(['pass','ticket','rule','drawing','map','plate','bib','photo'].includes(kind)){
    if(kind==='plate')box(moving,0,.25,-.022,.68,.51,.045,'#83928e',.60)
    sheet(moving,kind==='map'||kind==='drawing'||kind==='plate'?'map':kind==='photo'?'portrait':kind==='ticket'?'ticket':'rule',lines)
    if(kind==='pass'||kind==='ticket'){oval(fixed,.24,.27,.044,.026,.026,.005,ink)}
  }else if(kind==='phone'){
    box(moving,0,.28,0,.32,.56,.04,ink);card(moving,0,.285,.022,.29,.486,'phone',lines)
    box(moving,0,.55,.022,.081,.008,.007,'#53646a')
    oval(fixed,-.183,.17,.02,.053,.11,.05,'#c59978');for(let i=0;i<3;i++)oval(fixed,.154,.16+i*.055,.015,.045,.023,.048,'#d9ad89')
  }else if(kind==='badge'){
    const med=group(moving,0,.22,0);med.rotation.z=.17
    for(const side of [-1,1]){
      const half=group(med,side*.023,0,0);const face=new T.Shape();face.moveTo(0,-.17);face.lineTo(side*.125,-.056);face.lineTo(side*.137,.125);face.lineTo(0,.17);face.closePath()
      const geo=new T.ExtrudeGeometry(face,{depth:.015,bevelEnabled:false})
      const piece=new T.Mesh(geo,new T.MeshStandardMaterial({color:brass,metalness:.42,roughness:.39}));piece.userData.batched=true;half.add(piece)
      rod(half,[side*.01,.12,.021],[side*.10,.09,.021],.006,'#e5cf8f')
    }card(med,0,.025,.022,.18,.045,'label',['VIII  B'],'#9d864f',ink)
  }else if(kind==='shoe'||kind==='lace'){
    for(const side of [-1,1]){oval(fixed,side*.114,.05,0,.091,.052,.16,'#383635');oval(fixed,side*.114,.094,-.037,.071,.054,.10,'#373838')
      for(let i=0;i<3;i++)box(fixed,side*.114,.132,-.006+i*.03,.072,.008,.008,'#ccbea6')}
    for(let i=0;i<19;i++)rod(moving,[-.28+i*.027,.018,.18+Math.sin(i*.64)*.055],[-.28+(i+1)*.027,.018,.18+Math.sin((i+1)*.64)*.055],.008,paper)
  }else if(kind==='net'||kind==='rope'){meshNet(fixed);rope(moving,.32)
  }else if(kind==='deck'||kind==='reel'||kind==='tray'){
    if(kind==='deck'){box(fixed,0,.20,-.015,.75,.40,.12,'#667a78')
      reel(moving,-.172,.249,.058,.117);reel(second,.167,.249,.058,.117)
      for(const [x,c,l] of [[-.165,'#8b553e','TALK'],[.165,'#3c665b','PLAY']] as const){box(fixed,x,.065,.095,.25,.08,.035,c);card(fixed,x,.064,.115,.23,.052,'label',[l],c,'#fff0d0')}
    }else if(kind==='reel'){reel(moving,0,.215,0,.215);card(fixed,0,.035,.046,.28,.047,'label',['6A   •   ROLL TEST'])}
    else {box(moving,0,.06,0,.71,.04,.46,steel,.4);for(const x of [-.347,.347])box(moving,x,.087,0,.014,.05,.46,steel)
      reel(moving,-.18,.201,0,.13);const pl=group(moving,.17,.079,.044);sheet(pl,'map',['1986'],.25,.221)}
  }else if(kind==='mic'||kind==='headphones'){
    if(kind==='mic'){drum(fixed,0,.022,0,.14,.044,ink);rod(fixed,[0,.032,0],[.07,.36,0],.014,steel);oval(moving,.078,.39,.01,.057,.09,.055,ink)
      for(let i=0;i<6;i++)ring(moving,.078,.345+i*.013,.01,.051,.0028,'#87938c').rotation.x=Math.PI/2}
    else{ring(fixed,0,.22,0,.19,.022,ink);for(const s of [-1,1])oval(fixed,s*.156,.131,.018,.057,.079,.056,'#374349')}
  }else if(kind==='tiffin'||kind==='spoons'||kind==='plant'){
    if(kind==='plant'){
      drum(fixed,0,.11,0,.126,.205,'#bf8559');drum(fixed,0,.216,0,.131,.026,'#6b5239')
      rod(moving,[0,.222,0],[.018,.399,0],.007,'#557a44')
      oval(moving,-.026,.337,0,.065,.017,.031,'#688a45').rotation.z=-.45
      oval(moving,.064,.373,0,.072,.02,.034,'#86a34d').rotation.z=.50
    }else{vessel(fixed);spoon(moving,-.245,.015);spoon(second,.245,.015)}
  }else if(kind==='bell'){
    const bell=group(moving,0,.26,0);rod(fixed,[-.16,.55,0],[.16,.55,0],.023,wood);rod(fixed,[0,.55,0],[0,.37,0],.013,brass)
    const geo=new T.LatheGeometry([[.028,.12],[.076,.092],[.095,.026],[.115,-.08],[.145,-.10],[.148,-.117],[.12,-.119],[.054,.05]].map(([x,y])=>new T.Vector2(x,y)),32)
    const shell=new T.Mesh(geo,new T.MeshStandardMaterial({color:brass,side:T.DoubleSide,metalness:.6,roughness:.32}));bell.add(shell);oval(bell,0,-.117,0,.037,.045,.037,ink)
    card(fixed,0,.055,.04,.59,.09,'label',[lines[0]||'CLOSING  ROLL'])
  }else if(kind==='sash'){
    const s=group(moving);s.rotation.z=-.3;box(s,0,.25,0,.19,.57,.026,blue)
    for(const x of [-.08,.08])box(s,x,.25,.014,.009,.56,.006,brass)
    card(s,0,.31,.018,.16,.042,'label',['PREFECT'],blue,paper)
    card(fixed,0,.072,.047,.62,.09,'label',lines.length?lines:['DUTY ENDS AT CLOSE'])
  }else if(kind==='watch'||kind==='clock'){
    if(kind==='watch')box(fixed,0,.22,0,.145,.48,.045,'#80573e')
    const r=kind==='watch'?.124:.223;oval(fixed,0,.25,.026,r*1.05,r*1.05,.036,brass,.5)
    card(fixed,0,.25,.064,r*1.52,r*1.52,'clock',[lines[0]||'03:29'],'#e3d4b4')
    if(kind==='watch')card(moving,0,.061,.037,.27,.048,'label',['17  STATION ROAD'],oak,ink)
  }else if(kind==='ball'){
    oval(moving,0,.14,0,.133,.133,.133,'#b6ac5d');ring(moving,0,.14,.001,.133,.005,'#e3d7a0').rotation.y=.7
  }else if(kind==='dots'){sheet(moving,'rule',['MEAL SLIP','WARD 04'],.57,.38)
    for(let x=0;x<5;x++)for(let y=0;y<3;y++)oval(fixed,-.18+x*.081,.063+y*.045,.072,.008,.007,.006,ink)
    pen(second,.18,.05,.089)
  }else if(kind==='hatch'){
    box(fixed,0,.03,0,.73,.06,.43,wood);box(moving,0,.21,-.10,.71,.40,.04,oak);card(moving,0,.24,-.073,.46,.08,'label',lines.length?lines:['VISITOR  HATCH'])
    ring(moving,0,.11,-.059,.035,.007,brass)
  }
  batch(fixed);batch(moving);batch(second)
  return {root,animate(t:number,u:number){
    moving.rotation.set(0,0,0);moving.position.set(0,0,0);second.rotation.set(0,0,0)
    if(kind==='reel'||kind==='deck'){const spin=(obj:T.Group,x:number,y:number)=>{obj.rotation.z=-t*1.7;obj.position.set(x-(x*Math.cos(obj.rotation.z)-y*Math.sin(obj.rotation.z)),y-(x*Math.sin(obj.rotation.z)+y*Math.cos(obj.rotation.z)),0)}
      if(kind==='deck'){spin(moving,-.172,.249);spin(second,.167,.249)}else spin(moving,0,.215)
    }else if(kind==='wet-test'){
      const rub=Math.min(u/.4,1),lift=Math.max(0,(u-.4)/.6)
      moving.position.set(-.33+.14*rub+.36*lift,.143+.15*lift,.026+.14*lift)
      second.visible=u>.4
      second.position.copy(moving.position);second.position.z+=.034
    }else if(kind==='bell')moving.rotation.z=.18*Math.sin(t*5)
    else if(kind==='hatch')moving.rotation.x=-.78*u
    else if(kind==='net'||kind==='rope')moving.position.y=-.25+.25*Math.sin(u*Math.PI)
    else if(kind==='ball'){moving.position.y=Math.abs(Math.sin(t*2))*.23;moving.rotation.y=t}
    else if(kind==='tray'){moving.rotation.z=.1*Math.sin(t);moving.position.y=.022*Math.cos(t*1.4)}
    else if(kind==='badge')moving.rotation.y=.48*Math.sin(t*.7)
    else if(kind==='phone')moving.rotation.z=.028*Math.sin(t*2)
    else if(kind==='lace')moving.position.x=u*.12
    else if(kind==='press'){second.rotation.x=action==='close'?-u*.95:-.08;moving.position.y=-.045*u}
    else if(kind==='rings'&&action==='lift'){moving.position.y=.19*u;moving.rotation.z=.14*u}
    else if(kind==='pen'||kind==='photos'||kind==='ink')second.rotation.z=.12*Math.sin(t*4)
  }}
}
