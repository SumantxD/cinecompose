import { findVariationGroup, VARIATION_GROUPS } from './library.ts'

export interface SoundEventOptions {
  /** Stable actor/event identity. Never wall time or Math.random(). */
  key?: string
  index?: number
  group?: string
  /** Keep a deliberately authored character/source unchanged. */
  fixed?: boolean
  /** Explicit one-shot cutoff in scene seconds; never wall-clock timers. */
  duration?: number
}

export function variationGroupName(alias: string): string | undefined {
  return alias.startsWith('variation:') ? alias.slice(10) : findVariationGroup(alias)
}

export function eventHash(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619)
  return hash >>> 0
}

/** Explicitly authored single assets stay fixed. Legacy aliases and requested groups vary cyclically. */
const HOUSE_STEPS: Record<string, readonly string[]> = {
  house_steps: ['house_step_wet_1', 'house_step_wet_2', 'house_step_wet_3'],
  house_steps_wood: ['house_step_wood_1', 'house_step_wood_2', 'house_step_wood_3'],
}

export function resolveVariation(alias: string, options: SoundEventOptions = {}) {
  if (options.fixed) return alias
  const houseSteps = HOUSE_STEPS[alias]
  if (houseSteps) return houseSteps[(eventHash(options.key ?? alias) + (options.index ?? 0)) % houseSteps.length]
  const group = options.group ?? (alias === 'footstep' || alias === 'footstep_wood' || alias.startsWith('variation:') ? variationGroupName(alias) : undefined)
  const choices = group ? VARIATION_GROUPS.get(group) : undefined
  if (!group || !choices?.length) return alias
  const index = (eventHash(options.key ?? alias) + (options.index ?? 0)) % choices.length
  return choices[index].id
}
