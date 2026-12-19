import type { Vec3 } from '../cinematic/types.ts'
import { MUSIC_FAMILIES, MUSIC_STEMS, PULSE_BPM, type MusicFamily, type MusicState, type MusicStem } from './library.ts'

export const MUSIC_STATES: MusicState[] = ['normal', 'suspicion', 'investigation', 'fear', 'chase', 'silence', 'jumpscare', 'aftermath']
export const MUSIC_STATE_LABEL: Record<MusicState, string> = { normal: 'Normal · air', suspicion: 'Suspicion · texture', investigation: 'Investigation · build', fear: 'Fear · low pulse', chase: 'Chase · rapid pulse', silence: 'Silence · intentional cut', jumpscare: 'Jumpscare · authored impact', aftermath: 'Aftermath · let the room return' }

export interface MusicBeat {
  id: string
  at: number
  state: MusicState
  transition: number
  /** Relative to this scene's saved ambience. 0 intentionally cuts the beds. */
  ambience?: number
  /** Legacy playback-rate multiplier; bpm is the editable authoring representation. */
  tempo?: number
  bpm?: number
  stems?: Partial<Record<MusicStem, number>>
  muffle?: boolean
  /** One-shot impact duration in the offline mix; use it consistently in the live bus. */
  impactDuration?: number
  impact?: string
  position?: Vec3
}

export interface AdaptiveScorePlan {
  version: 1
  enabled: boolean
  family: MusicFamily
  seed: number
  master?: number
  beats: MusicBeat[]
}

