import { CROWD_DT, CROWD_DURATION, CROWD_RUN_CLIP, CROWD_CLIP_DURATIONS, resolveCrowdContacts, type CrowdAgent, type CrowdState } from './crowd.ts'

export const AI_STATES = ['wander', 'idle', 'suspect', 'stare', 'chase', 'search', 'freeze'] as const
export const AI_CONDITIONS = ['seen', 'heard', 'near', 'lost', 'memory', 'elapsed', 'default'] as const
export type HorrorState = typeof AI_STATES[number]
export type HorrorCondition = typeof AI_CONDITIONS[number]
export type AIPreset = 'stalker' | 'possessed' | 'silent-crowd'
export interface AITransition { when: HorrorCondition; to: HorrorState }
export interface AIObstacle { x: number; z: number; width: number; depth: number }
export interface HorrorAIDocument {
  version: 1
  preset: AIPreset
  count: number
  seed: number
  speed: number
  area: number
  visionRange: number
  visionAngle: number
  hearingRange: number
  memoryDuration: number
  noise: boolean
  targetMoving: boolean
  targetRunning: boolean
  target: { x: number; z: number }
  obstacles: AIObstacle[]
  transitions: Record<HorrorState, AITransition[]>
}
export interface HorrorAgent extends CrowdAgent {
  state: HorrorState
  stateTime: number
  path: { x: number; z: number }[]
  memory?: { x: number; z: number; until: number }
  seen: boolean
  heard: boolean
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const graph = (...rows: [HorrorState, HorrorCondition, HorrorState][]): HorrorAIDocument['transitions'] => {
  const result = {} as HorrorAIDocument['transitions']
  for (const state of AI_STATES) result[state] = []
  for (const [state, when, to] of rows) result[state].push({ when, to })
  return result
}
export const HORROR_PRESETS: Record<AIPreset, Partial<HorrorAIDocument>> = {
  stalker: { visionRange: 10, visionAngle: 110, hearingRange: 8, memoryDuration: 8, transitions: graph(
    ['wander', 'seen', 'suspect'], ['wander', 'heard', 'search'], ['idle', 'seen', 'suspect'],
    ['suspect', 'near', 'stare'], ['suspect', 'lost', 'search'], ['suspect', 'default', 'chase'],
    ['stare', 'lost', 'search'], ['stare', 'elapsed', 'chase'],
    ['chase', 'near', 'stare'], ['chase', 'lost', 'search'],
    ['search', 'seen', 'suspect'], ['search', 'heard', 'search'], ['search', 'elapsed', 'wander'],
    ['freeze', 'seen', 'stare'], ['freeze', 'elapsed', 'wander'],
  ) },
  possessed: { visionRange: 14, visionAngle: 160, hearingRange: 14, memoryDuration: 12, transitions: graph(
    ['idle', 'seen', 'stare'], ['idle', 'heard', 'suspect'], ['wander', 'seen', 'chase'],
    ['stare', 'lost', 'search'], ['stare', 'elapsed', 'chase'], ['suspect', 'near', 'stare'], ['suspect', 'default', 'chase'],
    ['chase', 'near', 'stare'], ['chase', 'lost', 'search'], ['search', 'seen', 'chase'], ['search', 'elapsed', 'freeze'],
    ['freeze', 'heard', 'chase'], ['freeze', 'seen', 'stare'],
  ) },
  'silent-crowd': { visionRange: 9, visionAngle: 130, hearingRange: 5, memoryDuration: 6, count: 6, targetMoving: false, transitions: graph(
    ['freeze', 'seen', 'stare'], ['freeze', 'heard', 'suspect'], ['idle', 'seen', 'stare'],
    ['stare', 'near', 'chase'], ['stare', 'lost', 'freeze'], ['suspect', 'seen', 'stare'], ['suspect', 'lost', 'freeze'],
    ['chase', 'lost', 'search'], ['search', 'seen', 'chase'], ['search', 'elapsed', 'freeze'],
  ) },
}
export const DEFAULT_HORROR_AI: HorrorAIDocument = {
  version: 1, preset: 'stalker', count: 4, seed: 7, speed: 1.3, area: 16,
  noise: true, targetMoving: true, targetRunning: true, target: { x: 5, z: 4 },
  obstacles: [{ x: 0, z: 0, width: 2.6, depth: 4.5 }],
  ...HORROR_PRESETS.stalker,
} as HorrorAIDocument

export function validHorrorAI(value: unknown): string[] {
  const doc = value as HorrorAIDocument, errors: string[] = []
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) return ['Invalid Horror AI document.']
  if (doc.version !== 1) errors.push('AI document must be version 1.')
  if (!(doc.preset in HORROR_PRESETS)) errors.push('Unknown AI preset.')
  if (!Number.isInteger(doc.count) || doc.count < 1 || doc.count > 6) errors.push('AI study must have 1–6 people.')
  for (const key of ['seed', 'speed', 'area', 'visionRange', 'visionAngle', 'hearingRange', 'memoryDuration'] as const) if (!Number.isFinite(doc[key])) errors.push(`${key} must be numeric.`)
  if (doc.speed < .3 || doc.speed > 3 || doc.area < 8 || doc.area > 20) errors.push('Speed or area is outside the study bounds.')
  if (doc.visionRange < 1 || doc.visionRange > 25 || doc.visionAngle < 30 || doc.visionAngle > 360) errors.push('Invalid vision settings.')
  if (doc.hearingRange < 0 || doc.hearingRange > 25 || doc.memoryDuration < .5 || doc.memoryDuration > 30) errors.push('Invalid hearing or memory settings.')
  if (typeof doc.noise !== 'boolean' || typeof doc.targetMoving !== 'boolean' || typeof doc.targetRunning !== 'boolean') errors.push('Invalid target switches.')
  if (!doc.target || ![doc.target.x, doc.target.z].every(Number.isFinite) || Math.abs(doc.target.x) > doc.area / 2 || Math.abs(doc.target.z) > doc.area / 2) errors.push('Player target must be inside the study area.')
  if (!Array.isArray(doc.obstacles) || doc.obstacles.length > 6) errors.push('Obstacles must be an array of at most 6 boxes.')
  else for (const box of doc.obstacles) if (![box.x, box.z, box.width, box.depth].every(Number.isFinite) || box.width <= 0 || box.depth <= 0 || box.width > 8 || box.depth > 8) errors.push('Invalid navigation obstacle.')
  for (const state of AI_STATES) {
    if (!Array.isArray(doc.transitions?.[state])) errors.push(`Missing ${state} transitions.`)
    else for (const edge of doc.transitions[state]) if (!AI_CONDITIONS.includes(edge.when) || !AI_STATES.includes(edge.to)) errors.push(`Invalid transition from ${state}.`)
  }
  return errors
}

