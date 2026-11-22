import * as THREE from 'three'
import type { Vec3 } from './types.ts'
import type { CharacterAnchor, CharacterSequence, CharacterShot } from './characterChoreography.ts'

const actors = new Map<string, THREE.Object3D>()
export function registerCharacterActor(id: string, root: THREE.Object3D) {
  actors.set(id, root)
  return () => { if (actors.get(id) === root) actors.delete(id) }
}
export const characterActorIds = () => [...actors.keys()].sort()
const clamp = THREE.MathUtils.clamp, rad = THREE.MathUtils.degToRad
const smooth = (u: number) => u * u * (3 - 2 * u)
const ease = (u: number, name: CharacterShot['ease']) => name === 'linear' ? u : name === 'pulse' ? Math.sin(u * Math.PI) : name === 'out' ? 1 - (1 - u) ** 3 : smooth(u)

export interface CharacterRuntime {
  active: boolean
  shotIndex: number
  /** Owning scene-clock time; diagnostics only, never a second clock. */
  time: number
  position: THREE.Vector3
  target: THREE.Vector3
  focusPoint: THREE.Vector3
  fov: number
  roll: number
  focusEnabled: boolean
  focusRange: number
  aperture: number
  flash: number
  eyeLight?: number
  warning?: string
}
export const characterRuntime: CharacterRuntime = {
  active: false, shotIndex: -1, time: 0, position: new THREE.Vector3(), target: new THREE.Vector3(), focusPoint: new THREE.Vector3(),
  fov: 34, roll: 0, focusEnabled: false, focusRange: .8, aperture: 2.8, flash: 0,
}
// Read-only live diagnostics for the same Vite module instance used by the renderer.
if (import.meta.env?.DEV) Object.assign(window, { characterCamera: { runtime: characterRuntime, actorIds: characterActorIds } })
let focusVersion = 0
const focusListeners = new Set<() => void>()
function notifyFocus(active: boolean) {
  if (active === characterRuntime.focusEnabled) return
  characterRuntime.focusEnabled = active; focusVersion++
  focusListeners.forEach(listener => listener())
}
export const subscribeCharacterFocus = (listener: () => void) => { focusListeners.add(listener); return () => { focusListeners.delete(listener) } }
export const characterFocusVersion = () => focusVersion
const target = new THREE.Vector3(), position = new THREE.Vector3(), forward = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), focusPoint = new THREE.Vector3(), previousFocus = new THREE.Vector3()
const facing = new THREE.Quaternion(), scale = new THREE.Vector3()