type StemMix = { air: number; dissonance: number; pulse: number; strings: number; ambience: number; tempo: number }
export const DEFAULT_MIX: Record<MusicState, StemMix> = {
  normal: { air: .72, dissonance: .035, pulse: 0, strings: .03, ambience: 1, tempo: 1 },
  suspicion: { air: .46, dissonance: .36, pulse: .05, strings: .05, ambience: .88, tempo: 1 },
  investigation: { air: .35, dissonance: .42, pulse: .24, strings: .28, ambience: .83, tempo: 1.06 },
  fear: { air: .22, dissonance: .56, pulse: .68, strings: .43, ambience: .62, tempo: 1.1 },
  chase: { air: .08, dissonance: .56, pulse: 1, strings: .55, ambience: .4, tempo: 1.4 },
  silence: { air: 0, dissonance: 0, pulse: 0, strings: 0, ambience: 0, tempo: 1 },
  jumpscare: { air: 0, dissonance: 0, pulse: 0, strings: 0, ambience: .35, tempo: 1 },
  aftermath: { air: .09, dissonance: .025, pulse: 0, strings: .12, ambience: .82, tempo: .96 },
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const scoreStemId = (family: MusicFamily, stem: MusicStem) => `theme_${family}_${stem}`

function beatMix(beat: MusicBeat, family: MusicFamily): StemMix {
  const base = DEFAULT_MIX[beat.state]
  return { ...base, ...beat.stems, ambience: beat.ambience ?? base.ambience, tempo: beat.tempo ?? (beat.bpm ?? PULSE_BPM[family] * base.tempo) / PULSE_BPM[family] }
}

/** Pure timeline sample. Camera and story timing remain unchanged. */
export function sampleScore(plan: AdaptiveScorePlan | undefined, time: number) {
  if (!plan?.enabled || !plan.beats.length) return null
  let index = 0
  for (let i = 1; i < plan.beats.length; i++) if (time + 1e-6 >= plan.beats[i].at) index = i
  const beat = plan.beats[index], next = plan.beats[index + 1]
  let mix = beatMix(beat, plan.family), progress = 1
  if (next && next.transition > 0 && time >= next.at - next.transition && time < next.at) {
    const incoming = beatMix(next, plan.family)
    progress = Math.max(0, Math.min(1, (time - (next.at - next.transition)) / next.transition))
    mix = {
      air: lerp(mix.air, incoming.air, progress), dissonance: lerp(mix.dissonance, incoming.dissonance, progress), pulse: lerp(mix.pulse, incoming.pulse, progress),
      strings: lerp(mix.strings, incoming.strings, progress), ambience: lerp(mix.ambience, incoming.ambience, progress), tempo: lerp(mix.tempo, incoming.tempo, progress),
    }
  } else progress = 0
  const master = plan.master ?? .65
  const quiet = beat.state === 'silence' || beat.muffle === true
  if (beat.state === 'silence') {
    for (const stem of MUSIC_STEMS) mix[stem] = 0
    mix.ambience = 0
  } else for (const stem of MUSIC_STEMS) mix[stem] *= master
  return { family: plan.family, index, beat, state: beat.state, mix, progress, muffle: quiet }
}

export function silenceAt(plan: AdaptiveScorePlan | undefined, time: number): boolean {
  return sampleScore(plan, time)?.muffle ?? false
}

export function validateScorePlan(value: unknown, duration: number, knownSound?: (id: string) => boolean): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ['Adaptive score must be an object.']
  const plan = value as Partial<AdaptiveScorePlan>, errors: string[] = []
  if (plan.version !== 1) errors.push('Adaptive score version must be 1.')
  if (typeof plan.enabled !== 'boolean') errors.push('Adaptive score enabled must be boolean.')
  if (plan.master !== undefined && (typeof plan.master !== 'number' || plan.master < 0 || plan.master > 1)) errors.push('Adaptive score master must be 0–1.')
  if (!MUSIC_FAMILIES.includes(plan.family as MusicFamily)) errors.push('Choose a known music family.')
  if (!Number.isInteger(plan.seed) || Number(plan.seed) < 0 || Number(plan.seed) > 1_000_000) errors.push('Adaptive score seed must be a bounded integer.')
  const beats = plan.beats
  if (!Array.isArray(beats) || !beats.length || beats.length > 24) return [...errors, 'Adaptive score needs 1–24 phases.']
  const ids = new Set<string>()
  beats.forEach((beat, index) => {
    if (!beat || typeof beat !== 'object') return errors.push(`Phase ${index + 1} must be an object.`)
    if (typeof beat.id !== 'string' || !beat.id.trim() || beat.id.length > 64 || ids.has(beat.id)) errors.push(`Phase ${index + 1} needs a unique, short id.`)
    ids.add(beat.id)
    if (!Number.isFinite(beat.at) || beat.at < 0 || beat.at > duration || (index > 0 && beat.at <= beats[index - 1]?.at)) errors.push(`Phase ${index + 1} must be ordered within the scene.`)
    if (!MUSIC_STATES.includes(beat.state)) errors.push(`Phase ${index + 1} has an unknown state.`)
    if (!Number.isFinite(beat.transition) || beat.transition < 0 || beat.transition > 8) errors.push(`Phase ${index + 1} transition must be 0–8 seconds.`)
    if (index > 0 && beat.transition > beat.at - beats[index - 1].at) errors.push(`Phase ${index + 1} transition must fit after the previous phase.`)
    if (beat.ambience !== undefined && (typeof beat.ambience !== 'number' || beat.ambience < 0 || beat.ambience > 1)) errors.push(`Phase ${index + 1} ambience must be 0–1.`)
    if (beat.stems !== undefined) {
      if (!beat.stems || typeof beat.stems !== 'object' || Array.isArray(beat.stems) || Object.keys(beat.stems).some(key => !(MUSIC_STEMS as readonly string[]).includes(key))) errors.push(`Phase ${index + 1} has unknown stems.`)
      else for (const level of Object.values(beat.stems)) if (typeof level !== 'number' || level < 0 || level > 1) errors.push(`Phase ${index + 1} stem levels must be 0–1.`)
    }
    if (beat.muffle !== undefined && typeof beat.muffle !== 'boolean') errors.push(`Phase ${index + 1} quiet state must be boolean.`)
    if (beat.tempo !== undefined && (typeof beat.tempo !== 'number' || beat.tempo < .75 || beat.tempo > 3)) errors.push(`Phase ${index + 1} tempo must be 0.75–3.`)
    if (beat.bpm !== undefined && (typeof beat.bpm !== 'number' || beat.bpm < 40 || beat.bpm > 180)) errors.push(`Phase ${index + 1} pulse BPM must be 40–180.`)
    if (beat.impact !== undefined && (beat.state !== 'jumpscare' || beat.at <= 0 || typeof beat.impact !== 'string' || !beat.impact.trim())) errors.push(`Phase ${index + 1}: impact belongs to a later, explicitly authored jumpscare.`)
    if (beat.impact !== undefined && typeof beat.impact === 'string' && knownSound && !knownSound(beat.impact)) errors.push(`Phase ${index + 1}: unknown impact sound.`)
    if (beat.position !== undefined && (!Array.isArray(beat.position) || beat.position.length !== 3 || !beat.position.every(n => typeof n === 'number' && Number.isFinite(n)))) errors.push(`Phase ${index + 1}: impact position must be XYZ.`)
    if (beat.impactDuration !== undefined && (typeof beat.impactDuration !== 'number' || beat.impactDuration <= 0 || beat.impactDuration > 3.8)) errors.push(`Phase ${index + 1}: impact duration must be 0–3.8 seconds.`)
    if (beat.state === 'jumpscare' && (!beat.impact || beat.at <= 0)) errors.push(`Phase ${index + 1}: choose an impact after 0 seconds.`)
    if (beat.state === 'jumpscare' && index < beats.length - 1 && beats[index + 1].at - beat.at < .6) errors.push(`Phase ${index + 1}: leave at least 0.6 seconds before the next phase.`)
    if (index === 0 && beat.at !== 0) errors.push('The first score phase must start at 0 seconds.')
  })
  return errors
}

