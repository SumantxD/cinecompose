import assert from 'node:assert/strict'
import { DEFAULT_ROUTE, planRoute, pointDistance, ROUTE_ACTIONS, routeDynamics, sampleRoute, validRoute } from '../src/characters/route.ts'
import { useRoute } from '../src/characters/routeStore.ts'

const plan = planRoute(DEFAULT_ROUTE)
assert.deepEqual(plan, planRoute(DEFAULT_ROUTE), 'Route planning must be deterministic')
assert.ok(plan.length > 1, 'The default route must contain a real walking segment')
assert.ok(plan.duration > 1, 'The default route must have a playable duration')

const durations = { 'walk-forwards': 1.2, 'run-jog-forwards': .9, 'jump-take-off': 1.3, 'action-dance': 2, 'idle-crouching': 1, 'action-interact': 1, 'idle-breathing': 1 }
const jump = plan.entries.find(entry => entry.type === 'action' && entry.action.kind === 'jump')
assert.ok(jump, 'The default route must include a jump action')
const lift = sampleRoute(DEFAULT_ROUTE, jump.start + jump.action.duration / 2, durations)
assert.ok(lift.position[1] > .4, 'A jump must lift the character above the ground')
assert.deepEqual(sampleRoute(DEFAULT_ROUTE, jump.start + jump.action.duration / 2, durations), lift, 'A sampled jump pose must be reproducible')

const looped = { ...DEFAULT_ROUTE, loop: true }
assert.equal(pointDistance(looped, DEFAULT_ROUTE.points.at(-1).id), planRoute(looped).length - Math.hypot(DEFAULT_ROUTE.points.at(-1).x - DEFAULT_ROUTE.points[0].x, DEFAULT_ROUTE.points.at(-1).z - DEFAULT_ROUTE.points[0].z), 'Loop routes must report distance before wrapping')

