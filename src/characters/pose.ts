import * as THREE from 'three'
import type { CharacterClip, IKTarget, PositionKey, RotationKey, ScalarKey } from './types.ts'
import { FOOT_ANKLE_HEIGHT } from './types.ts'
import type { CharacterRig } from './rig.ts'

export function samplePositionKeys(keys: PositionKey[] | undefined, time: number, out: THREE.Vector3): boolean {
  if (!keys?.length) return false
  let low = 0, high = keys.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (keys[middle].t <= time) low = middle
    else high = middle - 1
  }
  const a = keys[low], b = keys[low + 1] ?? a
  out.set(...a.v)
  if (a !== b) out.lerp(new THREE.Vector3(...b.v), THREE.MathUtils.clamp((time - a.t) / (b.t - a.t), 0, 1))
  return true
}

export function sampleRotationKeys(keys: RotationKey[] | undefined, time: number, out: THREE.Quaternion): boolean {
  if (!keys?.length) return false
  let low = 0, high = keys.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (keys[middle].t <= time) low = middle
    else high = middle - 1
  }
  const a = keys[low], b = keys[low + 1] ?? a
  out.set(...a.q)
  if (a !== b) out.slerp(new THREE.Quaternion(...b.q), THREE.MathUtils.clamp((time - a.t) / (b.t - a.t), 0, 1))
  return true
}

export function sampleScalarKeys(keys: ScalarKey[] | undefined, time: number): number | undefined {
  if (!keys?.length) return undefined
  let low = 0, high = keys.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (keys[middle].t <= time) low = middle
    else high = middle - 1
  }
  const a = keys[low], b = keys[low + 1] ?? a
  if (a === b) return a.v
  return THREE.MathUtils.lerp(a.v, b.v, THREE.MathUtils.clamp((time - a.t) / (b.t - a.t), 0, 1))
}

/** Analytic solve in the target's parent space. Used by the editor and offline authored clips. */
export function solveTwoBone(root: THREE.Bone, joint: THREE.Bone, tip: THREE.Bone, target: THREE.Vector3, pole: THREE.Vector3) {
  root.updateWorldMatrix(true, false)
  const start = root.getWorldPosition(new THREE.Vector3())
  const toTarget = target.clone().sub(start)
  if (toTarget.lengthSq() < 1e-8) toTarget.set(0, -0.001, 0)
  const boneScale = root.getWorldScale(new THREE.Vector3()).y
  const a = joint.position.length() * boneScale, b = tip.position.length() * boneScale
  const chainLength = a + b
  if (toTarget.length() > chainLength - 1e-5) toTarget.setLength(chainLength - 1e-5)
  const direction = toTarget.clone().normalize()
  const distance = threeClamp(toTarget.length(), 0.0001, chainLength - 0.00001)
  const bend = pole.clone().sub(start).addScaledVector(direction, -pole.clone().sub(start).dot(direction))
  if (bend.lengthSq() < 1e-8) bend.set(0, 0, 1).addScaledVector(direction, -direction.z)
  if (bend.lengthSq() < 1e-8) bend.set(1, 0, 0).addScaledVector(direction, -direction.x)
  bend.normalize()
  const angle = Math.acos(threeClamp((a * a + distance * distance - b * b) / (2 * a * distance), -1, 1))
  const upperDirection = direction.clone().multiplyScalar(Math.cos(angle)).addScaledVector(bend, Math.sin(angle)).normalize()
  const rest = joint.position.clone().normalize()
  root.quaternion.copy(root.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()
    .multiply(new THREE.Quaternion().setFromUnitVectors(rest, upperDirection))).normalize()
  root.updateWorldMatrix(false, false)
  const middle = root.localToWorld(joint.position.clone())
  const lowerDirection = target.clone().sub(middle).normalize()
  joint.quaternion.copy(root.getWorldQuaternion(new THREE.Quaternion()).invert()
    .multiply(new THREE.Quaternion().setFromUnitVectors(tip.position.clone().normalize(), lowerDirection))).normalize()
}

const threeClamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function fitPoseCamera(rig: CharacterRig, camera: THREE.PerspectiveCamera) {
  rig.group.updateMatrixWorld(true)
  rig.skinned.computeBoundingBox()
  const box = rig.skinned.boundingBox.clone().applyMatrix4(rig.skinned.matrixWorld)
  const target = box.getCenter(new THREE.Vector3()), half = THREE.MathUtils.degToRad(camera.fov / 2)
  const aperture = Math.atan(Math.tan(half) * Math.min(1, camera.aspect))
  const distance = Math.max(.7, box.getSize(new THREE.Vector3()).length() * .7) / Math.sin(aperture)
  const position = target.clone().add(new THREE.Vector3(2.4, .48, 3.2).normalize().multiplyScalar(distance))
  return { position, target }
}

export function sampleIKTarget(clip: CharacterClip, target: IKTarget, time: number): THREE.Vector3 | undefined {
  const value = new THREE.Vector3()
  if (samplePositionKeys(clip.targets[target], time, value)) return value
  const fallback = clip.motion.reach?.[target]
  return fallback ? value.set(...fallback) : undefined
}

const labels: Record<string, string> = {
  root: 'Body root', hips: 'Hips', spine: 'Lower spine', chest: 'Chest', neck: 'Neck', head: 'Head',
  leftShoulder: 'Left upper arm', leftElbow: 'Left elbow', leftWrist: 'Left wrist',
  rightShoulder: 'Right upper arm', rightElbow: 'Right elbow', rightWrist: 'Right wrist',
  leftHip: 'Left thigh', leftKnee: 'Left knee', leftAnkle: 'Left foot',
  rightHip: 'Right thigh', rightKnee: 'Right knee', rightAnkle: 'Right foot',
}
export const boneLabel = (part: string) => part.startsWith('ik:') ? `${part.startsWith('ik:left') ? 'Left' : 'Right'} hand IK` : labels[part] ?? part

/** Project the animated stance foot onto the ground; airborne swing feet keep their arc. */
export function placeFeetOnGround(rig: CharacterRig, groundY = 0, swingHeight = .18, support: number | Partial<Record<'left' | 'right', number>> = 1) {
  rig.group.updateWorldMatrix(true, true)
  const scale = new THREE.Vector3()
  rig.group.getWorldScale(scale)
  for (const side of ['left', 'right'] as const) {
    const hip = rig.bones[`${side}Hip`], knee = rig.bones[`${side}Knee`], ankle = rig.bones[`${side}Ankle`]
    const weight = typeof support === 'number' ? support : support[side] ?? 0
    const foot = ankle.getWorldPosition(new THREE.Vector3())
    if (weight <= 0 || foot.y > groundY + swingHeight * scale.y) continue
    const target = foot.clone()
    target.y = groundY + FOOT_ANKLE_HEIGHT * scale.y
    target.y += (foot.y - target.y) * (1 - weight)
    const pole = rig.group.localToWorld(new THREE.Vector3(side === 'left' ? .085 : -.085, .5, .5))
    solveTwoBone(hip, knee, ankle, target, pole)
    const parentInverse = ankle.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()
    const flat = rig.group.getWorldQuaternion(new THREE.Quaternion())
    ankle.quaternion.copy(parentInverse.multiply(flat))
  }
  rig.group.updateWorldMatrix(true, true)
  rig.skeleton.update()
}

/** Bounded joint relaxation during a physical knockdown. The root arc is integrated by the host. */
export function applyRagdollPose(rig: CharacterRig, fall: number) {
  if (fall <= 0 || fall >= 3.2) return
  const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * t * (t * (t * 6 - 15) + 10) }
  const down = smooth(fall / .4)
  const recover = smooth((fall - 2.35) / .85)
  const weight = down * (1 - recover)
  for (const side of ['left', 'right'] as const) {
    rig.bones[`${side}Elbow`].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.8 * weight))
    rig.bones[`${side}Shoulder`].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (side === 'left' ? 1 : -1) * .5 * weight))
    rig.bones[`${side}Knee`].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .55 * weight))
  }
  rig.bones.neck.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .22 * weight))
  rig.bones.hips.position.y -= .08 * weight
  rig.skeleton.update()
}
