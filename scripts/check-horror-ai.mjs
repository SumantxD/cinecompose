import assert from 'node:assert/strict'
import { AI_STATES, DEFAULT_HORROR_AI, initialHorrorAI, navigate, simulateHorrorAI, stepHorrorAI, validHorrorAI } from '../src/characters/horrorAI.ts'
import { useHorrorAI } from '../src/characters/horrorAIStore.ts'

const clone = value => structuredClone(value)
const doc = clone(DEFAULT_HORROR_AI)
for (const preset of ['stalker', 'possessed', 'silent-crowd']) {
  const config = { ...doc, preset, count: 4 }
  assert.deepEqual(validHorrorAI(config), [], `${preset}: valid preset`)
  assert.deepEqual(simulateHorrorAI(config, 8), simulateHorrorAI(config, 8), `${preset}: deterministic replay`)
}
const hiddenDoc = { ...clone(doc), count: 1, targetMoving: false, targetRunning: false, noise: false, target: { x: 5, z: 0 }, visionRange: 25, visionAngle: 180 }
const hiddenInitial = initialHorrorAI(hiddenDoc)
Object.assign(hiddenInitial.agents[0], { x: -5, z: 0, yaw: Math.PI / 2 })
let state = stepHorrorAI(hiddenDoc, hiddenInitial)
assert.equal(state.agents[0].seen, false, 'The navigation obstacle must block vision')
assert.equal(state.agents[0].memory, undefined, 'A hidden player cannot grant omniscient memory')
const visibleDoc = { ...hiddenDoc, obstacles: [] }
state = stepHorrorAI(visibleDoc, hiddenInitial)
assert.equal(state.agents[0].seen, true, 'An unobstructed player inside the cone must be seen')
assert.deepEqual(state.agents[0].memory, { x: 5, z: 0, until: state.t + visibleDoc.memoryDuration }, 'Memory must hold the last seen position')
const behindDoc = { ...clone(doc), count: 1, targetMoving: false, noise: false, target: { x: -4, z: 0 }, obstacles: [] }
state = stepHorrorAI(behindDoc, initialHorrorAI(behindDoc))
assert.equal(state.agents[0].seen, false, 'Vision must reject targets outside its cone')

const path = navigate(doc, { x: -5, z: 0 }, { x: 5, z: 0 })
assert.ok(path.length > 4, 'Navigation must return a route around the wall')
const clear = point => !doc.obstacles.some(box => Math.abs(point.x - box.x) < box.width / 2 + .42 && Math.abs(point.z - box.z) < box.depth / 2 + .42)
assert.ok(path.every(clear), 'Every navigation waypoint must preserve body clearance')
assert.ok(path.some(point => Math.abs(point.z) > 2.5), 'Navigation must route around, not through, the wall')

const controlDoc = { ...clone(doc), targetMoving: false, noise: false, target: { x: 1, z: -3.5 }, transitions: clone(doc.transitions) }
controlDoc.transitions.wander = [{ when: 'seen', to: 'freeze' }]
state = stepHorrorAI(controlDoc, initialHorrorAI(controlDoc))
assert.equal(state.agents[0].state, 'freeze', 'Editing transitions must change runtime decisions')

let memoryState = initialHorrorAI({ ...clone(doc), count: 1, targetMoving: false, noise: false, target: { x: 1, z: 3.5 } })
memoryState = stepHorrorAI(doc, memoryState)
const remembered = (memoryState.agents[0]).memory
assert.ok(remembered, 'The actor must remember a detected target')
memoryState.agents[0].memory.until = memoryState.t - 1
memoryState = stepHorrorAI({ ...doc, targetMoving: false, noise: false, target: { x: -6, z: -6 } }, memoryState)
assert.equal(memoryState.agents[0].seen, false, 'Memory must not imply current vision')
assert.equal(memoryState.agents[0].memory.until < memoryState.t, true, 'Expired memory must not refresh without a sensed event')

