export type RouteActionKind = 'jump' | 'dance' | 'crouch' | 'reach' | 'idle'
export interface RoutePoint { id: string; x: number; z: number }
export interface RouteAction { id: string; pointId: string; kind: RouteActionKind; duration: number }
export interface CharacterRouteDocument {
  version: 1
  points: RoutePoint[]
  actions: RouteAction[]
  gait: 'walk' | 'run'
  speed: number
  loop: boolean
}

export const ROUTE_ACTIONS: Record<RouteActionKind, { label: string; clipId: string; duration: number }> = {
  jump: { label: 'Jump', clipId: 'jump-take-off', duration: 1.23 },
  dance: { label: 'Dance', clipId: 'action-dance', duration: 2 },
  crouch: { label: 'Crouch', clipId: 'idle-crouching', duration: 2.94 },
  reach: { label: 'Reach', clipId: 'action-interact', duration: 2 },
  idle: { label: 'Wait idle', clipId: 'idle-breathing', duration: 2 },
}
export const ROUTE_CLIP_IDS = ['walk-forwards', 'run-jog-forwards', ...Object.values(ROUTE_ACTIONS).map(action => action.clipId)]
export const DEFAULT_ROUTE: CharacterRouteDocument = {
  version: 1,
  points: [{ id: 'wp1', x: -2.4, z: 1.5 }, { id: 'wp2', x: 0, z: -1.2 }, { id: 'wp3', x: 2.4, z: 1.5 }],
  actions: [{ id: 'action1', pointId: 'wp2', kind: 'jump', duration: ROUTE_ACTIONS.jump.duration }],
  gait: 'walk', speed: 1.15, loop: false,
}

export interface RouteTravel { type: 'travel'; start: number; end: number; from: RoutePoint; to: RoutePoint; fromDistance: number; speed: number; yaw: number }
export interface RouteStop { type: 'action'; start: number; end: number; action: RouteAction; point: RoutePoint; yaw: number; toYaw?: number }
export interface PlannedRoute { length: number; duration: number; entries: (RouteTravel | RouteStop)[] }
export interface RouteSample { position: [number, number, number]; yaw: number; clipId: string; clipTime: number; entryType: 'travel' | 'action'; actionId?: string }

const yaw = (a: RoutePoint, b: RoutePoint) => Math.atan2(b.x - a.x, b.z - a.z)
// C2 easing: zero velocity and acceleration at both ends, so turns and stops never snap.
const smoothstep = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * t * (t * (t * 6 - 15) + 10) }
const blendYaw = (from: number, to: number, value: number) => {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const result = from + delta * smoothstep(value)
  return Math.atan2(Math.sin(result), Math.cos(result))
}
export function planRoute(doc: CharacterRouteDocument): PlannedRoute {
  let time = 0, length = 0
  const entries: PlannedRoute['entries'] = []
  const legs = doc.loop ? doc.points.length : doc.points.length - 1
  const heading = (a: RoutePoint, b: RoutePoint) => Math.hypot(b.x - a.x, b.z - a.z) < .00001 ? 0 : yaw(a, b)
  for (let i = 0; i < legs; i++) {
    const from = doc.points[i], to = doc.points[(i + 1) % doc.points.length]
    const metres = Math.hypot(to.x - from.x, to.z - from.z), angle = heading(from, to)
    if (i === 0) for (const action of doc.actions.filter(action => action.pointId === from.id)) {
      entries.push({ type: 'action', start: time, end: time + action.duration, action, point: from, yaw: angle, toYaw: angle }); time += action.duration
    }
    const duration = metres / doc.speed
    entries.push({ type: 'travel', start: time, end: time + duration, from, to, fromDistance: length, speed: doc.speed, yaw: angle })
    time += duration; length += metres
    const closing = doc.loop && i === legs - 1
    const nextYaw = i + 1 < legs ? heading(doc.points[i + 1], doc.points[(i + 2) % doc.points.length]) : angle
    if (!closing) for (const action of doc.actions.filter(action => action.pointId === to.id)) {
      entries.push({ type: 'action', start: time, end: time + action.duration, action, point: to, yaw: angle, toYaw: nextYaw }); time += action.duration
    }
  }
  return { length, duration: time, entries }
}

