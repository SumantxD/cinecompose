type Rotation = { z: number }

/** Preserve intended props; the House does not inherit Aarav's shoulder-bag costume. */
export function hasShoulderBag(id: string) { return !id.startsWith('house_') }

/** Z rotations are pose state, so leaving a wave must not leave its arm angles behind. */
export function advanceArmPose(shoulder: Rotation, elbow: Rotation, side: 1 | -1, waving: boolean, t: number, blend = 0.15) {
  const raised = waving && side === 1
  const shoulderTarget = raised ? 2.42 + Math.sin(t * 1.8) * .12 : side * .06
  const elbowTarget = raised ? Math.sin(t * 3.2) * .24 : 0
  shoulder.z += (shoulderTarget - shoulder.z) * blend
  elbow.z += (elbowTarget - elbow.z) * blend
}
