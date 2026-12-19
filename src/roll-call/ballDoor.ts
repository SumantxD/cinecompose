// Sports-room threshold, as seen from the corridor. Both directions use the same track.
import { group, box, oval, rod, ring, card, batch, oak, wood, brass, ink, paper } from './modelling'

export function ballDoor() {
  const root = group()
  const scenery = group(root)
  const ball = group(root)
  const fingers = group(root)
  const latch = group(root, .36, 1.075, -.095)
  const enamel = '#426561'

  for (const x of [-.62,.62]) {
    box(scenery,x,1.13,-.26,.1,2.26,.16,wood)
    box(scenery,x < 0 ? -1.65 : 1.65,1.18,-.27,1.98,2.36,.13,'#b5a88d')
    box(scenery,x < 0 ? -1.65 : 1.65,.37,-.18,1.98,.74,.07,'#66786c')
  }
  box(scenery,0,2.27,-.25,1.34,.11,.14,wood)
  box(scenery,0,1.23,-.25,1.15,2.04,.10,enamel)
  box(scenery,0,.225,-.188,1.14,.042,.03,'#798b80')
  box(scenery,0,.095,-.38,1.23,.19,.05,'#171f20')
  box(scenery,0,.011,-.05,1.20,.014,.42,'#887e67')
  card(scenery,0,1.83,-.185,.74,.16,'label',['SPORTS ROOM'],paper,ink)
  box(scenery,0,.72,-.185,.49,.24,.021,ink)
  for (const x of [-.20,-.12,-.04,.04,.12,.20]) box(scenery,x,.72,-.161,.012,.24,.025,'#a4aca2')
  box(scenery,.44,1.09,-.155,.34,.055,.055,'#acb4aa')
  ring(latch,0,-.018,.012,.054,.012,'#a6ad9f')
  box(latch,0,-.10,.012,.132,.11,.044,brass)
  box(latch,0,-.10,.039,.011,.027,.005,ink)
  const bat = group(scenery,-.81,0,.08)
  bat.rotation.z = -.18
  box(bat,0,.32,0,.124,.60,.045,oak)
  rod(bat,[0,.56,0],[0,.91,0],.021,wood)
  oval(ball,0,0,0,.076,.076,.076,'#d6e55f')
  const seam = ring(ball,0,0,0,.075,.0028,'#fff6c9')
  seam.rotation.y = .76
  oval(fingers,0,.074,-.28,.083,.052,.19,'#bb8b6c')
  oval(fingers,0,.083,-.11,.105,.048,.115,'#bb8b6c')
  for (let j=0;j<4;j++) {
    const z=.06-Math.abs(1.5-j)*.011
    oval(fingers,(j-1.5)*.042,.06,z,.022,.025,.09,'#cba081')
    oval(fingers,(j-1.5)*.042,.072,z+.064,.011,.006,.016,'#e4bba2')
  }
  for (const rigid of [scenery,ball,fingers,latch]) batch(rigid)
  return { root, update(action:string,u:number) {
    const returning = action === 'returnBall'
    const ending = action === 'readLock'
    const rolling = action === 'rollBall'
    const fraction = Math.min(1,Math.max(0,u))
    // The push starts behind the door. The fingers withdraw while the ball keeps rolling.
    const distance = rolling ? 1-fraction : returning ? fraction : 1
    const z = -.49 + distance * (rolling ? 1.53 : .96)
    ball.visible = rolling || returning || ending
    ball.position.set(.08+.14*distance,.083,z)
    ball.rotation.x = z / .076
    fingers.visible = returning && fraction < .72
    fingers.position.set(.08,0,-.32+.33*Math.sin(Math.min(1,fraction/.72)*Math.PI))
    latch.rotation.z = action === 'pull' ? .16*Math.sin(fraction*Math.PI*2) : 0
  }}
}