export function sampleRoute(doc: CharacterRouteDocument, time: number, clipDurations: Record<string, number>): RouteSample {
  const plan = planRoute(doc), t = Number.isFinite(time) ? Math.max(0, Math.min(time, plan.duration)) : 0
  let entryIndex = plan.entries.findIndex(candidate => t < candidate.end)
  if (entryIndex < 0) entryIndex = plan.entries.length - 1
  const entry = plan.entries[entryIndex]
  if (entry.type === 'action') {
    const definition = ROUTE_ACTIONS[entry.action.kind], progress = Math.max(0, Math.min(1, (t - entry.start) / entry.action.duration))
    return {
      position: [entry.point.x, entry.action.kind === 'jump' ? Math.sin(progress * Math.PI) * .45 : 0, entry.point.z],
      yaw: entry.toYaw === undefined ? entry.yaw : blendYaw(entry.yaw, entry.toYaw, progress), clipId: definition.clipId, clipTime: Math.min(clipDurations[definition.clipId] ?? 0, progress / entry.action.duration * (clipDurations[definition.clipId] ?? 0)),
      entryType: 'action', actionId: entry.action.id,
    }
  }
  const progress = entry.end > entry.start ? Math.max(0, Math.min(1, (t - entry.start) / (entry.end - entry.start))) : 0
  const previousEntry = plan.entries[entryIndex - 1], nextEntry = plan.entries[entryIndex + 1]
  const startsStopped = previousEntry ? previousEntry.type === 'action' : !doc.loop
  const endsStopped = nextEntry ? nextEntry.type === 'action' : !doc.loop
  const eased = startsStopped || endsStopped ? smoothstep(progress) : progress
  const distance = entry.fromDistance + eased * (entry.end - entry.start) * entry.speed, clipId = doc.gait === 'run' ? 'run-jog-forwards' : 'walk-forwards'
  // One turn per corner, centred on the waypoint and split across both legs so the
  // heading stays continuous through it instead of turning before and snapping after.
  let direction = entry.yaw
  const segmentDuration = entry.end - entry.start, align = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw))
  const previous = plan.entries[entryIndex - 1] ?? (doc.loop ? plan.entries[plan.entries.length - 1] : undefined)
  if (previous && previous !== entry) {
    const fromYaw = previous.type === 'action' ? previous.toYaw ?? previous.yaw : previous.yaw
    const delta = Math.abs(align(entry.yaw - fromYaw))
    // Rate-limited turn window, shared by both legs around the corner. Short legs cap it.
    const half = previous.type === 'travel' ? Math.min(.9375 * delta / 4.2, (previous.end - previous.start) / 4, segmentDuration / 4) : .2
    if (delta > 1e-4 && half > 0 && t < entry.start + half) direction = blendYaw(fromYaw, entry.yaw, .5 + .5 * (t - entry.start) / half)
  }
  const next = plan.entries[entryIndex + 1] ?? (doc.loop ? plan.entries[0] : undefined)
  if (next && next !== entry) {
    const delta = Math.abs(align(next.yaw - entry.yaw))
    const half = next.type === 'travel' ? Math.min(.9375 * delta / 4.2, (next.end - next.start) / 4, segmentDuration / 4) : .2
    if (delta > 1e-4 && half > 0 && t > entry.end - half) direction = blendYaw(entry.yaw, next.yaw, .5 * (t - (entry.end - half)) / half)
  }
  return {
    position: [entry.from.x + (entry.to.x - entry.from.x) * eased, 0, entry.from.z + (entry.to.z - entry.from.z) * eased],
    yaw: direction, clipId, clipTime: distance / (doc.gait === 'run' ? 2.8 : 1.15) % (clipDurations[clipId] ?? 1), entryType: 'travel', fromDistance: entry.fromDistance,
  } as RouteSample
}

