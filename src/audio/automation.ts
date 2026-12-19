import type { MusicStem } from './library.ts'
import { sampleScore, type AdaptiveScorePlan } from './orchestration.ts'

export interface GainAutomation {
  at: number
  volume: number
  fade: number
}

/** Piecewise gain automation shared by authored stems and the offline score mixer. */
export function musicAutomation(plan: AdaptiveScorePlan): GainAutomation[] {
  if (!plan.enabled) return []
  const out: GainAutomation[] = []
  for (const [index, beat] of plan.beats.entries()) {
    if (index === 0) {
      const value = sampleScore(plan, 0)
      if (value) out.push({ at: beat.at, volume: value.mix.air, fade: beat.transition })
      continue
    }
    if (!beat.transition) {
      const value = sampleScore(plan, beat.at)
      if (value) out.push({ at: beat.at, volume: value?.mix.air ?? 0, fade: 0 })
      continue
    }
    const steps = 12, span = beat.transition / steps
    for (let step = 0; step < steps; step++) {
      const at = Math.max(0, beat.at - beat.transition + step * span)
      const next = Math.min(beat.at, at + span)
      const value = sampleScore(plan, at)
      if (value) out.push({ at, volume: value.mix.air, fade: Math.max(0, next - at) })
    }
    const target = sampleScore(plan, beat.at)
    if (target) out.push({ at: beat.at, volume: target.mix.air, fade: 0 })
  }
  return out.sort((a, b) => a.at - b.at)
}

export function stemAutomation(plan: AdaptiveScorePlan, stem: MusicStem): GainAutomation[] {
  return musicAutomation(plan).map(event => ({ ...event, volume: sampleScore(plan, event.at)?.mix[stem] ?? 0 }))
}

export function ambienceAutomation(plan: AdaptiveScorePlan): GainAutomation[] {
  return musicAutomation(plan).map(event => ({ ...event, volume: sampleScore(plan, event.at)?.mix.ambience ?? 1 }))
}
