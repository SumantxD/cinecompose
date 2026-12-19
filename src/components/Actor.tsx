import { useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { clock } from '../cinematic/clock'
import { useGlide } from './useGlide'
import { AudioManager } from '../audio/AudioManager'
import type { Vec3 } from '../cinematic/types'
import { WoodenHorse, periodMaterial } from './DomesticProps'
import { loadSurfacePack } from './SurfaceTextures'
import { HeadDetails } from './HeadDetails'
import { HousePhotograph } from './HousePhotograph'
import { StageModeContext, ActingContext } from '../app/StageContext'
import { createFacialFeatures, applyExpression } from '../characters/face.ts'
import { EvilFace } from '../characters/evilFace'
import { registerCharacterActor } from '../cinematic/CharacterCameraRig.ts'
import { FacePerformance } from '../characters/performance.ts'
import { useStore } from '../state/store'
import { advanceArmPose, hasShoulderBag } from '../characters/actorPose'

// A person on screen (Aarav, the driver). Procedural, rigged by nested pivots, animated in code:
// walk is distance-driven (feet don't slide), idle breathes, sit folds the legs. Faces +z at rotation 0.
// ponytail: primitive-built figure read mostly in silhouette at night — upgrade path is a CC0 rigged GLB
// (same pivot names) once the team picks one; cues and scenes stay unchanged.

const STRIDE = 1.25 // metres per full cycle (two steps)

export interface Look {
  jacket: string
  trousers: string
  skin: string
  hair: string
}

export type ActorRole = 'adult' | 'mother' | 'girl' | 'boy'

// Malo's villain rig: glossy black, so the glowing decal face and a specular highlight are all that read.
const VILLAIN = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: .32, metalness: .1 })

const AARAV: Look = { jacket: '#2b2a26', trousers: '#1b1c20', skin: '#4e3a2e', hair: '#080808' }

/** One-arm gestures (x: + is back, − is forward/up). The +x arm acts; props attach to its hand (`hold` cue). */
const GESTURES: Record<string, (t: number) => { shoulder: number; elbow: number; sway?: number; other?: number; otherElbow?: number }> = {
  ring: t => ({ shoulder: -1.25 + Math.sin(t * 9) * .4, elbow: -.15 }),           // a handbell swung in forward arcs
  wipe: t => ({ shoulder: -2.15 + Math.sin(t * 2.6) * .12, elbow: -.35, sway: Math.sin(t * 2.6) * .45 }),  // duster across a board in front
  write: t => ({ shoulder: -1.75 + Math.sin(t * 7) * .05, elbow: -.4, sway: Math.sin(t * 3.5) * .12 }),     // chalk on a board in front
  phone: () => ({ shoulder: -.25, elbow: -1.9, sway: -.5 }),                                 // looking at a phone held at chest height
  mic: () => ({ shoulder: -.3, elbow: -2.1, sway: -.3 }),                                    // speaking into a hand-held mic
  offer: () => ({ shoulder: -1.2, elbow: -.2 }),                                   // holding something out to someone
  cover: () => ({ shoulder: -1.35, elbow: -.5, other: -.9, otherElbow: -.6 }),      // a hand over someone's mouth, the other on their shoulder
  carry: () => ({ shoulder: -.45, elbow: -1.0 }),                                  // a book or register held against the body
}