export function routeDynamics(doc: CharacterRouteDocument, time: number, clipDurations: Record<string, number>) {
  const plan = planRoute(doc), h = .12
  const at = (value: number) => sampleRoute(doc, doc.loop && plan.duration > 0 ? ((value % plan.duration) + plan.duration) % plan.duration : value, clipDurations)
  const back = at(time - h), mid = at(time), ahead = at(time + h)
  const step = (a: RouteSample, b: RouteSample) => (b.position[0] - a.position[0]) * Math.sin(mid.yaw) + (b.position[2] - a.position[2]) * Math.cos(mid.yaw)
  const speed = step(back, ahead) / (2 * h)
  const accel = (step(mid, ahead) - step(back, mid)) / (h * h)
  const yawRate = Math.atan2(Math.sin(ahead.yaw - back.yaw), Math.cos(ahead.yaw - back.yaw)) / (2 * h)
  return { speed, accel, yawRate }
}

export function pointDistance(doc: CharacterRouteDocument, pointId: string) {
  let distance = 0
  const legs = doc.loop ? doc.points.length : doc.points.length - 1
  for (let i = 0; i < doc.points.length; i++) {
    const point = doc.points[i]
    if (point.id === pointId) return distance
    if (i < legs) { const next = doc.points[(i + 1) % doc.points.length]; distance += Math.hypot(next.x - point.x, next.z - point.z) }
  }
  return 0
}

export function validRoute(value: unknown): string[] {
  const doc = value as CharacterRouteDocument
  const errors: string[] = [], object = (x: unknown) => typeof x === 'object' && x !== null && !Array.isArray(x), finite = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
  if (!object(doc) || doc.version !== 1 || !Array.isArray(doc.points) || !Array.isArray(doc.actions)) return ['Invalid route document.']
  if (doc.points.length < 2 || doc.points.length > 16) errors.push('Route needs 2–16 waypoints.')
  if (doc.actions.length > 24) errors.push('Route supports at most 24 actions.')
  if (!['walk', 'run'].includes(doc.gait)) errors.push('Invalid gait.')
  if (!finite(doc.speed) || doc.speed < .3 || doc.speed > 3) errors.push('Speed must be 0.3–3 m/s.')
  if (typeof doc.loop !== 'boolean') errors.push('Loop must be true or false.')
  const ids = new Set<string>()
  for (const point of doc.points ?? []) {
    if (!object(point) || typeof point.id !== 'string' || !/^[\w-]{1,40}$/.test(point.id) || ids.has(point.id)) { errors.push('Waypoint ids must be unique and safe.'); continue }
    ids.add(point.id)
    if (!finite(point.x) || !finite(point.z) || Math.abs(point.x) > 5 || Math.abs(point.z) > 5) errors.push('Waypoints must stay inside the 10 × 10 m land area.')
  }
  const actions = new Set<string>()
  for (const action of doc.actions ?? []) {
    if (!object(action) || typeof action.id !== 'string' || !/^[\w-]{1,40}$/.test(action.id) || actions.has(action.id)) { errors.push('Action ids must be unique and safe.'); continue }
    actions.add(action.id)
    if (typeof action.pointId !== 'string' || !ids.has(action.pointId)) errors.push('Action must belong to an existing waypoint.')
    if (!Object.hasOwn(ROUTE_ACTIONS, action.kind)) errors.push('Unknown action.')
    if (!finite(action.duration) || action.duration < .1 || action.duration > 12) errors.push('Action duration must be 0.1–12 seconds.')
  }
  if (!errors.length && planRoute(doc).length < .01) errors.push('Route needs a non-zero walking segment.')
  if (!errors.length && planRoute(doc).duration > 120) errors.push('Route must be at most 120 seconds.')
  return errors
}
