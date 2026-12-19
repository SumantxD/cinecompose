import type { ExpressionName } from '../characters/face'
import type { EvilFaceCue } from '../characters/evilFace'
import { create } from 'zustand'
import type { LightMode, Vec3 } from '../cinematic/types'

export interface Caption {
  start?: number
  duration?: number
  speaker: string
  text: string
}

export interface ChoiceOption {
  index: number
  text: string
  dir?: string
}

interface EntityState {
  visible: boolean
  position?: Vec3
  tilt: number
  /** m/s toward `position` from wherever she was; 0 = she is simply there. */
  speed?: number
  /** Glide start; defaults to wherever she currently is. */
  from?: Vec3
  /** Invisible body that still casts a shadow. */
  shadowOnly?: boolean
  rotationY?: number
  /** Props: the actor whose hand carries it (follows `${hold}:anchor:left-hand`). */
  hold?: string
  /** Actors: 'walk' | 'idle' | 'sit' (default: walk while moving, else idle). */
  anim?: string
  /** Her face is only revealed in the ending that remembers. */
  face?: boolean
  /** A restrained mouth shape can show through her concealing hair. */
  smile?: boolean
  expression?: ExpressionName
  /** Malo villain face (glowing decals on a glossy black head); false clears it. */
  evil?: EvilFaceCue | false
  /** Ending C: forward feet are more unsettling than reversed ones. */
  feetForward?: boolean
  /** Actors: head turn in radians (+ = his left). */
  headYaw?: number
  /** clock.t when this state was set (deterministic movement). */
  since?: number
}

export type Phase = 'gate' | 'playing' | 'choice' | 'ended' | 'dead'
export type Quality = 'high' | 'low'

interface State {
  phase: Phase
  quality: Quality
  /** Set by the Reels exporter: the film canvas renders at this pixel ratio (the export size), not the preview's. */
  exportDpr?: number
  muted: boolean
  sceneId: string | null
  caption: Caption | null
  choices: ChoiceOption[]
  showTitle: boolean
  /** Death screen line, from the Ink `# dead` line. */
  epitaph: string | null
  /** A checkpoint exists to return to. */
  canRetry: boolean
  /** 0 = clear, 1 = black. Driven by `fade` cues. */
  blackout: number
  lights: Record<string, LightMode>
  entities: Record<string, EntityState>
  flags: Record<string, unknown>
  set: (patch: Partial<State>) => void
  setLight: (id: string, mode: LightMode) => void
  setEntity: (id: string, e: Partial<EntityState>) => void
}

export const useStore = create<State>((set) => ({
  phase: 'gate',
  quality: 'high',
  muted: true,
  sceneId: null,
  caption: null,
  choices: [],
  showTitle: false,
  epitaph: null,
  canRetry: false,
  blackout: 1,
  lights: {},
  entities: {},
  flags: {},
  set: (patch) => set(patch),
  setLight: (id, mode) => set((s) => ({ lights: { ...s.lights, [id]: mode } })),
  setEntity: (id, e) =>
    set((s) => ({ entities: { ...s.entities, [id]: { ...(s.entities[id] ?? { visible: false, tilt: 0 }), ...e } } })),
}))
