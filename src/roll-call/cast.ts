import * as T from 'three'
import { group,box,oval,drum,ring,card,ink,brass,batch } from './modelling'

export type Role='vihaan'|'kabir'|'gateBoy'|'prefect'|'dad'|'mum'|'patient'|'pupil'|'teacher'
export const places:Record<Role,[number,number,number]>={
  vihaan:[-.48,0,.02],kabir:[.48,0,-.08],gateBoy:[.03,0,-.88],prefect:[.08,0,-1.32],
  dad:[-.63,0,-.7],mum:[.65,0,-.75],patient:[-.12,0,.03],pupil:[.62,0,.02],teacher:[-.2,0,-1.1],
}
export function castMember(role:Role){
  const root=group();root.name=role
  const blue=role==='prefect', adult=['dad','mum','teacher'].includes(role), sick=role==='patient'
  const skin=blue?'#2c5672':role==='dad'?'#ad7858':role==='mum'?'#be896e':'#d9ae86'
  const shirt=blue?'#345678':role==='mum'?'#9f4f43':role==='teacher'?'#93833f':role==='dad'?'#c4a26c':sick?'#a7cbc2':role==='pupil'?'#bd7757':'#e7e1c9'
  const kabir=role==='kabir'||sick
  const pants=blue?'#193e5a':adult?'#51453c':'#304650'
  const body=group(root,0,.78),head=group(body,0,.55),eyes=group(head)
  oval(body,0,.2,0,.217,.31,.142,shirt)
  for(const s of [-1,1]){
    const collar=box(body,s*.058,.411,.108,.103,.09,.018,sick?'#bfdad3':'#f1e7d0');collar.rotation.z=s*.49
  }
  box(body,0,.23,.142,.035,.24,.013,adult?'#a38358':kabir?'#975b3b':'#314751').rotation.z=.018
  if(!adult&&!sick&&!blue)for(let i=0;i<3;i++)box(body,0,.17+i*.048,.152,.034,.008,.004,brass).rotation.z=-.33
  if(role==='mum'||role==='teacher'){
    const shawl=box(body,-.018,.20,.136,.134,.45,.024,role==='mum'?'#c07854':'#ba9869');shawl.rotation.z=-.56
    oval(body,0,-.12,0,.19,.37,.148,shirt)
    oval(head,0,.164,.151,.011,.012,.007,role==='mum'?'#91452d':'#713d29')
  }
  box(body,.112,.235,.128,.08,.083,.012,shirt);box(body,.112,.253,.137,.076,.009,.007,brass)
  oval(body,0,-.105,0,.174,.13,.135,pants)
  drum(body,0,.448,0,.078,.106,skin)
  oval(head,0,.084,.003,.177,.207,.158,skin)
  oval(head,0,.244,-.026,.18,.097,.161,blue?'#173247':'#302824')
  for(let k=0;k<6;k++){
    const x=(k-2.5)*.047;const tuft=oval(head,x,.230+x*.19,.087,.064,.041,.062,blue?'#1b3e54':'#362b25')
    tuft.rotation.z=.46-k*.027
  }
  if(kabir){
    const curl=oval(head,-.06,.276,.079,.107,.053,.054,'#372920');curl.rotation.z=.57
  }else if(!adult&&!blue){const part=oval(head,.054,.274,.082,.102,.027,.044,'#534036');part.rotation.z=.20}
  if(blue)card(body,0,.25,.177,.073,.031,'label',['DUTY'],'#2e4b60','#e4dab8')
  if(role==='mum'||role==='teacher')oval(head,.025,.16,-.165,.095,.1,.083,'#302824')
  for(const s of [-1,1]){
    oval(head,s*.172,.083,.002,.032,.05,.032,skin)
    oval(eyes,s*.071,.115,.145,.036,.033,.016,blue?'#c2eced':'#fff4d9')
    oval(eyes,s*.068,.115,.162,.015,.021,.008,blue?'#244258':'#292b2a')
    oval(eyes,s*.068-.005,.123,.169,.005,.005,.003,'#fff9e6')
    const brow=oval(head,s*.074,.161,.142,.043,.007,.008,blue?ink:'#46342b');brow.rotation.z=s*.10
    if(blue)oval(head,s*.071,.116,.161,.041,.006,.009,'#132c36')
    if(role==='dad'){ring(head,s*.072,.116,.166,.047,.006,'#3d3a31');box(head,0,.12,.165,.06,.009,.008,ink)}
  }
  oval(head,0,.073,.158,.023,.031,.025,skin)
  const lips=group(head,0,.005,.149);oval(lips,0,0,0,.042,.009,.009,blue?'#102d40':'#784637')
  if(role==='kabir'||sick)box(head,-.012,.010,.159,.016,.012,.003,'#fff2d6')
  if(role==='dad')oval(head,0,.032,.157,.055,.013,.013,'#43372d')
  if(role==='pupil')for(const s of [-1,1]){
    oval(head,s*.16,.06,-.04,.06,.095,.058,'#382921')
    oval(head,s*.18,-.035,-.04,.048,.078,.046,'#392820')
    oval(head,s*.18,-.09,-.04,.043,.016,.044,'#c38362')
  }
  const arms=[-1,1].map(s=>{
    const shoulder=group(body,s*.196,.355),elbow=group(shoulder,0,-.20)
    oval(shoulder,0,-.084,0,.075,.138,.084,shirt);drum(shoulder,0,-.169,0,.067,.031,sick?shirt:'#d4cbb3')
    oval(elbow,0,-.075,0,.046,.124,.051,skin);oval(elbow,0,-.195,.001,.05,.062,.035,skin)
    for(let i=0;i<3;i++)oval(elbow,(i-1)*.02,-.231,.008,.012,.031,.017,skin)
    return {shoulder,elbow}
  })
  const legs=[-1,1].map(s=>{
    const hip=group(root,s*.099,.68),knee=group(hip,0,-.29)
    oval(hip,0,-.132,0,.092,.204,.089,pants);oval(knee,0,-.13,0,.07,.187,.071,pants)
    drum(knee,0,-.26,0,.061,.09,'#d4d0ba');oval(knee,0,-.30,.041,.083,.061,.14,'#302e2e')
    if(kabir&&s===1)drum(knee,0,-.244,0,.067,.103,'#e8dcbb')
    return {hip,knee}
  })
  const sash=group(body,.012,.18,.135);sash.rotation.z=-.58;box(sash,0,0,0,.092,.58,.018,'#255476');box(sash,0,.035,.014,.08,.035,.012,brass)
  // Bake rigid details per joint, leaving pivot children attached for FK.
  function bakePivot(node:T.Object3D){for(const child of [...node.children])if(child instanceof T.Group)bakePivot(child)
    const rigid=node.children.filter(c=>c instanceof T.Mesh);if(rigid.length){const shell=group();for(const c of rigid)shell.add(c);batch(shell);node.add(shell)}}
  bakePivot(root)
  const seed=Object.keys(places).indexOf(role)*.71
  return {root,pose(action:string,t:number,u:number,selected:boolean,wear=false){
    root.visible=true
    const [x,y,z]=places[role];root.position.set(x,y-.025,z);root.scale.setScalar(adult?1.13:role==='pupil'?.78:1)
    root.rotation.set(0,role==='kabir'?-.31:role==='vihaan'?.3:role==='dad'?.33:-.12,0)
    const a=selected?action:'watch',wave=Math.sin(t*3.5+seed),breath=Math.sin(t*1.65+seed)
    const crouch=a==='kneel'||a==='sit'||a==='tie',walk=a==='walk'||a==='approach'||a==='run',reach=['reach','grab','write','tap','pull','lift','tick','ring','sign','hug','offer'].includes(a)
    root.position.y+=crouch?-.33:walk?Math.abs(wave)*.026:0
    if(walk)root.position.z+=(u-.5)*(a==='run'?1.12:.56)
    if(a==='listen')head.rotation.z=.15
    if(a==='fall'){root.rotation.z=-Math.min(1.25,u*1.7);root.position.y-=u*.15}
    if(a==='vanish'){root.scale.x*=Math.max(.008,1-u);root.scale.z*=Math.max(.01,1-u*.99);root.position.y-=u*.34}
    if(a==='recoil')root.position.z-=.28*u
    body.rotation.set(crouch?.19:reach?.09:0,Math.sin(t*.55+seed)*.055,0)
    head.rotation.set((reach?.22:0)+breath*.022,Math.sin(t*.66+seed)*.14,-.035+breath*.018)
    lips.scale.y=a==='recoil'||a==='fall'?2.1:a==='offer'||a==='smile'?1.37+.26*Math.sin(t*5):1
    lips.scale.x=a==='recoil'?.66:a==='smile'?1.18:1
    if(a==='snap')head.rotation.y=-.74+1.25*Math.min(1,u*6)
    if(a==='eavesdrop')head.rotation.z=-.24
    if(a==='read')head.rotation.x=.31+.04*Math.sin(t*.9)
    if(a==='recoil')head.rotation.z=-.10*u
    eyes.visible=!blue
    eyes.scale.y=(t+seed)%3.9<.13?.15:1
    sash.visible=blue||wear
    arms.forEach(({shoulder,elbow},i)=>{
      const s=i?1:-1,active=i===1||a==='pull'||a==='hug'
      shoulder.rotation.set(walk?s*wave*.40:reach&&active?-.86-.27*Math.sin(u*Math.PI):-.09+breath*.04,0,s*(a==='raise'&&active?2.75:reach?.23:.1))
      elbow.rotation.set(reach&&active?-.72+((a==='write'||a==='tap')?.22*Math.sin(t*8):0):a==='raise'&&active?-.37:-.19,0,0)
    })
    if(a==='shush'){
      arms[1].shoulder.rotation.set(-.62,-.29,.28)
      arms[1].elbow.rotation.set(-2.04,.18,.26)
    }
    legs.forEach(({hip,knee},i)=>{hip.rotation.x=crouch?-1.35:walk?wave*(i?1:-1)*.49:0;knee.rotation.x=crouch?1.52:walk?Math.max(0,wave*(i?-1:1))*.52:0})
  }}
}
