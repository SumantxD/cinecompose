import * as THREE from 'three'
import { createProceduralFaceAdapter, type FacialRig } from './face.ts'
import { FacialAnimationController, type FaceSettings, type FacePose } from './facial.ts'
import { sharedAnimationLibrary } from './library.ts'
import { sampleFaceKeys, type FaceChannels } from './controller.ts'
import { sampleTimeline, type LipSyncTimeline } from './lipsync.ts'
import { AudioManager } from '../audio/AudioManager.ts'
import RECORDED_VISEMES from '../audio/recorded-visemes.json'
import type { Vec3 } from '../cinematic/types.ts'

export interface FacePerformanceSettings extends FaceSettings {
  clip?: { id: string; speed?: number; strength?: number; mirror?: boolean }
  speaker?: string
  eyeColor?: string
  skinColor?: string
}

export const DEFAULT_FACE_CHANNELS: FaceChannels = { mouthOpen: 0, smile: 0, frown: 0, eyes: .65, browAngle: 0, browRaise: 0, eyeShift: 0 }
const visemes = RECORDED_VISEMES.clips as Record<string, LipSyncTimeline>
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

/** Film facade over the existing face library, expression controller and saved visemes. */
export class FacePerformance {
  readonly facial: FacialAnimationController
  private profile: FacePerformanceSettings = {}
  private request = 0
  private clip?: import('./types.ts').CharacterClip
  private clipKey?: string

  constructor(readonly face: FacialRig, seed = 0) {
    this.facial = new FacialAnimationController(createProceduralFaceAdapter(face))
    this.facial.seed = seed
  }

  setProfile(profile: FacePerformanceSettings, time: number): void {
    if (profile === this.profile) return
    this.profile = profile
    if (!profile.clip && !profile.preset) this.facial.setLegacy(DEFAULT_FACE_CHANNELS)
    this.facial.bind({ preset: profile.preset, intensity: profile.intensity, idle: profile.idle, eyeTracking: profile.eyeTracking }, time)
    const clip = profile.clip
    const key = clip ? `${clip.id}:${clip.speed ?? 1}:${clip.strength ?? 1}:${clip.mirror === true}` : ''
    if (key === this.clipKey) return
    this.clipKey = key; this.clip = undefined
    const request = ++this.request
    if (!clip) return
    if (sharedAnimationLibrary.byId.get(clip.id)?.category !== 'Face') { console.warn(`[face] Unknown facial clip: ${clip.id}`); return }
    void sharedAnimationLibrary.getClip(clip.id, clip).then(loaded => {
      if (request === this.request && this.profile === profile) this.clip = loaded
    }).catch(error => console.warn(`[face] Unable to load ${clip.id}`, error))
  }

  update(time: number, cameraPosition: THREE.Vector3, head: THREE.Object3D, headScale: Vec3): FacePose {
    if (this.clip) {
      const t = this.clip.loop === false ? Math.min(time, this.clip.duration) : time % this.clip.duration
      this.facial.setLegacy(sampleFaceKeys(this.clip, t, DEFAULT_FACE_CHANNELS))
    }
    head.updateWorldMatrix(true, false)
    const direction = head.worldToLocal(cameraPosition.clone()).sub(new THREE.Vector3(0, .075, .1))
    const depth = Math.max(.1, Math.abs(direction.z))
    this.facial.setEyeTarget(clamp(direction.x / depth * 2, -.8, .8), clamp(direction.y / depth * 1.6, -.5, .5))
    const voice = AudioManager.getVoiceTiming()
    const id = voice.voice as keyof typeof visemes | undefined
    const timeline = this.profile.speech?.timeline ?? (id && visemes[id])
    const intensity = this.profile.speech?.intensity ?? .9
    const speech = this.profile.speaker && voice.speaker === this.profile.speaker && timeline && (this.profile.speech?.mode ?? 'viseme') === 'viseme'
      ? sampleTimeline(timeline, voice.offset, { open: 0, width: .32, round: 0, emphasis: 0, active: false, intensity }, intensity)
      : undefined
    const pose = this.facial.update(time, this.profile.events, speech, this.profile.controls)
    const tilt = this.clip?.faceHead ?? [0, 0, 0]
    head.rotation.x = tilt[0]
    head.rotation.y = tilt[1]
    head.rotation.z = -tilt[2] - pose.headTilt * .22 + Math.sin(time * 16) * pose.tremble * .05
    head.scale.set(headScale[0] * (1 + pose.squash * .08), headScale[1] * (1 - pose.squash * .035), headScale[2])
    if (import.meta.env.DEV) this.face.group.userData.faceDebug = { time, clip: this.clip?.id, mouth: pose.mouthOpen, eye: pose.eyeOpen, speech: speech?.open }
    return pose
  }
}
