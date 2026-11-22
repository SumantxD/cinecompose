import { rng } from '../utils/random.ts'

export const AUDIO_RATE = 48000
export const AUDIO_BITS = 24
export const MAX_LAYERS = 12
export const MAX_SOUND_SECONDS = 30

export interface SoundLayer {
  label?: string
  kind: 'air' | 'tone' | 'metal' | 'wood' | 'noise' | 'heartbeat' | 'voice' | 'reverse'
  at: number
  duration: number
  gain: number
  frequency: number
  frequencyTo?: number
  harmonics?: number[]
  roughness?: number
  pan?: number
  envelope?: 'decay' | 'sustain' | 'rise' | 'breath'
  rate?: number
  seed?: number
}

export interface RenderOptions {
  duration: number
  channels: 1 | 2
  loop: boolean
  sampleRate?: number
  space?: 'dry' | 'room' | 'hall'
}

export interface RenderedPcm {
  left: Float32Array
  right: Float32Array
  sampleRate: number
  channels: 1 | 2
  duration: number
  peak: number
  rms: number
}

const TAU = Math.PI * 2
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const panGain = (pan: number, channel: number) => channel === 0 ? Math.sqrt((1 - pan) * .5) : Math.sqrt((1 + pan) * .5)

function sample(layer: SoundLayer, t: number, noise: () => number, state: { low: number; slow: number }, sampleRate: number): number {
  const d = layer.duration, u = clamp01(t / d)
  const noiseValue = noise() * 2 - 1
  const filter = Math.min(1, Math.max(.001, layer.frequency / sampleRate * TAU))
  state.low += filter * (noiseValue - state.low)
  state.slow = state.slow * .996 + noiseValue * .004
  const grit = state.low * .65 + (noiseValue - state.low) * .35
  const decay = Math.exp(-u * (layer.roughness ? 3 + layer.roughness * 9 : 6))
  const envelope = layer.envelope === 'sustain' ? 1
    : layer.envelope === 'rise' ? u * u
      : layer.envelope === 'breath' ? Math.pow(Math.sin(u * Math.PI), 1.4)
        : decay * Math.min(1, u * .85 + .08)
  const f = layer.frequency + ((layer.frequencyTo ?? layer.frequency) - layer.frequency) * u
  const phase = TAU * (layer.frequency * t + ((layer.frequencyTo ?? layer.frequency) - layer.frequency) * t * t / (2 * d) + .003 * Math.sin(t * .73))
  const highpass = noiseValue - state.slow
  let value = 0
  if (layer.kind === 'air') value = (state.low * .85 + highpass * .13) * (Math.sin(phase) * .2 + .6)
  else if (layer.kind === 'noise') value = grit * (.35 + Math.sin(t * (layer.rate ?? 4) * TAU) * .15)
  else if (layer.kind === 'reverse') value = (grit * .4 + Math.sin(phase) * .28) * (1 + highpass * .6)
  else if (layer.kind === 'tone') {
    const harmonics = layer.harmonics ?? [1, .34, .14]
    value = harmonics.reduce((v, amp, index) => v + Math.sin(phase * (index + 1) + Math.sin(t * 1.3 + index) * .012) * amp, 0)
      * (layer.rate ? .7 + .3 * Math.sin(t * layer.rate * TAU) ** 4 : 1)
  } else if (layer.kind === 'metal') {
    const partials = [1, 1.414, 2.319, 3.713, 5.427]
    value = partials.reduce((v, ratio, index) => v + Math.sin(phase * ratio + index * .22) * Math.exp(-u * (5 + index * 4)) / (index + 1), 0) + grit * .05 * Math.exp(-t * 280)
  } else if (layer.kind === 'wood') {
    value = [1, 1.72, 2.71].reduce((v, ratio, index) => v + Math.sin(phase * ratio) * Math.exp(-u * (9 + index * 11)) / (index + 1), 0) + grit * .15 * Math.exp(-t * 180)
  } else if (layer.kind === 'heartbeat') {
    const cycle = t * (layer.rate ?? 1.15) + .06 * Math.sin(t * .6 + (layer.seed ?? 0))
    const phase = cycle - Math.floor(cycle)
    const lub = phase < .23 ? Math.exp(-phase * 17) : 0
    const dubPhase = phase - .31
    const dub = dubPhase > 0 && dubPhase < .2 ? Math.exp(-dubPhase * 22) * .52 : 0
    value = Math.sin(TAU * f * t) * (lub + dub)
  } else if (layer.kind === 'voice') {
    const glottal = Math.sin(phase) * .45 + Math.sin(phase * 2) * .19 + Math.sin(phase * 3.01) * .09
    const vowel = Math.sin(TAU * 710 * t) * .16 + Math.sin(TAU * 1160 * t) * .09
    value = glottal + vowel + grit * (layer.roughness ?? .55)
  }
  return value * envelope * layer.gain
}

