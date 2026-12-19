import * as T from 'three'
import {castMember,type Role} from './cast'
import {roomSet,type Room} from './sets'
import {group,oval,releaseSet,box} from './modelling'
import {schoolProp,trolley} from './schoolProps'
import type {Blocking,RollCallTrack} from './types'

const positions:Partial<Record<Role,[number,number,number]>>={
  vihaan:[-.44,0,-.12],kabir:[.28,0,-.07],prefect:[.03,0,-.78],dad:[.66,0,-.78],pupil:[.66,0,-.12],
}
const exterior=new Set<Room>(['bus','yard','gate'])
export function makeStage(assets:T.Group){
  const root=group(),sets=new Map<Room,T.Group>(),objects=new Map<string,ReturnType<typeof schoolProp>>()
  const actors=(Object.entries(positions) as [Role,[number,number,number]][]).map(([role,place])=>{
    const actor=castMember(role);root.add(actor.root)
    return {role,place,actor,shadow:oval(root,0,.015,0,.22,.008,.13,'#373d3d')}
  })
  const {cart,wheels}=trolley(root)
  const pebble=oval(root,0,.055,0,.033,.021,.025,'#b98d59')
  const trim=box(root,0,.065,0,.24,.025,.045,'#8b9293')
  const sky=new T.HemisphereLight('#cfdeef','#535263',1.08);root.add(sky)
  const key=new T.DirectionalLight('#ffd19c',1.9);key.position.set(-3,5,3);root.add(key)
  const rim=new T.DirectionalLight('#94cdd9',1.45);rim.position.set(2.6,3.8,-3);root.add(rim)
  let last:Blocking|undefined,room:T.Group|undefined,prop:ReturnType<typeof schoolProp>|undefined
  return {root,update(track:RollCallTrack,index:number,t:number,fraction:number){
    const cut=track.cuts[index];if(!cut)return
    const range=cut.progress??[0,1],u=range[0]+fraction*(range[1]-range[0])
    if(cut!==last){
      if(room)room.visible=false
      room=sets.get(cut.room)
      if(!room){room=roomSet(cut.room,assets);sets.set(cut.room,room);root.add(room)}
      room.visible=true
      if(prop)prop.root.visible=false
      const id=[cut.prop,...cut.lettering].join('|')
      prop=objects.get(id)
      if(!prop){prop=schoolProp(cut.prop,cut.lettering);root.add(prop.root);objects.set(id,prop)}
      prop.root.visible=true
      const day=cut.room==='class',street=exterior.has(cut.room)
      key.intensity=day?2.0:street?1.15:1.4;key.color.set(day?'#ffe0b7':street?'#f2bd8b':'#d8d1b2')
      sky.intensity=day?1.65:street?.88:.98
      sky.color.set(day?'#f9e9c6':'#b5ccdf')
      if(track.reel===1&&cut.room==='court'){key.intensity=.64;sky.intensity=.66}
      if(track.reel===1&&cut.room==='hall'){key.color.set('#ffdc99');key.intensity=1.95}
      last=cut
    }
    const sitting=cut.people?.includes('kabir')&&track.reel>=5&&cut.room!=='class'&&cut.event!=='walking'&&cut.event!=='outside'
    cart.visible=cut.prop==='trolley'||cut.prop==='wheel'||Boolean(sitting&&(cut.room!=='gate'||cut.lens==='wide'))
    const cartZ=cut.action==='walk'?(u-.5)*.53:0
    cart.position.set(cut.prop==='wheel'?.22:.18,0,cartZ-.06)
    for(const w of wheels)w.rotation.x=t*(cut.action==='walk'?5:cut.prop==='wheel'?2:0)
    pebble.visible=track.reel===5&&cut.prop==='wheel';pebble.position.set(-.12+.15*u,.052,.22)
    trim.visible=cut.prop==='wheel'&&cut.room==='coach';trim.position.set(-.11,.078,cartZ+.21)
    prop?.update(cut.action,u,t)
    for(const {role,place,actor,shadow} of actors){
      const active=role===cut.role
      const visible=cut.people?.includes(role)??active
      actor.root.visible=Boolean(visible);shadow.visible=Boolean(visible)
      if(!visible)continue
      const pose=role==='kabir'&&sitting?'sit':active?cut.action:'watch'
      actor.pose(pose,t,u,true)
      const h=actor.root.position.y-place[1]
      actor.root.position.set(place[0],h,place[2]+(['run','walk','approach'].includes(pose)?(u-.5)*.61:0))
      if(role==='kabir'&&sitting)actor.root.position.set(.18,.04,cartZ-.09)
      if(role==='kabir'&&cut.event==='walking'){actor.root.position.x=-.10;actor.root.rotation.z=.14}
      if(role==='pupil'&&cut.room==='coach')actor.root.position.x=.55
      if(role==='prefect'){actor.root.rotation.y+=.44*Math.sin(u*Math.PI);actor.root.rotation.z=.09}
      if(role==='dad'&&cut.room==='gate')actor.root.rotation.y=-.36
      if(active&&cut.lens==='hand'&&role==='vihaan'){actor.root.position.x=-.24;actor.root.rotation.y=.42}
      if(cut.prop==='ballDoor'&&role==='vihaan')actor.root.position.set(-.65,0,.39)
      if(role==='prefect'&&(cut.event==='pinBall'||cut.event==='releaseBall')){
        const lift=cut.event==='pinBall'?1-fraction:fraction
        actor.root.position.set(.03,.10*lift,-.60)
      }
      if(cut.prop==='lockedDoor'&&role==='kabir')actor.root.position.set(.025,-.23,-.50)
      if(cut.prop==='lockedDoor'&&role==='vihaan')actor.root.position.set(-.76,0,.19)
      if(cut.prop==='vent'&&role==='kabir'&&cut.lens!=='face')actor.root.visible=false
      shadow.visible=actor.root.visible;shadow.position.set(actor.root.position.x,.015,actor.root.position.z)
    }
  },dispose(){releaseSet(root);root.clear();objects.clear();sets.clear()}}
}