export function playerAt(doc: HorrorAIDocument, t: number) {
  if (!doc.targetMoving) return { x: doc.target.x, z: doc.target.z, vx: 0, vz: 0 }
  const radius = Math.max(1.8, doc.area * .32), pace = doc.targetRunning ? .7 : .3
  const angle = t * pace + doc.seed * .3
  return { x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, vx: -Math.sin(angle) * radius * pace, vz: Math.cos(angle) * radius * pace }
}
function blocked(box: AIObstacle, x: number, z: number, radius = .48) {
  return x > box.x - box.width / 2 - radius && x < box.x + box.width / 2 + radius && z > box.z - box.depth / 2 - radius && z < box.z + box.depth / 2 + radius
}
function hasLineOfSight(doc: HorrorAIDocument, x: number, z: number, target: { x: number; z: number }) {
  const dx = target.x - x, dz = target.z - z
  return !doc.obstacles.some(box => {
    let low = 0, high = 1
    for (const [origin, delta, min, max] of [[x, dx, box.x - box.width / 2, box.x + box.width / 2], [z, dz, box.z - box.depth / 2, box.z + box.depth / 2]]) {
      const enter = (min - origin) / delta, exit = (max - origin) / delta
      low = Math.max(low, Math.min(enter, exit)); high = Math.min(high, Math.max(enter, exit))
    }
    return high >= low && high > 0 && low < 1
  })
}