function addLayer(left: Float32Array, right: Float32Array, layer: SoundLayer, options: RenderOptions) {
  const sr = options.sampleRate ?? AUDIO_RATE
  const random = rng(layer.seed ?? 197)
  const states: [{ low: number; slow: number }, { low: number; slow: number }] = [{ low: 0, slow: 0 }, { low: 0, slow: 0 }]
  const from = Math.max(0, Math.floor(layer.at * sr))
  const to = Math.min(left.length, Math.ceil((layer.at + layer.duration) * sr))
  const pan = layer.pan ?? 0
  for (let i = from; i < to; i++) {
    const t = i / sr - layer.at
    if (t < 0) continue
    for (let c = 0; c < 2; c++) {
      const target = c === 0 ? left : right
      target[i] += sample(layer, t, random, states[c], sr) * panGain(pan, c)
    }
  }
}

function reflections(left: Float32Array, right: Float32Array, bodySamples: number, options: RenderOptions) {
  const space = options.space ?? 'dry'
  if (space === 'dry') return
  const sr = options.sampleRate ?? AUDIO_RATE
  const dryL = left.slice(), dryR = right.slice()
  for (let i = bodySamples; i < left.length; i++) left[i] = right[i] = 0
  const delays = space === 'hall' ? [.071, .113, .177, .239, .331, .419, .557] : [.037, .073, .109, .157]
  delays.forEach((seconds, index) => {
    const delay = Math.round(seconds * sr), gain = (space === 'hall' ? .18 : .13) * Math.pow(.61, index)
    for (let i = delay; i < left.length; i++) {
      const l = dryL[i - delay], r = dryR[i - delay]
      if (options.channels === 1) left[i] = right[i] = left[i] + (l + r) * gain * .5
      else {
        left[i] += l * gain + r * gain * .37
        right[i] += r * gain + l * gain * .29
      }
    }
  })
}

/** Original PCM generation. No models, third-party recordings or unseeded noise. */
export function renderLayers(layers: SoundLayer[], options: RenderOptions): RenderedPcm {
  validateLayers(layers, options.duration)
  if (!Number.isFinite(options.duration) || options.duration <= 0 || options.duration > 30 || options.duration * (options.sampleRate ?? AUDIO_RATE) > 1_600_000) throw Error('Audio duration must fit a bounded 30-second recipe.')
  const sr = options.sampleRate ?? AUDIO_RATE
  const fade = options.loop ? Math.floor(sr * .75) : 0
  const space = options.space ?? 'dry'
  const duration = options.loop ? options.duration : Math.min(30, options.duration + (space === 'hall' ? 1.4 : space === 'room' ? .7 : 0))
  const left = new Float32Array(Math.ceil(duration * sr) + fade)
  const right = new Float32Array(left.length)
  const baseLength = Math.ceil(options.duration * sr)
  layers.forEach((layer) => addLayer(left, right, { ...layer, seed: layer.seed ?? 197 }, options))
  for (let i = 0; i < fade; i++) {
    const x = i / fade, mix = x * x * (3 - 2 * x)
    const offset = baseLength - fade + i
    if (offset < 0) continue
    left[offset] = left[offset] * (1 - mix) + left[i] * mix
    right[offset] = right[offset] * (1 - mix) + right[i] * mix
  }
  reflections(left, right, baseLength, options)
  const length = Math.ceil(duration * sr)
  let peak = 0, energy = 0
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < 2; c++) {
      const channel = c === 0 ? left : right
      peak = Math.max(peak, Math.abs(channel[i]))
      energy += channel[i] ** 2
    }
  }
  if (peak < 1e-6) throw Error('Recipe produced silence. Use an adaptive silence phase, not an empty asset.')
  const gain = .72 / peak
  for (let i = 0; i < length; i++) { left[i] *= gain; right[i] *= gain }
  return { left: left.slice(0, length), right: right.slice(0, length), sampleRate: sr, channels: options.channels, duration, peak: .72, rms: Math.sqrt(energy / (length * 2)) * gain }
}

