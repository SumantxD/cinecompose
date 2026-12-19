// Working scenery. The choreographed mechanisms share the same normalized shot time on seek and export.
import * as T from 'three'
import {group,box,oval,drum,rod,ring,card,batch,ink,wood,oak,brass,paper} from './modelling'
import type {Blocking} from './types'

const smooth=(n:number)=>{const v=Math.min(1,Math.max(0,n));return v*v*(3-2*v)}
export function practicals(parent:T.Group){
  const door=group(parent,-1.07,0,-.16)
  const jamb=group(door),hinge=group(door,-.06,0,0)
  for(const x of [-.12,1.15])box(jamb,x,1.21,0,.083,2.42,.14,wood)
  box(jamb,.52,2.42,0,1.38,.1,.16,oak)
  box(hinge,.55,1.19,0,1.12,2.36,.083,'#4c6f63')
  for(const y of [.65,1.55]){box(hinge,.55,y,.053,.96,.66,.015,'#739184');box(hinge,.55,y,.065,.85,.56,.016,'#547a69')}
  card(hinge,.55,1.99,.054,.40,.16,'label',['VIII B'],paper,ink)
  box(hinge,.96,1.02,.12,.16,.032,.046,brass,.45)
  batch(hinge);batch(jamb)

  const game=group(parent),left=group(game,-.86,0,-.31),right=group(game,.85,0,-.31),cord=group(game,.61,.0,.23)
  for(const post of [left,right]){
    drum(post,0,.84,0,.031,1.68,'#9c896b');drum(post,0,.042,0,.115,.083,'#4b5860');batch(post)
  }
  const net=group(left,.0,1.31,0)
  for(let i=0;i<19;i++)box(net,i*.095,0,0,.008,.54,.008,'#d5c8a5')
  for(let i=0;i<7;i++)box(net,.86,-.265+i*.089,0,1.73,.009,.009,'#d5c8a5')
  box(net,.86,.28,0,1.75,.03,.015,paper);batch(net)
  for(let i=0;i<39;i++){
    const a=i*.36
    rod(cord,[Math.sin(a)*.015,.22+i*.058,Math.cos(a)*.015],[Math.sin(a+.36)*.015,.22+(i+1)*.058,Math.cos(a+.36)*.015],.012,'#7a8ea1')
  }batch(cord)
  const ball=group(game);oval(ball,0,0,0,.109,.109,.109,'#c6bd99')
  for(const a of [.3,1.4])ring(ball,0,0,0,.111,.0025,'#687575').rotation.y=a;batch(ball)

  const flood=group(parent),raft=group(flood,0,.28,.38),hooks=group(flood),waves=group(flood)
  box(raft,0,0,0,1.61,.10,.91,'#756c55');for(let i=0;i<8;i++)box(raft,-.69+i*.196,.056,0,.011,.009,.84,'#4b4f47')
  for(const x of [-.66,.66]){rod(hooks,[x,.65,-.16],[x,1.78,-.16],.010,'#738283')
    const hook=ring(hooks,x,.65,-.16,.072,.012,brass);hook.rotation.y=.38}
  for(let i=0;i<18;i++){
    const wave=ring(waves,Math.sin(i*1.61)*2.1,0,Math.cos(i*2.14)*1.55,.11+i*.013,.008,'#a4bbb0');wave.rotation.x=Math.PI/2
  }batch(raft);batch(waves);batch(hooks)
  const press=group(parent,0,0,-.42),lever=group(press,.70,1.02,.07),page=group(press)
  for(const x of [-.74,.74]){
    box(press,x,.62,0,.13,1.23,.51,'#374e51');box(press,x,.10,0,.29,.11,.76,'#344447')
    oval(press,x,1.17,0,.105,.105,.12,brass,.35)
  }
  rod(press,[-.79,1.18,-.04],[.79,1.18,-.04],.135,'#474e4e')
  box(page,0,.85,.04,1.17,.59,.019,'#476e86');for(let i=0;i<8;i++)box(page,0,.596+i*.07,.051,1.14,.006,.004,'#7c9a9c')
  rod(lever,[0,0,0],[.16,.35,.1],.025,brass);oval(lever,.16,.35,.1,.06,.055,.058,'#a65d46')
  const tray=group(press,0,.46,.03);box(tray,0,0,0,1.39,.065,.75,'#8b9a93');batch(tray)
  const water=group(press,0,.15,.18);oval(water,0,0,0,.62,.04,.33,'#527976',.23)
  batch(page);batch(lever)
  const papers=group(parent);const tickets=Array.from({length:12},(_,i)=>{
    const leaf=group(papers);box(leaf,0,0,0,.22,.11,.009,paper);box(leaf,-.03,0,.006,.11,.012,.005,ink);oval(leaf,.07,0,.008,.013,.013,.004,'#467089');batch(leaf);leaf.name='ticket-'+i;return leaf
  })

  return {apply(cut:Blocking,u:number,t:number){
    const event=cut.event??''
    door.visible=event==='door'||event==='latch'
    game.visible=cut.room==='court';flood.visible=cut.room==='flood'
    press.visible=cut.room==='office'&&!['foot','insert','choice'].includes(cut.lens)
    papers.visible=event==='tickets'||event==='queue'||event==='voices'
    if(door.visible)hinge.rotation.y=event==='door'?-1.42*(1-smooth(u*2.4)):-.03
    if(game.visible){
      const tilt=event==='post-falls'?smooth(u)*1.10:event==='post-lifts'?smooth(u)*.21:0
      left.rotation.z=-tilt;right.rotation.z=-tilt;net.scale.y=1+Math.sin(t*4)*.035
      cord.position.y=event==='rope-drops'?1.25*(1-smooth(u*2)):.0
      cord.rotation.z=Math.sin(t*1.8)*.06
      ball.visible=event==='serve';ball.position.set(-1.7+3.4*u,1.02+.46*Math.sin(u*Math.PI),.07);ball.rotation.x=t*3
    }
    if(flood.visible){
      const level=.29+.21*u;raft.position.y=level;raft.rotation.z=Math.sin(t*1.2)*.075+(event==='fold'?smooth(u)*.8:0)
      hooks.position.y=-.13*u;waves.position.y=level-.008;waves.scale.x=1+.08*Math.sin(t*.8)
    }
    if(press.visible){
      lever.rotation.x=event==='close'?-smooth(u)*1.3:-.15
      page.position.y=event==='close'?-.61*smooth(u):0;water.scale.x=1+.16*Math.sin(t*1.5)
    }
    if(papers.visible)tickets.forEach((leaf,i)=>{
      const phase=(u*1.13+i/12)%1
      leaf.position.set(-.60+i*.108,.24+phase*(event==='voices'?1.6:.9),.26+Math.sin(phase*4+i)*.22)
      leaf.rotation.set(phase*1.7,i*.3+phase*2,Math.sin(i+phase*5)*.36)
    })
  }}
}