/** Bounded deterministic A* on an inflated occupancy grid. This is grid navigation, not a generated NavMesh. */
export function navigate(doc: HorrorAIDocument, from: { x: number; z: number }, to: { x: number; z: number }) {
  const size = Math.ceil(doc.area * 2), cell = .5, half = doc.area / 2 - .5
  if (Math.hypot(to.x - from.x, to.z - from.z) < .35) return []
  const key = (x: number, z: number) => `${x},${z}`
  const at = (x: number, z: number) => ({ x: (x - size) * cell, z: (z - size) * cell })
  const nearest = (point: { x: number; z: number }) => {
    const cx = clamp(Math.round(point.x / cell) + size, 0, size * 2), cz = clamp(Math.round(point.z / cell) + size, 0, size * 2)
    if (!doc.obstacles.some(box => blocked(box, at(cx, cz).x, at(cx, cz).z))) return { x: cx, z: cz }
    let best = { x: cx, z: cz }, distance = Infinity
    for (let x = Math.max(0, cx - 6); x <= Math.min(size * 2, cx + 6); x++) for (let z = Math.max(0, cz - 6); z <= Math.min(size * 2, cz + 6); z++) {
      const p = at(x, z), cost = Math.hypot(p.x - point.x, p.z - point.z)
      if (cost < distance && !doc.obstacles.some(box => blocked(box, p.x, p.z))) { best = { x, z }; distance = cost }
    }
    return best
  }
  const start = nearest(from), goal = nearest(to), goalKey = key(goal.x, goal.z)
  const open = new Map([[key(start.x, start.z), { x: start.x, z: start.z, g: 0, f: Math.hypot(goal.x - start.x, goal.z - start.z) }]])
  const came = new Map<string, string>(), costs = new Map([[key(start.x, start.z), 0]]), closed = new Set<string>()
  for (let budget = 0; open.size && budget < size * size * 16; budget++) {
    const current = [...open.values()].sort((a, b) => a.f - b.f || key(a.x, a.z).localeCompare(key(b.x, b.z)))[0]
    const currentKey = key(current.x, current.z)
    open.delete(currentKey); closed.add(currentKey)
    if (currentKey === goalKey) {
      const path: { x: number; z: number }[] = []
      let walk = goalKey
      while (walk !== key(start.x, start.z)) {
        const [x, z] = walk.split(',').map(Number); path.unshift(at(x, z)); walk = came.get(walk)!
      }
      if (path.length && Math.hypot(at(goal.x, goal.z).x - to.x, at(goal.x, goal.z).z - to.z) < .65 && Math.abs(to.x) < half && Math.abs(to.z) < half && !doc.obstacles.some(box => blocked(box, to.x, to.z))) path.push({ x: to.x, z: to.z })
      return path
    }
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const x = current.x + dx, z = current.z + dz, neighbour = key(x, z)
      if (x < 0 || z < 0 || x > size * 2 || z > size * 2 || closed.has(neighbour)) continue
      const p = at(x, z)
      if (doc.obstacles.some(box => blocked(box, p.x, p.z))) continue
      if (dx && dz && (doc.obstacles.some(box => blocked(box, at(current.x + dx, current.z).x, at(current.x + dx, current.z).z)) || doc.obstacles.some(box => blocked(box, at(current.x, current.z + dz).x, at(current.x, current.z + dz).z)))) continue
      const g = current.g + Math.hypot(dx, dz)
      if (g >= (costs.get(neighbour) ?? Infinity)) continue
      costs.set(neighbour, g); came.set(neighbour, currentKey)
      open.set(neighbour, { x, z, g, f: g + Math.hypot(goal.x - x, goal.z - z) })
    }
  }
  return []
}