assert.deepEqual(validRoute(DEFAULT_ROUTE), [], 'The default route must validate')
assert.ok(validRoute({ ...DEFAULT_ROUTE, points: DEFAULT_ROUTE.points.map(point => ({ ...point, x: 9 })) }).length, 'Waypoints outside the 10 × 10 m land must be rejected')
assert.ok(validRoute({ ...DEFAULT_ROUTE, actions: [{ id: 'bad action', pointId: 'missing', kind: 'jump', duration: 1 }] }).length, 'Actions must belong to safe existing waypoints')
assert.ok(validRoute({ ...DEFAULT_ROUTE, actions: [{ id: 'action99', pointId: DEFAULT_ROUTE.points[0].id, kind: 'unknown', duration: 1 }] }).length, 'Unknown actions must be rejected')
const loopedWithAction = { ...looped, actions: [{ id: 'loopJump', pointId: DEFAULT_ROUTE.points[0].id, kind: 'jump', duration: ROUTE_ACTIONS.jump.duration }] }
assert.equal(planRoute(loopedWithAction).entries.filter(entry => entry.type === 'action').length, 1, 'A loop must not play a starting-point action twice')
let previousYaw = sampleRoute(DEFAULT_ROUTE, 0, durations).yaw
for (let sampleTime = 1 / 30; sampleTime < plan.duration; sampleTime += 1 / 30) {
  const currentYaw = sampleRoute(DEFAULT_ROUTE, sampleTime, durations).yaw
  const turn = Math.abs(Math.atan2(Math.sin(currentYaw - previousYaw), Math.cos(currentYaw - previousYaw)))
  assert.ok(turn < .3, `Route heading must turn smoothly, got ${turn.toFixed(2)} rad at ${sampleTime.toFixed(2)}s`)
  previousYaw = currentYaw
}
const afterJump = plan.entries[plan.entries.indexOf(jump) + 1]
assert.equal(afterJump.type, 'travel', 'The jump must be followed by travel')
const quarter = sampleRoute(DEFAULT_ROUTE, afterJump.start + (afterJump.end - afterJump.start) * .1, durations)
const easedDistance = Math.hypot(quarter.position[0] - afterJump.from.x, quarter.position[2] - afterJump.from.z) / Math.hypot(afterJump.to.x - afterJump.from.x, afterJump.to.z - afterJump.from.z)
assert.ok(easedDistance < .1, 'Travel leaving a stop must ease in, not start at full speed')
assert.ok(routeDynamics(DEFAULT_ROUTE, afterJump.end - .01, durations).accel < 0, 'Travel entering a stop must decelerate')
const straight = { version: 1, points: [{ id: 'a', x: -3, z: 0 }, { id: 'b', x: 0, z: 0 }, { id: 'c', x: 3, z: 0 }], actions: [], gait: 'walk', speed: 1.2, loop: false }
const straightLoop = { ...straight, loop: true }
const middleLeg = planRoute(straightLoop).entries[1]
const midDynamics = routeDynamics(straightLoop, middleLeg.start + (middleLeg.end - middleLeg.start) / 2, durations)
assert.ok(Math.abs(midDynamics.speed - 1.2) < .001 && Math.abs(midDynamics.accel) < .001, 'Constant-speed travel must have steady speed and no acceleration')
for (const seamTime of [0, planRoute(looped).duration, -0.05]) {
  const dyn = routeDynamics(looped, seamTime, durations)
  assert.ok(Number.isFinite(dyn.speed) && Number.isFinite(dyn.accel) && Number.isFinite(dyn.yawRate), `Loop dynamics must stay finite at ${seamTime}s`)
}
assert.deepEqual(routeDynamics(DEFAULT_ROUTE, afterJump.start + .4, durations), routeDynamics(DEFAULT_ROUTE, afterJump.start + .4, durations), 'Route dynamics must be deterministic')
const drawnRoute = {
  version: 1, gait: 'walk', speed: 1.15, loop: false,
  points: [[-2.4, 1.5], [2.4, 1.5], [2.4, -1.5], [-2.2, -1.8], [-2.8, -2.2], [-3, -2.7], [-2.7, -3.3], [-2.1, -3.8], [-1.3, -4.1], [-.4, -4.2], [.5, -4], [1.2, -3.7], [1.7, -3.2], [1.9, -2.7], [1.8, -2.3], [1.5, -2]].map(([x, z], index) => ({ id: `wp${index + 1}`, x, z })),
  actions: [{ id: 'jump', pointId: 'wp2', kind: 'jump', duration: 1.23 }],
}
const drawnDuration = planRoute(drawnRoute).duration
let previousDrawn = sampleRoute(drawnRoute, 0, durations)
for (let time = 1 / 30; time <= drawnDuration; time += 1 / 30) {
  const current = sampleRoute(drawnRoute, time, durations)
  const jump = Math.hypot(...current.position.map((value, axis) => value - previousDrawn.position[axis]))
  assert.ok(jump < .25, `Drawn route must not teleport, got ${jump.toFixed(2)} m at ${time.toFixed(2)}s`)
  previousDrawn = current
}
const finished = sampleRoute(drawnRoute, drawnDuration + 2, durations)
assert.deepEqual(finished.position, [1.5, 0, -2], 'A finished non-looping route must hold at its last waypoint')
let yawFrame = sampleRoute(drawnRoute, 0, durations).yaw, rateFrame = 0
for (let time = 1 / 60; time < drawnDuration; time += 1 / 60) {
  const heading = sampleRoute(drawnRoute, time, durations).yaw
  const rate = Math.atan2(Math.sin(heading - yawFrame), Math.cos(heading - yawFrame)) * 60
  // Big corners are rate-limited; very short user-drawn legs still turn briskly, so the
  // hard guard is against snaps (previously >40 rad/s) and rate discontinuity.
  assert.ok(Math.abs(rate) < 12, `Corner turns must stay bounded, got ${rate.toFixed(2)} rad/s at ${time.toFixed(2)}s`)
  assert.ok(Math.abs(rate - rateFrame) < 6, `Corner turns must not snap, rate jumped ${(rate - rateFrame).toFixed(2)} rad/s at ${time.toFixed(2)}s`)
  yawFrame = heading; rateFrame = rate
}
useRoute.setState({ doc: structuredClone(DEFAULT_ROUTE), time: plan.duration, playing: false })
useRoute.getState().togglePlayback()
assert.equal(useRoute.getState().time, plan.duration, 'Finished route play/pause must not silently rewind to waypoint 1')
useRoute.getState().restart()
assert.equal(useRoute.getState().time, 0, 'Only explicit replay must restart a finished route')
assert.equal(useRoute.getState().playing, true, 'Explicit replay must start playback')
useRoute.getState().newRoute()
assert.equal(useRoute.getState().doc.points.length, 2, 'New route must clear the drawing to a fresh two-point start')
assert.equal(useRoute.getState().doc.actions.length, 0, 'New route must clear actions')
useRoute.getState().undo()
assert.equal(useRoute.getState().doc.points.length, 3, 'New route must be undoable')
console.log(`check-route: ${plan.length.toFixed(2)}m ${plan.duration.toFixed(2)}s, jump lift ${lift.position[1].toFixed(2)}m`)