const stopDoc = { ...clone(doc), count: 1, targetMoving: false, targetRunning: false, noise: false, target: { x: doc.area * .22, z: -2.5 } }
let stopping = initialHorrorAI(stopDoc)
Object.assign(stopping.agents[0], { state: 'chase', vx: 0, vz: -2.2, clipId: 'run-sprint' })
let previousStopSpeed = 2.2
for (let frame = 0; frame < 30; frame++) {
  stopping = stepHorrorAI(stopDoc, stopping)
  const agent = stopping.agents[0], speed = Math.hypot(agent.vx, agent.vz)
  assert.equal(agent.state, 'stare', 'A nearby visible target must trigger stare')
  assert.equal(agent.clipId, 'idle-breathing', 'Stare must use idle even while momentum settles')
  assert.ok(speed <= previousStopSpeed, 'Stopping must decelerate continuously')
  previousStopSpeed = speed
}
assert.ok(previousStopSpeed < .001, 'A stare must settle completely to rest')

const chaseDoc = { ...clone(doc), count: 1, speed: 2, targetMoving: false, noise: false, visionAngle: 360, visionRange: 25, target: { x: 7, z: 7 }, transitions: clone(doc.transitions) }
chaseDoc.transitions.wander = [{ when: 'seen', to: 'chase' }]
let pursuit = initialHorrorAI(chaseDoc)
for (let frame = 0; frame < 30; frame++) pursuit = stepHorrorAI(chaseDoc, pursuit)
assert.ok(Math.hypot(pursuit.agents[0].vx, pursuit.agents[0].vz) > 2.9, 'Navigation waypoints must not throttle pursuit to walking speed')
assert.equal(pursuit.agents[0].clipId, 'run-sprint', 'A fast pursuit must select the sprint clip')

const states = new Set(), kinds = new Set()
let run = initialHorrorAI(doc)
for (let frame = 0; frame < 900; frame++) {
  run = stepHorrorAI(doc, run)
  for (const agent of run.agents) {
    states.add(agent.state)
    if (agent.state === 'search') assert.ok(agent.memory || agent.stateTime > 5, 'Search must use memory or expire')
    assert.ok(clear(agent), `Actor must stay out of the world obstacle: ${agent.x},${agent.z}`)
    assert.ok(Number.isFinite(agent.x + agent.z + agent.yaw), 'AI movement must stay finite')
    if (agent.seen) kinds.add('seen')
    if (agent.heard) kinds.add('heard')
  }
  for (let a = 0; a < run.agents.length; a++) for (let b = a + 1; b < run.agents.length; b++) {
    assert.ok(Math.hypot(run.agents[a].x - run.agents[b].x, run.agents[a].z - run.agents[b].z) >= .82, 'AI agents must retain physical separation')
  }
}
assert.ok(kinds.has('seen') && kinds.has('heard'), 'The playable path must exercise vision and hearing')
assert.ok(['chase', 'search'].some(state => states.has(state)), 'The AI must enter a real pursuit/search sequence')
assert.ok(validHorrorAI({ ...doc, count: 200 }).length, 'Invalid crowds must be rejected')
assert.ok(validHorrorAI({ ...doc, visionAngle: -2 }).length, 'Invalid perception must be rejected')

useHorrorAI.setState({ doc: structuredClone(doc), time: 0, playing: false })
useHorrorAI.getState().setTime(3)
assert.equal(useHorrorAI.getState().time, 3, 'AI scrubbing must use the AI clock')
useHorrorAI.getState().change(next => { next.visionRange = -1 })
assert.equal(useHorrorAI.getState().doc.visionRange, doc.visionRange, 'Invalid edits preserve the last valid document')
useHorrorAI.getState().preset('silent-crowd')
assert.equal(useHorrorAI.getState().doc.preset, 'silent-crowd', 'Preset selection must update the editor document')
console.log(`check-horror-ai: deterministic perception, memory, transitions, ${path.length} navigation points; observed ${[...states].join(', ')}`)