export function initialHorrorAI(doc: HorrorAIDocument): CrowdState {
  const limit = doc.area / 2 - .6, agents: HorrorAgent[] = []
  for (let index = 0; index < doc.count; index++) {
    const angle = index / doc.count * Math.PI * 2, radius = doc.area * .22
    agents.push({
      id: `p${index + 1}`, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius, yaw: angle + Math.PI,
      vx: 0, vz: 0, distance: index * .7, engageTime: 0, engaged: false, clipId: 'idle-breathing', clipTime: index * .4,
      fall: 0, bodyY: 0, bodyVy: 0, fallVx: 0, fallVz: 0,
      state: doc.preset === 'silent-crowd' ? 'freeze' : doc.preset === 'possessed' ? 'idle' : 'wander', stateTime: 0,
      path: [], seen: false, heard: false,
    })
  }
  resolveCrowdContacts(agents, limit)
  return { t: 0, agents }
}
function sampleClip(agent: HorrorAgent) {
  const speed = Math.hypot(agent.vx, agent.vz)
  agent.engaged = false
  if (agent.state === 'stare' || agent.state === 'freeze' || agent.state === 'idle') {
    agent.clipId = 'idle-breathing'; agent.clipTime = agent.distance % 5.4
    return
  }
  if (speed < .18) { agent.clipId = 'idle-breathing'; agent.clipTime = agent.distance % 5.4 }
  else if (speed >= 1.8) { agent.clipId = CROWD_RUN_CLIP; agent.clipTime = agent.distance / 2.8 % CROWD_CLIP_DURATIONS[CROWD_RUN_CLIP] }
  else { agent.clipId = 'walk-forwards'; agent.clipTime = agent.distance / 1.15 % 1.3 }
}
export function stepHorrorAI(doc: HorrorAIDocument, current: CrowdState, dt = CROWD_DT): CrowdState {
  const t = current.t + dt, agents = current.agents as HorrorAgent[], target = playerAt(doc, t), limit = doc.area / 2 - .6
  const next = agents.map(agent => ({ ...agent, path: [...agent.path], memory: agent.memory ? { ...agent.memory } : undefined }))
  for (const agent of next) {
    const dx = target.x - agent.x, dz = target.z - agent.z, distance = Math.hypot(dx, dz)
    const seen = distance <= doc.visionRange && Math.abs(angleDelta(agent.yaw, Math.atan2(dx, dz))) <= doc.visionAngle * Math.PI / 360 && hasLineOfSight(doc, agent.x, agent.z, target)
    const heard = doc.noise && (doc.targetRunning || doc.targetMoving) && distance <= doc.hearingRange
    agent.seen = seen; agent.heard = heard
    if (seen || heard) agent.memory = { x: target.x, z: target.z, until: t + doc.memoryDuration }
    const memory = agent.memory && agent.memory.until >= t
    const conditions: Record<HorrorCondition, boolean> = {
      seen, heard, near: seen && distance < 3.4, lost: !seen && !heard, memory: !!memory,
      elapsed: agent.stateTime >= (agent.state === 'stare' ? 2.4 : agent.state === 'search' ? 5 : 3), default: agent.state !== 'suspect' || agent.stateTime >= 1.2,
    }
    const transition = doc.transitions[agent.state].find(edge => conditions[edge.when])
    if (transition && transition.to !== agent.state) { agent.state = transition.to; agent.stateTime = 0; agent.path = [] }
    else agent.stateTime += dt
    let destination: { x: number; z: number }, speed = doc.speed
    if (agent.state === 'wander') {
      destination = { x: Math.sin(t * .13 + Number(agent.id.slice(1)) * 1.9) * limit * .7, z: Math.cos(t * .11 + Number(agent.id.slice(1)) * 2.6) * limit * .7 }
      speed *= .65
    } else if (agent.state === 'search' || agent.state === 'chase' || agent.state === 'suspect') {
      destination = memory ? agent.memory! : { x: agent.x, z: agent.z }
      if (agent.state === 'chase') speed *= 1.65
      if (agent.state === 'suspect') speed *= .55
      if (agent.state === 'search') speed *= .8
      if (Math.hypot(destination.x - agent.x, destination.z - agent.z) < (agent.state === 'chase' ? 2 : 1)) destination = { x: agent.x, z: agent.z }
      // Pursuit only predicts a currently visible player, not an opponent through a wall.
      if (seen && agent.state === 'chase') destination = { x: target.x + target.vx * .18, z: target.z + target.vz * .18 }
    } else destination = { x: agent.x, z: agent.z }
    const atGoal = Math.hypot(destination.x - agent.x, destination.z - agent.z)
    if (agent.path.length && (Math.hypot(agent.path.at(-1)!.x - destination.x, agent.path.at(-1)!.z - destination.z) > 1.2 || Math.hypot(agent.path[0].x - agent.x, agent.path[0].z - agent.z) < .45)) agent.path.shift()
    if (atGoal > .2 && (!agent.path.length || Math.hypot(agent.path.at(-1)!.x - destination.x, agent.path.at(-1)!.z - destination.z) > 1.2)) agent.path = navigate(doc, agent, destination)
    while (agent.path.length && Math.hypot(agent.path[0].x - agent.x, agent.path[0].z - agent.z) < .36) agent.path.shift()
    const waypoint = agent.path[0] ?? destination
    const wx = waypoint.x - agent.x, wz = waypoint.z - agent.z, wanted = Math.hypot(wx, wz)
    const desired = atGoal < .2 ? 0 : Math.min(speed, atGoal * 1.7)
    const response = agent.state === 'stare' || agent.state === 'freeze' || agent.state === 'idle' ? 16 : 6
    agent.vx += ((wanted ? wx / wanted * desired : 0) - agent.vx) * Math.min(1, dt * response)
    agent.vz += ((wanted ? wz / wanted * desired : 0) - agent.vz) * Math.min(1, dt * response)
    agent.x = clamp(agent.x + agent.vx * dt, -limit, limit); agent.z = clamp(agent.z + agent.vz * dt, -limit, limit)
    for (const box of doc.obstacles) if (blocked(box, agent.x, agent.z, .43)) {
      const left = box.x - box.width / 2 - .43, right = box.x + box.width / 2 + .43, top = box.z - box.depth / 2 - .43, bottom = box.z + box.depth / 2 + .43
      const candidates = [{ x: left, z: agent.z, d: Math.abs(agent.x - left) }, { x: right, z: agent.z, d: Math.abs(right - agent.x) }, { x: agent.x, z: top, d: Math.abs(agent.z - top) }, { x: agent.x, z: bottom, d: Math.abs(bottom - agent.z) }].sort((a, b) => a.d - b.d)
      agent.x = candidates[0].x; agent.z = candidates[0].z; agent.path = []
    }
    const focus = seen || heard ? target : memory ? agent.memory! : waypoint
    if ((agent.state === 'stare' || agent.state === 'freeze' || agent.state === 'idle') && (seen || heard || memory)) agent.yaw += clamp(angleDelta(agent.yaw, Math.atan2(focus.x - agent.x, focus.z - agent.z)), -2.8 * dt, 2.8 * dt)
    else if (Math.hypot(agent.vx, agent.vz) > .12) agent.yaw += clamp(angleDelta(agent.yaw, Math.atan2(agent.vx, agent.vz)), -6 * dt, 6 * dt)
    agent.distance += Math.hypot(agent.vx, agent.vz) * dt
    sampleClip(agent)
  }
  resolveCrowdContacts(next, limit)
  return { t, agents: next }
}
export function simulateHorrorAI(doc: HorrorAIDocument, until: number): CrowdState {
  let state = initialHorrorAI(doc)
  const total = clamp(Number.isFinite(until) ? until : 0, 0, CROWD_DURATION)
  for (let t = 0; t < total - 1e-9; t += CROWD_DT) state = stepHorrorAI(doc, state)
  return state
}
