import type { VoiceClip } from './voices'

export type VoiceEmotion = 'measured' | 'concerned' | 'quiet' | 'dread' | 'afraid' | 'urgent' | 'cold'
type SpeechEdit = { emotion: VoiceEmotion; db: number }

// Mixed against each take's original level; actual recordings and timings stay intact.
export const HOUSE_SPEECH_EDITS: Readonly<Record<string, SpeechEdit>> = {
  house_001: { emotion: 'measured', db: 0 },
  house_002: { emotion: 'concerned', db: 1 },
  house_003: { emotion: 'concerned', db: .5 },
  house_004: { emotion: 'concerned', db: 1 },
  house_005: { emotion: 'dread', db: 1 },
  house_007: { emotion: 'measured', db: -1 },
  house_010: { emotion: 'measured', db: -.5 },
  house_011: { emotion: 'dread', db: 1.2 },
  house_033: { emotion: 'quiet', db: -1 },
  house_012: { emotion: 'concerned', db: 1.2 },
  house_014: { emotion: 'cold', db: -.5 },
  house_016: { emotion: 'dread', db: 2 },
  house_017: { emotion: 'cold', db: -1 },
  house_018: { emotion: 'afraid', db: 2.5 },
  house_020: { emotion: 'urgent', db: 3 },
  house_022: { emotion: 'afraid', db: 3.5 },
  house_024: { emotion: 'urgent', db: 2 },
  house_027: { emotion: 'dread', db: 1.5 },
  house_028: { emotion: 'dread', db: 1.8 },
  house_029: { emotion: 'quiet', db: -1.2 },
  house_030: { emotion: 'afraid', db: 1.5 },
  house_031: { emotion: 'dread', db: 1 },
}

export function voicePerformance(clip: VoiceClip) {
  const edit = HOUSE_SPEECH_EDITS[clip.id.split('/').at(-1) ?? clip.id]
  const volume = Number.isFinite(clip.volume) ? clip.volume! : .75
  return { emotion: edit?.emotion ?? 'narration', volume: Math.min(1.45, Math.max(0, volume * 10 ** ((edit?.db ?? 0) / 20))) }
}