/** 24-bit PCM WAV, stereo or mono, with a standards-compliant RIFF header. */
export function pcmToWav(pcm: RenderedPcm): ArrayBuffer {
  const bytes = Math.round(pcm.duration * pcm.sampleRate) * pcm.channels * 3
  const buffer = new ArrayBuffer(44 + bytes)
  const view = new DataView(buffer)
  const text = (at: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)) }
  text(0, 'RIFF'); view.setUint32(4, 36 + bytes, true); text(8, 'WAVE'); text(12, 'fmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, pcm.channels, true)
  view.setUint32(24, pcm.sampleRate, true); view.setUint32(28, pcm.sampleRate * pcm.channels * 3, true)
  view.setUint16(32, pcm.channels * 3, true); view.setUint16(34, AUDIO_BITS, true)
  text(36, 'data'); view.setUint32(40, bytes, true)
  let offset = 44
  for (let i = 0; i < Math.round(pcm.duration * pcm.sampleRate); i++) for (let c = 0; c < pcm.channels; c++) {
    const value = Math.round(Math.max(-1, Math.min(1, (c === 0 ? pcm.left : pcm.right)[i])) * 8388607)
    view.setUint8(offset++, value & 255); view.setUint8(offset++, (value >> 8) & 255); view.setUint8(offset++, (value >> 16) & 255)
  }
  return buffer
}

export function validateLayers(value: unknown, duration: number): SoundLayer[] {
  if (!Array.isArray(value) || !value.length || value.length > 12) throw Error('Audio needs 1–12 layers.')
  return value.map((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error(`Layer ${index + 1} is invalid.`)
    const l = raw as Record<string, unknown>
    if (!['air', 'tone', 'metal', 'wood', 'noise', 'heartbeat', 'voice', 'reverse'].includes(String(l.kind))) throw Error(`Layer ${index + 1}: unknown kind.`)
    for (const field of ['at', 'duration', 'gain', 'frequency']) if (typeof l[field] !== 'number' || !Number.isFinite(l[field])) throw Error(`Layer ${index + 1}: ${field} must be finite.`)
    if (Number(l.duration) <= 0 || Number(l.gain) <= 0 || Number(l.gain) > 1 || Number(l.frequency) < 15 || Number(l.frequency) > 10000 || Number(l.at) < 0 || Number(l.at) + Number(l.duration) > duration + .001) throw Error(`Layer ${index + 1}: values exceed the sound bounds.`)
    if (l.harmonics !== undefined && (!Array.isArray(l.harmonics) || l.harmonics.length > 6 || !l.harmonics.every((x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1))) throw Error(`Layer ${index + 1}: invalid harmonic gains.`)
    if (l.frequencyTo !== undefined && (typeof l.frequencyTo !== 'number' || l.frequencyTo < 15 || l.frequencyTo > 10000)) throw Error(`Layer ${index + 1}: invalid ending frequency.`)
    if (l.pan !== undefined && (typeof l.pan !== 'number' || Math.abs(l.pan) > 1)) throw Error(`Layer ${index + 1}: invalid pan.`)
    if (l.roughness !== undefined && (typeof l.roughness !== 'number' || l.roughness < 0 || l.roughness > 1)) throw Error(`Layer ${index + 1}: invalid roughness.`)
    if (l.rate !== undefined && (typeof l.rate !== 'number' || l.rate <= 0 || l.rate > 60)) throw Error(`Layer ${index + 1}: invalid rate.`)
    if (l.label !== undefined && (typeof l.label !== 'string' || l.label.length > 80)) throw Error(`Layer ${index + 1}: invalid label.`)
    if (l.envelope !== undefined && !['decay', 'sustain', 'rise', 'breath'].includes(String(l.envelope))) throw Error(`Layer ${index + 1}: invalid envelope.`)
    if (l.seed !== undefined && (!Number.isInteger(l.seed) || Number(l.seed) < 0 || Number(l.seed) > 1_000_000)) throw Error(`Layer ${index + 1}: invalid seed.`)
    return raw as SoundLayer
  })
}