/** Structural starting points, not semantic AI scene analysis. Tune the phases against the actual shot. */
export function createScorePlan(family: MusicFamily, duration: number, shape: 'unease' | 'nearness' | 'aftermath' = 'unease', master = .65, seed = 1877): AdaptiveScorePlan {
  const at = (fraction: number) => Math.round(duration * fraction * 100) / 100
  const beats: MusicBeat[] = shape === 'aftermath'
    ? [
      { id: 'air', at: 0, state: 'normal', transition: 1.8 },
      { id: 'release', at: Math.min(.8, duration * .5), state: 'aftermath', transition: 2.2 },
    ]
    : [
      { id: 'air', at: 0, state: 'normal', transition: 1.8 },
      { id: 'unease', at: at(.22), state: 'suspicion', transition: 2 },
      { id: 'search', at: at(.48), state: 'investigation', transition: 2.4 },
      { id: 'pressure', at: at(.74), state: shape === 'nearness' ? 'fear' : 'investigation', transition: 2 },
      { id: 'release', at: at(.91), state: 'aftermath', transition: 1.4 },
    ]
  for (let i = 1; i < beats.length; i++) beats[i].transition = Math.min(beats[i].transition, Math.max(0, beats[i].at - beats[i - 1].at))
  return { version: 1, enabled: true, family, seed, master, beats }
}

export function addScorePhase(plan: AdaptiveScorePlan, requestedAt: number): AdaptiveScorePlan {
  const beats = [...plan.beats].sort((a, b) => a.at - b.at)
  const requested = Math.max(0, requestedAt)
  let at = requested
  if (at <= 0 || beats.some(beat => Math.abs(beat.at - at) < 1e-6)) {
    const gaps = [{ first: 0, last: beats[0]?.at ?? 0 }]
    for (let i = 0; i < beats.length - 1; i++) gaps.push({ first: beats[i].at, last: beats[i + 1].at })
    const available = gaps.filter(gap => gap.last - gap.first > .01).sort((a, b) => Math.abs((a.first + a.last) / 2 - requested) - Math.abs((b.first + b.last) / 2 - requested))
    if (!available.length) throw Error('No gap is available for another phase.')
    const gap = available[0]
    at = (gap.first + gap.last) / 2
  }
  at = Math.round(at * 1000) / 1000
  const index = beats.findIndex(beat => beat.at > at)
  let suffix = beats.length + 1
  while (beats.some(beat => beat.id === `phase_${suffix}`)) suffix++
  const next = [...beats]
  next.splice(index < 0 ? next.length : index, 0, { id: `phase_${suffix}`, at, state: 'suspicion', transition: 1.2 })
  return { ...plan, beats: next }
}

/** Only pulse stems change tempo; tonal beds do not chipmunk with the chase. */
/** Only the pulse stem changes speed. This is not an analytical beat estimate. */
export function pulseBpm(family: MusicFamily, beat: MusicBeat): number {
  return beat.bpm ?? (beat.tempo ?? DEFAULT_MIX[beat.state].tempo) * PULSE_BPM[family]
}

export function scoreRate(trackId: string, plan: AdaptiveScorePlan | undefined, time: number): number {
  if (!trackId.endsWith('_pulse')) return 1
  return sampleScore(plan, time)?.mix.tempo ?? 1
}

export function scorePhaseOffset(trackId: string, plan: AdaptiveScorePlan | undefined, time: number): number {
  if (!trackId.endsWith('_pulse') || !plan?.enabled || time <= 0) return Math.max(0, time)
  let elapsed = 0, phase = 0
  while (elapsed < time - 1e-9) {
    const next = Math.min(time, elapsed + 1 / 30)
    phase += (next - elapsed) * scoreRate(trackId, plan, next)
    elapsed = next
  }
  return phase
}