/** Steps follow the posed foot contact; stable event keys choose surface variations. */
export function Actor({ id, position = [0, 0, 0], rotationY = 0, look = AARAV, height = 1.74, steps = 'footstep', carrying = false, groundAt, role = 'adult', heldPhoto = false, photoBack = false, tears }: { tears?: boolean; id: string; position?: Vec3; rotationY?: number; look?: Look; height?: number; steps?: string; carrying?: boolean; groundAt?: (x: number, z: number) => number | undefined; role?: ActorRole; heldPhoto?: boolean; photoBack?: boolean | { at: number } }) {
  const { state, root, update } = useGlide(id, position, rotationY)
  const { director } = useContext(StageModeContext)
  const acting = useContext(ActingContext)[id]
  const camera = useThree(s => s.camera)
  useEffect(() => registerCharacterActor(id, root.current!), [id, root])
  const holdingObject = useStore(s => (carrying || heldPhoto) && s.entities[id]?.visible && s.entities[id]?.anim !== 'walk')
  useEffect(() => { void loadSurfacePack(['denim']) }, [])
  const face = useMemo(() => createFacialFeatures(acting ? { surfaceOffset: .012, skin: look.skin } : undefined), [!!acting, look.skin])
  const performance = useMemo(() => acting ? new FacePerformance(face, [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0)) : undefined, [face, !!acting])
  useEffect(() => () => face.dispose(), [face])
  const held = useRef<THREE.Group>(null!)
  const hands = [useRef<THREE.Group>(null!), useRef<THREE.Group>(null!)]
  const feet = [useRef<THREE.Mesh>(null!), useRef<THREE.Mesh>(null!)]
  const footBounds = useMemo(() => new THREE.Box3(), [])
  const leftHand = useMemo(() => new THREE.Vector3(), [])
  const rightHand = useMemo(() => new THREE.Vector3(), [])
  const footPosition = useMemo(() => new THREE.Vector3(), [])
  const j = {
    hips: useRef<THREE.Group>(null!), chest: useRef<THREE.Group>(null!), head: useRef<THREE.Group>(null!),
    lThigh: useRef<THREE.Group>(null!), rThigh: useRef<THREE.Group>(null!), lKnee: useRef<THREE.Group>(null!), rKnee: useRef<THREE.Group>(null!),
    lArm: useRef<THREE.Group>(null!), rArm: useRef<THREE.Group>(null!), lElbow: useRef<THREE.Group>(null!), rElbow: useRef<THREE.Group>(null!),
  }
  const posedHead = useRef<THREE.Group>(null!)
  const evil = state?.evil || undefined, villainBody = !!evil?.body
  const m = useMemo(() => ({
    jacket: villainBody ? VILLAIN : periodMaterial('denim', look.jacket),
    trousers: villainBody ? VILLAIN : periodMaterial('denim', look.trousers),
    skin: evil ? VILLAIN : new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.6 }),
    hair: evil ? VILLAIN : new THREE.MeshStandardMaterial({ color: look.hair, roughness: 0.35 }),
    shoe: new THREE.MeshStandardMaterial({ color: '#0e0e0e', roughness: 0.4 }),
  }), [look, !!evil, villainBody])  // eslint-disable-line react-hooks/exhaustive-deps
  const headScale: Vec3 = role === 'girl' || role === 'boy' ? [1.27, 1.16, 1.12] : id === 'meera' ? [1.18, 1.08, 1.08] : [1, 1, 1]
  const torso = useMemo(() => {
    const prof: [number, number][] = [[0.15, 0], [0.165, 0.12], [0.175, 0.3], [0.19, 0.42], [0.2, 0.5], [0.13, 0.56], [0.05, 0.6]]
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24)
    g.scale(1, 1, 0.62)
    return g
  }, [])
  const startRot = useRef(true)
  const lastStep = useRef(0)

  useFrame(() => {
    if (startRot.current) {
      root.current.rotation.y = state?.rotationY ?? rotationY
      startRot.current = false
    }
    const { moving, travelled } = update()
    const ground = groundAt
    if (!performance) {
      posedHead.current.rotation.set(0, 0, 0)
      posedHead.current.scale.set(1, 1, 1)
      applyExpression(face, state?.expression ?? (role === 'boy' || state?.smile || id === 'meera' ? 'trust' : role === 'girl' ? 'grief' : 'guarded'))
      if (role === 'girl' && (tears ?? true)) face.details.tears.forEach(tear => { tear.visible = true })
      if (role === 'girl' && (state?.anim === 'mouth' || state?.anim === 'sit_mouth')) face.mouth.morphTargetInfluences = [Math.max(0, Math.sin(clock.t * 7) * .14), 0, .3]
    }
    face.group.visible = !evil
    if (role === 'mother' && !evil) {
      m.skin.color.set(acting?.skinColor ?? (state?.face ? '#bab9b1' : look.skin))
      ;(face.eyes[0].material as THREE.MeshStandardMaterial).color.set(acting?.eyeColor ?? (state?.face ? '#07080c' : '#d0c9ba'))
    }
    const anim = (carrying || heldPhoto) && state?.anim !== 'walk' ? 'hold' : state?.anim ?? (moving ? 'walk' : carrying || heldPhoto ? 'hold' : 'idle')
    const ph = (travelled / STRIDE) * Math.PI * 2
    const step = Math.floor(ph / Math.PI + 0.25)
    const stepChanged = !director && moving && step !== lastStep.current
    lastStep.current = moving ? step : 0
    const s = Math.sin(ph), c = Math.cos(ph)
    const breathe = role === 'adult' || performance ? Math.sin(clock.t * (role === 'adult' ? 1.6 : 2.1)) * (role === 'adult' ? .012 : .007) : 0
    const ease = (r: { current: THREE.Group }, x: number, k = 0.25) => (r.current.rotation.x += (x - r.current.rotation.x) * k)
    advanceArmPose(j.rArm.current.rotation, j.rElbow.current.rotation, 1, anim === 'wave', clock.t)
    advanceArmPose(j.lArm.current.rotation, j.lElbow.current.rotation, -1, anim === 'wave', clock.t)

    if (anim === 'walk' && moving) {
      j.hips.current.position.y = 0.94 + Math.abs(c) * 0.035 - 0.02
      ease(j.lThigh, 0.42 * s, 1); ease(j.rThigh, -0.42 * s, 1)
      // knee folds during the swing (leg moving forward), nearly straight on contact
      ease(j.lKnee, 0.08 + 0.75 * Math.max(0, Math.sin(ph + 1.9)), 1)
      ease(j.rKnee, 0.08 + 0.75 * Math.max(0, Math.sin(ph + 1.9 + Math.PI)), 1)
      ease(j.lArm, -0.3 * s, 1); ease(j.rArm, 0.3 * s, 1)
      ease(j.lElbow, -0.25 - 0.15 * Math.max(0, -s), 1); ease(j.rElbow, -0.25 - 0.15 * Math.max(0, s), 1)
      j.chest.current.rotation.y = 0.06 * s
      j.chest.current.rotation.x = 0.07 // head down, shoulders in — rain, fear
    } else if (anim === 'hold') {
      j.hips.current.position.y += (0.94 - j.hips.current.position.y) * 0.2
      for (const r of [j.lThigh, j.rThigh, j.lKnee, j.rKnee]) ease(r, 0.02, 0.15)
      ease(j.lArm, -0.58, 0.15); ease(j.rArm, -0.58, 0.15)
      ease(j.lElbow, -0.5, 0.15); ease(j.rElbow, -0.5, 0.15)
      j.chest.current.rotation.x = 0.03 + breathe
    } else if (anim in GESTURES) {
      j.hips.current.position.y += (0.94 - j.hips.current.position.y) * 0.2
      for (const r of [j.lThigh, j.rThigh, j.lKnee, j.rKnee]) ease(r, 0.02, 0.15)
      const g = GESTURES[anim](clock.t)
      ease(j.rArm, g.shoulder, 0.2); ease(j.rElbow, g.elbow, 0.2); j.rArm.current.rotation.z += ((g.sway ?? 0) + .06 - j.rArm.current.rotation.z) * 0.2
      ease(j.lArm, g.other ?? 0.04, 0.15); ease(j.lElbow, g.otherElbow ?? -0.12, 0.15)
      j.chest.current.rotation.x = 0.03 + breathe
    } else if (anim === 'wave') {
      j.hips.current.position.y += (0.94 - j.hips.current.position.y) * 0.2
      for (const r of [j.lThigh, j.rThigh, j.lKnee, j.rKnee]) ease(r, 0.02, 0.15)
      ease(j.lArm, 0.04, 0.15); ease(j.lElbow, -0.12, 0.15)
    } else if (anim === 'sit' || anim === 'sit_mouth') {  // sit_mouth: seated while the girl's mouth moves
      j.hips.current.position.y = 0.52
      ease(j.lThigh, -1.45); ease(j.rThigh, -1.45); ease(j.lKnee, 1.45); ease(j.rKnee, 1.45)
      ease(j.lArm, -0.55); ease(j.rArm, -0.55); ease(j.lElbow, -0.9); ease(j.rElbow, -0.9)
      j.chest.current.rotation.x = 0.04 + breathe
    } else {
      j.hips.current.position.y += (0.94 - j.hips.current.position.y) * 0.2
      for (const r of [j.lThigh, j.rThigh, j.lKnee, j.rKnee]) ease(r, 0.02, 0.15)
      ease(j.lArm, 0.04, 0.15); ease(j.rArm, 0.04, 0.15); ease(j.lElbow, -0.12, 0.15); ease(j.rElbow, -0.12, 0.15)
      j.chest.current.rotation.x = 0.05 + breathe
      j.chest.current.rotation.y *= 0.9
    }
    if (ground && anim !== 'sit' && anim !== 'sit_mouth') {
      root.current.updateWorldMatrix(false, true)
      const left = footBounds.setFromObject(feet[0].current).min.y
      const right = footBounds.setFromObject(feet[1].current).min.y
      const floor = ground(root.current.position.x, root.current.position.z)  // undefined: off this ground, the cue's y stands
      if (floor !== undefined) root.current.position.y += floor + 0.0005 - Math.min(left, right)
    }
    if (stepChanged && steps) {
      const side = step % 2 === 1 ? 0 : 1
      root.current.updateWorldMatrix(false, true)
      feet[side].current.getWorldPosition(footPosition)
      AudioManager.sfx(steps, 0.55 + 0.06 * Math.sin(step * 2.3), footPosition.toArray(), 0.96 + 0.04 * Math.sin(step * 1.7), { key: id, index: step, fixed: id === 'meera' })
    }
    // Head turns independently (toward a sound, a door, behind him).
    j.head.current.rotation.y += ((state?.headYaw ?? 0) - j.head.current.rotation.y) * 0.08
    if (!performance) {
      j.head.current.rotation.x = 0; j.head.current.rotation.z = 0
      j.head.current.scale.set(...headScale)
    }
    if (performance && acting) {
      performance.setProfile(acting, clock.t)
      performance.update(clock.t, camera.position, posedHead.current, headScale)
    }
    if (holdingObject) {
      hands[0].current.getWorldPosition(leftHand)
      hands[1].current.getWorldPosition(rightHand)
      root.current.worldToLocal(leftHand.add(rightHand).multiplyScalar(0.5))
      held.current.position.copy(leftHand).y += 0.025
      held.current.visible = true
    }
  })

  const scale = height / 1.74
  // Limb helper: a capsule hanging down from its pivot.
  const limb = (r: number, len: number, mat: THREE.Material) => (
    <mesh position={[0, -len / 2, 0]} material={mat} castShadow receiveShadow>
      <capsuleGeometry args={[r, len - 2 * r, 4, 10]} />
    </mesh>
  )

  return (
    <group name={id} ref={root} position={position} visible={!!state?.visible} scale={scale}>
      <object3D name={`${id}:anchor:body`} position={[0, .95, 0]} />
      {(carrying || heldPhoto) && holdingObject && <group ref={held} visible={false}>{heldPhoto ? <HousePhotograph back={photoBack} /> : <WoodenHorse id='horse' position={[0, 0, 0]} scale={0.58 / scale} rotationY={-0.2} />}</group>}
      <group ref={j.hips} position={[0, 0.94, 0]}>
        {/* pelvis */}
        <mesh position={[0, 0.02, 0]} scale={[1, 0.7, 0.68]} material={m.trousers} castShadow>
          <sphereGeometry args={[0.16, 14, 10]} />
        </mesh>
        {([-1, 1] as const).map((side) => (
          <group key={side} ref={side < 0 ? j.lThigh : j.rThigh} position={[side * 0.09, 0, 0]}>
            {limb(0.068, 0.45, m.trousers)}
            <group ref={side < 0 ? j.lKnee : j.rKnee} position={[0, -0.45, 0]}>
              {limb(0.052, 0.44, m.trousers)}
              <mesh ref={feet[side < 0 ? 0 : 1]} name={`${id}-${side < 0 ? 'left' : 'right'}-foot`} position={[0, -0.47, 0.05]} scale={[0.9, 0.55, 2.4]} material={m.shoe} castShadow>
                <sphereGeometry args={[0.055, 10, 8]} />
              </mesh>
            </group>
          </group>
        ))}
        <group ref={j.chest} position={[0, 0.04, 0]}>
          <object3D name={`${id}:anchor:chest`} position={[0, .32, 0]} />
          <mesh geometry={torso} material={m.jacket} castShadow receiveShadow />
          {role === 'mother' && <mesh position={[0, -0.25, 0]} material={m.jacket} castShadow><cylinderGeometry args={[.16, .28, .64, 18]} /></mesh>}
          {/* raised collar against the rain */}
          <mesh position={[0, 0.575, -0.01]} scale={[1, 1, 0.8]} material={m.jacket} castShadow>
            <cylinderGeometry args={[0.075, 0.1, 0.09, 14, 1, true]} />
          </mesh>
          {hasShoulderBag(id) && <group name={`${id}:costume:shoulderBag`}>
            {/* jhola: cloth shoulder bag on a strap across the chest */}
            <mesh position={[0.02, 0.32, 0.005]} rotation-z={-0.75} scale={[1, 1, 0.66]}>
              <torusGeometry args={[0.24, 0.012, 4, 24, Math.PI * 0.62]} />
              <meshStandardMaterial color="#3b3024" roughness={0.9} />
            </mesh>
            <mesh position={[-0.2, 0.05, 0.02]} rotation-z={0.08} castShadow>
              <boxGeometry args={[0.07, 0.3, 0.26]} />
              <meshStandardMaterial color="#3b3024" roughness={0.95} />
            </mesh>
          </group>}
          <group ref={j.head} position={[0, 0.64, 0.01]} scale={headScale}>
            <group ref={posedHead}>
            <object3D name={`${id}:anchor:head`} position={[0, .04, 0]} />
            <object3D name={`${id}:anchor:eyes`} position={[0, .015, .097]} />
            <object3D name={`${id}:anchor:left-eye`} position={[.037, .015, .097]} />
            <object3D name={`${id}:anchor:right-eye`} position={[-.037, .015, .097]} />
            <object3D name={`${id}:anchor:mouth`} position={[0, -.034, .097]} />
            <primitive object={face.group} />
            {evil && <EvilFace spec={evil} />}
            <mesh position={[0, 0.06, 0]} scale={[0.86, 1.08, 1]} material={m.skin} castShadow>
              <sphereGeometry args={[0.1, 16, 12]} />
            </mesh>
            <HeadDetails role={id === 'driver' ? 'driver' : id === 'meera' || role === 'girl' ? 'meera' : 'aarav'} material={m.hair} />
            {role === 'mother' && <mesh position={[0, -0.01, -0.035]} scale={[1.1, 1.75, .9]} material={m.hair}><sphereGeometry args={[0.1, 18, 12]} /></mesh>}
            <mesh position={[0, -0.045, 0]} material={m.skin}>
              <cylinderGeometry args={[0.045, 0.05, 0.09, 10]} />
            </mesh>
            </group>
          </group>
          {([-1, 1] as const).map((side) => (
            <group key={side} ref={side < 0 ? j.lArm : j.rArm} name={`${id}:joint:${side < 0 ? 'left' : 'right'}Shoulder`} position={[side * 0.2, 0.5, 0]} rotation-z={side * 0.06}>
              {limb(0.05, 0.3, m.jacket)}
              <group ref={side < 0 ? j.lElbow : j.rElbow} name={`${id}:joint:${side < 0 ? 'left' : 'right'}Elbow`} position={[0, -0.3, 0]}>
                {limb(0.043, 0.27, m.jacket)}
                <group ref={hands[side < 0 ? 0 : 1]} position={[0, -0.31, 0.01]}>
                  <object3D name={`${id}:anchor:${side < 0 ? 'right' : 'left'}-hand`} />
                  <mesh scale={[0.75, 1.2, 0.5]} material={m.skin} castShadow>
                    <sphereGeometry args={[0.045, 10, 8]} />
                  </mesh>
                </group>
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}

export const DRIVER_LOOK: Look = { jacket: '#4a4636', trousers: '#2a2925', skin: '#5a3c2a', hair: '#151515' }
export const HOUSE_PLAYER_LOOK: Look = { jacket: '#333a42', trousers: '#242938', skin: '#946f54', hair: '#191916' }
export const HOUSE_MOTHER_LOOK: Look = { jacket: '#49494b', trousers: '#303130', skin: '#92806b', hair: '#111317' }
export const HOUSE_GIRL_LOOK: Look = { jacket: '#827e69', trousers: '#4e524f', skin: '#9b7354', hair: '#25201c' }
export const HOUSE_BOY_LOOK: Look = { jacket: '#747f7b', trousers: '#424d56', skin: '#ac8868', hair: '#2b2520' }
