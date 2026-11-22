export type CrowdMode = 'wander' | 'flock' | 'follow' | 'chase' | 'flee' | 'rendezvous' | 'formation'
export interface CrowdDocument {
  version: 1
  mode: CrowdMode
  count: number
  seed: number
  speed: number
  area: number
}
export interface CrowdAgent {
  id: string
  x: number
  z: number
  yaw: number
  vx: number
  vz: number
  distance: number
  engageTime: number
  engaged: boolean
  clipId: string
  clipTime: number
  /** Seconds in the impact cycle; negative is a recovery cooldown. */
  fall: number
  bodyY: number
  bodyVy: number
  fallVx: number
  fallVz: number
}
export interface CrowdState { t: number; agents: CrowdAgent[] }

export const CROWD_MODES: readonly CrowdMode[] = ['wander', 'flock', 'follow', 'chase', 'flee', 'rendezvous', 'formation']
export const CROWD_DT = 1 / 30
export const CROWD_DURATION = 60
export const CROWD_RUN_CLIP = 'run-sprint'
export const CROWD_CLIP_IDS = ['walk-forwards', CROWD_RUN_CLIP, 'idle-breathing', 'action-interact'] as const
export const CROWD_CLIP_DURATIONS: Record<string, number> = { 'walk-forwards': 1.3, [CROWD_RUN_CLIP]: .6333333253860474, 'idle-breathing': 5.4, 'action-interact': 2 }
export const DEFAULT_CROWD: CrowdDocument = { version: 1, mode: 'wander', count: 6, seed: 7, speed: 1.15, area: 10 }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const angleDelta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const random = (seed: number) => {
  let value = seed * 1831565813 + 0x6d2b79f5
  return () => {
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function validCrowd(value: unknown): string[] {
  const doc = value as CrowdDocument
  const errors: string[] = []
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) return ['Invalid crowd document.']
  if (doc.version !== 1) errors.push('Crowd document must be version 1.')
  if (!CROWD_MODES.includes(doc.mode)) errors.push('Unknown crowd behaviour.')
  if (!Number.isInteger(doc.count) || doc.count < 2 || doc.count > 12) errors.push('Crowd size must be 2–12 people.')
  if (!Number.isFinite(doc.seed)) errors.push('Seed must be a number.')
  if (!Number.isFinite(doc.speed) || doc.speed < .3 || doc.speed > 3) errors.push('Speed must be 0.3–3 m/s.')
  if (!Number.isFinite(doc.area) || doc.area < 6 || doc.area > 16) errors.push('Area must be 6–16 m.')
  return errors
}

export function initialCrowd(doc: CrowdDocument, clipDurations: Record<string, number> = CROWD_CLIP_DURATIONS): CrowdState {
  const next = random(Math.floor(doc.seed)), agents: CrowdAgent[] = []
  const grouped = doc.mode === 'chase' || doc.mode === 'flee' || doc.mode === 'rendezvous' || doc.mode === 'follow' || doc.mode === 'formation'
  for (let index = 0; index < doc.count; index++) {
    const angle = index / doc.count * Math.PI * 2 + next() * .4, radius = doc.area * (.18 + next() * .22)
    const atCentre = grouped && index === 0
    agents.push({
      id: `p${index + 1}`, x: atCentre ? 0 : Math.cos(angle) * radius, z: atCentre ? 0 : Math.sin(angle) * radius,
      yaw: atCentre ? 0 : angle + Math.PI, vx: 0, vz: 0, distance: next() * 4, engageTime: 0, engaged: false,
      clipId: 'idle-breathing', clipTime: 0, fall: 0, bodyY: 0, bodyVy: 0, fallVx: 0, fallVz: 0,
    })
  }
  const state = { t: 0, agents }
  resolveCrowdContacts(agents, doc.area / 2 - .4)
  return sampleClip(state, clipDurations)
}

function sampleClip(state: CrowdState, clipDurations: Record<string, number>): CrowdState {
  for (const agent of state.agents) {
    const speed = Math.hypot(agent.vx, agent.vz)
    if (agent.fall > 0) {
      agent.clipId = 'idle-breathing'
      agent.clipTime = state.t % (clipDurations['idle-breathing'] ?? 5.4)
    } else if (agent.engaged) {
      agent.clipId = 'action-interact'
      agent.clipTime = agent.engageTime % (clipDurations['action-interact'] ?? 2)
    } else if (speed < .18) {
      agent.clipId = 'idle-breathing'
      agent.clipTime = agent.distance % (clipDurations['idle-breathing'] ?? 5.4)
    } else if (speed >= 1.8) {
      agent.clipId = CROWD_RUN_CLIP
      agent.clipTime = agent.distance / 2.8 % (clipDurations[CROWD_RUN_CLIP] ?? .633)
    } else {
      agent.clipId = 'walk-forwards'
      agent.clipTime = agent.distance / 1.15 % (clipDurations['walk-forwards'] ?? 1.3)
    }
  }
  return state
}

const CROWD_RADIUS = .42
const CROWD_GRAVITY = 9.81

function constrainToArea(agent: CrowdAgent, limit: number) {
  const distance = Math.hypot(agent.x, agent.z)
  if (distance <= limit || distance < 1e-6) return
  const nx = agent.x / distance, nz = agent.z / distance
  agent.x = nx * limit; agent.z = nz * limit
  const outward = agent.vx * nx + agent.vz * nz
  if (outward > 0) { agent.vx -= nx * outward; agent.vz -= nz * outward }
}

/** Same-mass contact impulse with non-penetration projection; no tunnelling through bodies. */
export function resolveCrowdContacts(agents: CrowdAgent[], limit: number) {
  for (let pass = 0; pass < 24; pass++) {
    for (let a = 0; a < agents.length; a++) for (let b = a + 1; b < agents.length; b++) {
      const first = agents[a], second = agents[b]
      let dx = second.x - first.x, dz = second.z - first.z
      let distance = Math.hypot(dx, dz)
      const overlap = CROWD_RADIUS * 2 - distance
      if (overlap <= 0) continue
      if (distance < 1e-5) { dx = Math.cos((a + 1) * 2.4 + b); dz = Math.sin((a + 1) * 2.4 + b); distance = 1 }
      const nx = dx / distance, nz = dz / distance, push = overlap * .5
      first.x -= nx * push; first.z -= nz * push
      second.x += nx * push; second.z += nz * push
      constrainToArea(first, limit); constrainToArea(second, limit)
      const closing = (second.vx - first.vx) * nx + (second.vz - first.vz) * nz
      if (closing < 0) {
        first.vx += nx * closing * .5; first.vz += nz * closing * .5
        second.vx -= nx * closing * .5; second.vz -= nz * closing * .5
      }
    }
  }
}

export function stepCrowd(doc: CrowdDocument, state: CrowdState, dt = CROWD_DT, clipDurations: Record<string, number> = CROWD_CLIP_DURATIONS): CrowdState {
  const t = state.t + dt, agents = state.agents, leader = agents[0], limit = doc.area / 2 - .4
  const inner = Math.max(1, limit - 1.4)
  const maxSpeed = doc.speed * (doc.mode === 'chase' || doc.mode === 'flee' ? 2.4 : 1.05)
  const goal = (index: number, scale = 1) => ({
    x: Math.sin(t * .12 + index * 2.399 + doc.seed) * inner * scale,
    z: Math.cos(t * .09 + index * 1.37 + doc.seed * .7) * inner * scale,
  })
  const next: CrowdAgent[] = agents.map(agent => ({ ...agent }))
  for (let index = 0; index < next.length; index++) {
    const agent = next[index]
    if (agent.fall !== 0) {
      if (agent.fall < 0) agent.fall = Math.min(0, agent.fall + dt)
      else {
        agent.fall += dt
        agent.bodyVy -= CROWD_GRAVITY * dt
        agent.bodyY += agent.bodyVy * dt
        if (agent.bodyY <= 0) {
          agent.bodyY = 0
          agent.bodyVy = Math.abs(agent.bodyVy) > .45 ? -agent.bodyVy * .24 : 0
        }
        agent.x += agent.fallVx * dt; agent.z += agent.fallVz * dt
        constrainToArea(agent, limit)
        const drag = Math.exp(-3 * dt)
        agent.fallVx *= drag; agent.fallVz *= drag
        agent.vx = 0; agent.vz = 0
        if (agent.fall >= 3.2) agent.fall = -2
      }
      continue
    }
    const pace = .82 + (Math.sin(index * 12.9898 + doc.seed * 78.233) * .5 + .5) * .36
    // In a chase the runner is slightly slower, so the pursuit can actually land.
    const role = doc.mode === 'chase' ? (index === 0 ? .86 : 1.08) : 1
    const grabbed = doc.mode === 'chase' && index === 0 && agents.slice(1).some(other => other.engaged)
    const cruise = maxSpeed * pace * role * (grabbed ? .45 : 1)
    let targetX = agent.x, targetZ = agent.z, stop = false
    if (doc.mode === 'wander') {
      const aim = goal(index)
      targetX = aim.x; targetZ = aim.z
    } else if (doc.mode === 'flock') {
      let centerX = 0, centerZ = 0, alignX = 0, alignZ = 0, separateX = 0, separateZ = 0, near = 0
      for (const other of next) {
        if (other === agent) continue
        const dx = other.x - agent.x, dz = other.z - agent.z, distance = Math.hypot(dx, dz)
        if (distance < 4) { centerX += other.x; centerZ += other.z; alignX += other.vx; alignZ += other.vz; near++ }
        if (distance < 1.3 && distance > 1e-5) { separateX -= dx / distance * (1.3 - distance); separateZ -= dz / distance * (1.3 - distance) }
      }
      const drift = goal(index, .8)
      if (near) {
        targetX = drift.x + (centerX / near - agent.x) * .25 + alignX / near * .3 + separateX * 2.6
        targetZ = drift.z + (centerZ / near - agent.z) * .25 + alignZ / near * .3 + separateZ * 2.6
      } else {
        targetX = drift.x; targetZ = drift.z
      }
    } else if (doc.mode === 'follow') {
      const gap = 1.15 + index * .55, heading = leader.yaw
      targetX = leader.x - Math.sin(heading) * gap; targetZ = leader.z - Math.cos(heading) * gap
      if (Math.hypot(targetX - agent.x, targetZ - agent.z) < .35) stop = true
    } else if (doc.mode === 'formation') {
      const slot = index - (next.length - 1) / 2, heading = leader.yaw
      targetX = leader.x + Math.cos(heading) * slot * .95 - Math.sin(heading) * .8
      targetZ = leader.z - Math.sin(heading) * slot * .95 - Math.cos(heading) * .8
      if (Math.hypot(targetX - agent.x, targetZ - agent.z) < .28) stop = true
    } else if (doc.mode === 'chase') {
      const chasers = next.slice(1)
      if (index === 0) {
        let threatX = 0, threatZ = 0
        for (const chaser of chasers) { threatX += chaser.x - agent.x; threatZ += chaser.z - agent.z }
        const distance = Math.hypot(threatX, threatZ) || 1
        targetX = agent.x + threatX / distance * 4 + threatZ / distance * 1.4
        targetZ = agent.z + threatZ / distance * 4 - threatX / distance * 1.4
      } else {
        const dx = leader.x - agent.x, dz = leader.z - agent.z, distance = Math.hypot(dx, dz)
        if (distance < .95) {
          stop = true
          if (!agents[index].engaged && next[0].fall === 0) {
            const speed = Math.hypot(agents[index].vx, agents[index].vz) || 1
            next[0].fall = .001
            next[0].bodyVy = 2.1
            next[0].fallVx = agents[index].vx / speed * 2.6
            next[0].fallVz = agents[index].vz / speed * 2.6
          }
          agent.engaged = true
        } else {
          agent.engaged = false
          targetX = leader.x + Math.sin(agent.yaw) * .2; targetZ = leader.z + Math.cos(agent.yaw) * .2
        }
      }
    } else if (doc.mode === 'flee') {
      if (index === 0) {
        const aim = goal(0)
        targetX = aim.x; targetZ = aim.z
      } else {
        const dx = agent.x - leader.x, dz = agent.z - leader.z, distance = Math.hypot(dx, dz) || 1
        targetX = agent.x + dx / distance * 4 + dz / distance * 1.4
        targetZ = agent.z + dz / distance * 4 - dx / distance * 1.4
      }
    } else if (doc.mode === 'rendezvous') {
      if (index === 0) {
        const aim = goal(0, .45)
        targetX = aim.x; targetZ = aim.z
      } else {
        const dx = leader.x - agent.x, dz = leader.z - agent.z, distance = Math.hypot(dx, dz)
        const spread = .75 + (index % 3) * .28
        if (distance < spread) {
          stop = true
          agent.engaged = true
          targetX = leader.x; targetZ = leader.z
        } else {
          agent.engaged = false
          targetX = leader.x; targetZ = leader.z
        }
      }
    }
    if (index === 0 && doc.mode !== 'wander' && doc.mode !== 'flee' && doc.mode !== 'rendezvous' && doc.mode !== 'flock') {
      const aim = goal(0)
      targetX = aim.x; targetZ = aim.z; stop = false
    }
    let targetVx = 0, targetVz = 0
    const wanted = Math.hypot(targetX - agent.x, targetZ - agent.z)
    if (!stop && wanted > .05) {
      const speed = clamp(wanted * 1.6, 0, cruise)
      targetVx = (targetX - agent.x) / wanted * speed
      targetVz = (targetZ - agent.z) / wanted * speed
      // Wall slide: while a wall blocks the goal, run along it and keep that direction.
      const contact = .18
      const blockedX = (agent.x >= limit - contact && targetVx > 0) || (agent.x <= -limit + contact && targetVx < 0)
      const blockedZ = (agent.z >= limit - contact && targetVz > 0) || (agent.z <= -limit + contact && targetVz < 0)
      if (blockedX || blockedZ) {
        const alongZ = blockedX && !blockedZ ? true : blockedZ && !blockedX ? false : Math.abs(agent.x) >= Math.abs(agent.z)
        const current = alongZ ? agent.vz : agent.vx
        const preferred = alongZ ? targetVz : targetVx
        let way = Math.abs(current) > .3 ? Math.sign(current) : Math.abs(preferred) > .05 ? Math.sign(preferred) : 1
        const wallAhead = alongZ
          ? (way > 0 && agent.z >= limit - contact) || (way < 0 && agent.z <= -limit + contact)
          : (way > 0 && agent.x >= limit - contact) || (way < 0 && agent.x <= -limit + contact)
        if (wallAhead) way = -way
        if (alongZ) { targetVx = 0; targetVz = way * speed * .9 }
        else { targetVz = 0; targetVx = way * speed * .9 }
      }
    }
    const steer = clamp(dt * 7, 0, 1)
    agent.vx += (targetVx - agent.vx) * steer
    agent.vz += (targetVz - agent.vz) * steer
    const speed = Math.hypot(agent.vx, agent.vz)
    if (speed > cruise) { agent.vx *= cruise / speed; agent.vz *= cruise / speed }
    agent.x += agent.vx * dt; agent.z += agent.vz * dt
    constrainToArea(agent, limit)
    if (speed > .12) agent.yaw += clamp(angleDelta(agent.yaw, Math.atan2(agent.vx, agent.vz)), -6 * dt, 6 * dt)
    else if (stop) agent.yaw += clamp(angleDelta(agent.yaw, Math.atan2(targetX - agent.x, targetZ - agent.z)), -4 * dt, 4 * dt)
    if (agent.engaged && !stop) agent.engaged = false
    if (agent.engaged) agent.engageTime += dt
    agent.distance += speed * dt
  }
  resolveCrowdContacts(next, limit)
  return sampleClip({ t, agents: next }, clipDurations)
}

export function interpolateCrowd(previous: CrowdState, current: CrowdState, time: number, obstacles: { x: number; z: number; width: number; depth: number }[] = []): CrowdState {
  const alpha = time > previous.t && time < current.t && current.t > previous.t ? (time - previous.t) / (current.t - previous.t) : 0
  if (alpha === 0) return current
  const agents = current.agents.map((agent, index) => {
    const before = previous.agents[index]
    if (!before || before.id !== agent.id) return { ...agent }
    const lerp = (a: number, b: number) => a + (b - a) * alpha
    const next = { ...agent,
      x: lerp(before.x, agent.x), z: lerp(before.z, agent.z),
      yaw: before.yaw + angleDelta(before.yaw, agent.yaw) * alpha,
      distance: lerp(before.distance, agent.distance),
      bodyY: lerp(before.bodyY, agent.bodyY),
      fall: before.fall > 0 && agent.fall > 0 ? lerp(before.fall, agent.fall) : agent.fall,
    }
    if (agent.clipId === before.clipId) {
      const duration = CROWD_CLIP_DURATIONS[agent.clipId] ?? 1
      next.clipTime = (before.clipTime + (agent.clipTime - before.clipTime + duration) * alpha) % duration
    }
    if (obstacles.some(box => Math.abs(next.x - box.x) < box.width / 2 + .43 && Math.abs(next.z - box.z) < box.depth / 2 + .43)) { next.x = before.x; next.z = before.z }
    return next
  })
  return { t: time, agents }
}

export function simulateCrowd(doc: CrowdDocument, until: number, clipDurations: Record<string, number> = CROWD_CLIP_DURATIONS): CrowdState {
  const total = clamp(Number.isFinite(until) ? until : 0, 0, CROWD_DURATION)
  let state = initialCrowd(doc, clipDurations)
  for (let t = 0; t < total - 1e-9; t += CROWD_DT) state = stepCrowd(doc, state, CROWD_DT, clipDurations)
  return state
}
