import assert from 'node:assert/strict'
import { CROWD_DURATION, CROWD_RUN_CLIP, DEFAULT_CROWD, initialCrowd, interpolateCrowd, simulateCrowd, stepCrowd, validCrowd } from '../src/characters/crowd.ts'
import { useCrowd } from '../src/characters/crowdStore.ts'

const doc = { ...DEFAULT_CROWD, count: 8 }
const first = simulateCrowd(doc, 8), second = simulateCrowd(doc, 8)
assert.deepEqual(first, second, 'Crowd simulation must be deterministic')
assert.notDeepEqual(simulateCrowd({ ...doc, seed: doc.seed + 1 }, 8), first, 'A different seed must produce a different crowd')
for (const agent of first.agents) {
  assert.ok([agent.x, agent.z, agent.yaw, agent.clipTime].every(Number.isFinite), 'Crowd agents must stay finite')
  assert.ok(Math.abs(agent.x) <= doc.area / 2 && Math.abs(agent.z) <= doc.area / 2, 'Crowd agents must stay inside the area')
}
const far = simulateCrowd({ ...doc, speed: 3, mode: 'flee' }, 12)
const runners = far.agents.slice(1).filter(agent => agent.clipId === CROWD_RUN_CLIP).length
assert.ok(runners >= 3, 'Fast crowd movement must use the run clip')
const calm = simulateCrowd({ ...doc, speed: .3, mode: 'rendezvous' }, 20)
assert.ok(calm.agents.slice(1).some(agent => agent.engaged), 'Rendezvous agents must engage the leader on arrival')

const chase = { ...doc, mode: 'chase', count: 5, speed: 2.2 }
const opening = initialCrowd(chase), late = simulateCrowd(chase, 14)
const distance = (state) => Math.min(...state.agents.slice(1).map(agent => Math.hypot(agent.x - state.agents[0].x, agent.z - state.agents[0].z)))
assert.ok(distance(opening) > 1.5, 'A chase must open with the runner clear of the pack')
assert.ok(distance(late) <= 1.2, 'Chasers must close to grab distance')
assert.ok(late.agents.slice(1).some(agent => agent.engaged), 'Chase must reach a grab interaction')

const flee = { ...doc, mode: 'flee', count: 6 }
const spread = (state) => state.agents.slice(1).reduce((total, agent) => total + Math.hypot(agent.x - state.agents[0].x, agent.z - state.agents[0].z), 0) / 5
assert.ok(spread(simulateCrowd(flee, 12)) > spread(initialCrowd(flee)) + 2, 'Flight must pull the group away from the walker')

const follow = { ...doc, mode: 'follow', count: 6 }
const followed = simulateCrowd(follow, 12)
const gaps = followed.agents.slice(1).map(agent => Math.hypot(agent.x - followed.agents[0].x, agent.z - followed.agents[0].z))
assert.ok(Math.min(...gaps) > .3 && Math.max(...gaps) < 6, 'Followers must keep a usable gap behind the leader')

let stepState = initialCrowd({ ...doc, mode: 'flock' })
for (let frame = 0; frame < 300; frame++) stepState = stepCrowd({ ...doc, mode: 'flock' }, stepState)
for (let a = 0; a < stepState.agents.length; a++) for (let b = a + 1; b < stepState.agents.length; b++) {
  const distance = Math.hypot(stepState.agents[a].x - stepState.agents[b].x, stepState.agents[a].z - stepState.agents[b].z)
  assert.ok(distance > .25, `Flocking agents must not overlap (${distance.toFixed(2)} m)`)
}
let minimumGap = Infinity
for (const mode of ['wander', 'flock', 'follow', 'chase', 'flee', 'rendezvous', 'formation']) {
  let state = initialCrowd({ ...doc, mode })
  for (let frame = 0; frame < 600; frame++) {
    state = stepCrowd({ ...doc, mode }, state)
    for (let a = 0; a < state.agents.length; a++) for (let b = a + 1; b < state.agents.length; b++) {
      minimumGap = Math.min(minimumGap, Math.hypot(state.agents[a].x - state.agents[b].x, state.agents[a].z - state.agents[b].z))
    }
    assert.ok(state.agents.every(agent => agent.bodyY >= 0), 'Gravity must settle bodies above ground')
  }
}
assert.ok(minimumGap >= .838, `Body contact must prevent overlap (${minimumGap.toFixed(3)}m)`)
let peak = 0, airborne = false, recovered = false
let impactState = initialCrowd(chase)
for (let frame = 0; frame < 450; frame++) {
  impactState = stepCrowd(chase, impactState)
  peak = Math.max(peak, impactState.agents[0].bodyY)
  airborne ||= impactState.agents[0].fall > 0 && impactState.agents[0].bodyY > 0
  recovered ||= impactState.agents[0].fall === 0
}
assert.ok(airborne && peak > .05, 'A chase impact must launch the body against gravity')
assert.ok(recovered, 'A ragdoll must settle, recover and return to normal motion')
assert.ok(simulateCrowd(doc, CROWD_DURATION + 40).t <= CROWD_DURATION, 'Crowd playback must stay inside its duration')
assert.deepEqual(validCrowd(doc), [], 'A valid crowd document must pass')
assert.ok(validCrowd({ ...doc, count: 40 }).length, 'Oversized crowds must be rejected')
assert.ok(validCrowd({ ...doc, mode: 'stampede' }).length, 'Unknown behaviour must be rejected')

useCrowd.setState({ doc: { ...doc }, time: 0, playing: false })
useCrowd.getState().togglePlayback()
assert.equal(useCrowd.getState().playing, true, 'Crowd playback must start')
useCrowd.getState().setTime(CROWD_DURATION + 5)
assert.equal(useCrowd.getState().time, CROWD_DURATION, 'Crowd time must clamp to its duration')
useCrowd.getState().newCrowd('chase')
assert.equal(useCrowd.getState().doc.mode, 'chase', 'Crowd reset must keep a requested behaviour')

const continuousBefore = simulateCrowd(doc, 1), continuousAfter = stepCrowd(doc, continuousBefore)
const middle = interpolateCrowd(continuousBefore, continuousAfter, continuousBefore.t + 1 / 60)
assert.ok(Math.abs(middle.t - (continuousBefore.t + 1 / 60)) < 1e-9, 'Crowd rendering must interpolate exact fractional times')
middle.agents.forEach((agent, index) => {
  const a = continuousBefore.agents[index], b = continuousAfter.agents[index]
  assert.ok(agent.distance >= a.distance && agent.distance <= b.distance, 'Animation phase must interpolate continuously')
  assert.ok(agent.x >= Math.min(a.x, b.x) && agent.x <= Math.max(a.x, b.x) && agent.z >= Math.min(a.z, b.z) && agent.z <= Math.max(a.z, b.z), 'Body transforms must interpolate continuously')
})
console.log(`check-crowd: ${doc.count} agents, chase closed to ${distance(late).toFixed(2)}m`)