/** Semantic anchors live under the actor hierarchy, so height, gait and head turns propagate. */
export function characterAnchor(actor: THREE.Object3D, anchor: CharacterAnchor, out: THREE.Vector3, point?: Vec3) {
  if (anchor === 'point') return Array.isArray(point) && point.length === 3 ? out.set(...point) : undefined
  const node = actor.getObjectByName(`${actor.name}:anchor:${anchor}`)
  return node ? node.getWorldPosition(out) : undefined
}
function sampleStaticShot(shot: CharacterShot, u: number, aspect: number, previous?: CharacterShot) {
  const actor = actors.get(shot.lookActor ?? currentActor)
  const rigOwner = actors.get(currentActor) ?? actor
  if (!actor || !rigOwner) return
  const aimAnchor = shot.lookAnchor ?? shot.anchor
  if (!characterAnchor(actor, aimAnchor, target, shot.point)) return
  rigOwner.getWorldQuaternion(facing); rigOwner.getWorldScale(scale)
  const heightScale = Math.max(.25, scale.y)
  target.y += shot.heightOffset * heightScale
  target.y += shot.heightOffset * heightScale
  const angleBase = rad(shot.yaw), baseElevation = rad(shot.elevation)
  const progress = clamp(u / Math.max(.1, shot.duration), 0, 1)
  const fraction = ease(progress, shot.ease)
  let distance = shot.distance * heightScale, yaw = angleBase, elevation = baseElevation, pedestal = 0, track = 0, lookYaw = 0
  let lensBlend = aspect < .85 ? shot.fovPortrait ?? shot.fov * 1.35 : shot.fov
  let lookPitch = 0
  const at = progress * shot.duration
  if (shot.motion === 'push') distance -= shot.amount * heightScale * fraction
  else if (shot.motion === 'pull') distance += shot.amount * heightScale * fraction
  else if (shot.motion === 'orbit') yaw += rad(shot.amount * fraction)
  else if (shot.motion === 'dolly-zoom') {
    const endD = Math.max(.08, distance * heightScale * shot.amount)
    const d = distance * heightScale
    distance = THREE.MathUtils.lerp(d, endD, fraction)
    lensBlend = radToDeg(2 * Math.atan(Math.tan(rad(lensBlend) / 2) * d / Math.max(.08, distance)))
  } else if (shot.motion === 'pedestal') pedestal = shot.amount * heightScale * fraction
  else if (shot.motion === 'tilt') lookPitch = rad(shot.amount * fraction)
  else if (shot.motion === 'pan') lookYaw = rad(shot.amount * fraction)
  else if (shot.motion === 'track') track = shot.amount * heightScale * fraction
  else if (shot.motion === 'handheld') {
    const phase = at * 7.1 + shot.id.length
    track += Math.sin(phase * 1.83) * shot.amount
    pedestal += Math.sin(phase * 2.37 + 1.2) * shot.amount * .65
  } else if (shot.motion === 'whip') lookYaw = rad(shot.amount * Math.sin(Math.min(1, progress / .2) * Math.PI))
  const transition = shot.transition
  if (transition === 'smash') distance *= 1 - .06 * Math.sin(Math.min(1, progress / .14) * Math.PI)
  if (transition === 'whip') lookYaw += rad(68 * Math.sin(Math.min(1, progress / .18) * Math.PI))
  if (transition === 'zoom' && previous) lensBlend = THREE.MathUtils.lerp(aspect < .85 ? previous.fovPortrait ?? previous.fov * 1.35 : previous.fov, lensBlend, smooth(Math.min(1, progress / .18)))
  const dollyDistance = clamp(distance, .08, 35)
  forward.set(Math.sin(yaw) * Math.cos(elevation), Math.sin(elevation), Math.cos(yaw) * Math.cos(elevation)).applyQuaternion(facing).normalize()
  right.set(1, 0, 0).applyQuaternion(facing).normalize()
  position.copy(target).addScaledVector(forward, dollyDistance).addScaledVector(right, track)
  target.addScaledVector(right, Math.tan(lookYaw) * dollyDistance)
  if (shot.motion === 'tilt') target.y += Math.tan(lookPitch) * dollyDistance
  position.y = Math.max(.075, position.y + pedestal)
  characterRuntime.position.copy(position)
  up.set(0, 1, 0)
  characterRuntime.target.copy(target).addScaledVector(right, shot.screenX * dollyDistance * Math.tan(rad(lensBlend) / 2) / aspect)
  characterRuntime.target.y += shot.screenY * dollyDistance * Math.tan(rad(lensBlend) / 2)
  characterRuntime.fov = clamp(lensBlend, 8, 110)
  characterRuntime.roll = rad(THREE.MathUtils.lerp(shot.roll, shot.rollTo, fraction))
  focusPoint.copy(target)
  if (shot.transition === 'focus' && previous) {
    const previousActor = actors.get(previous.lookActor ?? currentActor) ?? actor
    if (characterAnchor(previousActor, previous.lookAnchor ?? previous.anchor, previousFocus, previous.point)) focusPoint.lerpVectors(previousFocus, target, smooth(Math.min(1, u / .55)))
  }
  characterRuntime.focusPoint.copy(focusPoint)
  characterRuntime.focusRange = shot.focusRange
  characterRuntime.aperture = shot.aperture
  characterRuntime.flash = shot.transition === 'flash' ? .18 * Math.sin(Math.min(1, progress / .18) * Math.PI) : 0
  characterRuntime.eyeLight = shot.transition === 'silhouette' ? 0 : shot.eyeLight
  return true
}

let currentActor = ''
const radToDeg = THREE.MathUtils.radToDeg
export function applyCharacterCamera(sequence: CharacterSequence | undefined, time: number, aspect: number): boolean {
  notifyFocus(false)
  characterRuntime.time = time
  characterRuntime.active = false; characterRuntime.shotIndex = -1; characterRuntime.flash = 0; characterRuntime.eyeLight = undefined; characterRuntime.warning = undefined
  if (!sequence?.enabled || !sequence.shots.length) return false
  // Fixed-step preview seeks can land fractions of a microsecond before a cut.
  const index = sequence.shots.findIndex(shot => time >= shot.at - 0.000001 && time < shot.at + shot.duration - 0.000001)
  if (index < 0) return false
  const shot = sequence.shots[index]
  currentActor = sequence.actor
  const valid = sampleStaticShot(shot, time - shot.at, aspect, sequence.shots[index - 1])
  if (!valid) { characterRuntime.warning = `Actor or anchor unavailable: ${sequence.actor} / ${shot.anchor}`; return false }
  characterRuntime.active = true; characterRuntime.shotIndex = index
  notifyFocus(shot.focus || shot.transition === 'focus')
  return true
}

/** World-space focus target for the installed postprocessing effect. */
export function characterFocusDistance(cameraPosition: THREE.Vector3) {
  return cameraPosition.distanceTo(characterRuntime.focusPoint)
}
