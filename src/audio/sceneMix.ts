import type { Cue, SceneConfig } from '../cinematic/types'
import type { Line } from '../story/StoryEngine'
import { sampleSceneCamera } from '../cinematic/curve'
import { paceLines } from '../cinematic/timeline'
import { expandTechniques } from '../cinematic/techniques'
import { compileCues } from '../cce/engine'
import { VOICES } from './voices'
import { SOUNDS } from './manifest'
import type { FoleyEvent } from './AudioManager'
import { voicePerformance } from './voiceMix'
import { MUSIC_STEMS } from './library'
import { scoreStemId, scoreRate, scorePhaseOffset, silenceAt } from './orchestration'
import { stemAutomation, ambienceAutomation } from './automation'
import { resolveVariation } from './variation'

type AmbienceEvent = { at: number; volume: number; fade?: number; action?: 'ambience' }
type SoundShot = { at: number; sound: string; position?: import('../cinematic/types').Vec3; volume?: number; rate?: number; duration?: number }

const SR = 44100
const decoded = new Map<string, AudioBuffer>()
let decodedBytes = 0
const DECODED_LIMIT = 128 * 1024 * 1024
const weight = (buffer: AudioBuffer) => buffer.length * buffer.numberOfChannels * Float32Array.BYTES_PER_ELEMENT
function cache(src: string, value: AudioBuffer) {
  decoded.delete(src); decoded.set(src, value)
  decodedBytes = [...decoded.values()].reduce((sum, item) => sum + weight(item), 0)
  while (decoded.size > 1 && decodedBytes > DECODED_LIMIT) {
    const [key, first] = decoded.entries().next().value as [string, AudioBuffer]
    decoded.delete(key); decodedBytes -= weight(first)
  }
}

async function buffer(src: string, ctx: BaseAudioContext) {
  const cached = decoded.get(src)
  if (cached) { cache(src, cached); return cached }
  const response = await fetch(src)
  if (!response.ok) throw new Error(`Audio unavailable: ${src}`)
  const value = await ctx.decodeAudioData(await response.arrayBuffer())
  cache(src, value)
  return value
}

async function decodedSound(id: string, ctx: BaseAudioContext) {
  const def = SOUNDS[id]
  if (!def) throw new Error(`Unknown sound: ${id}`)
  if (def.file) try { return await buffer(def.file, ctx) }
  catch { console.warn(`[audio] export falls back to synthesis for ${id}`) }
  const { synthUrl } = await import('./synth')
  return buffer(await synthUrl(def.synth), ctx)
}

function cuePosition(listener: AudioListener, at: number, position: number[], forward: number[]) {
  const length = Math.hypot(...forward)
  const direction = Number.isFinite(length) && length > 1e-6 ? forward.map(value => value / length) : [0, 0, -1]
  if (listener.positionX) {
    listener.positionX.setValueAtTime(position[0], at); listener.positionY.setValueAtTime(position[1], at); listener.positionZ.setValueAtTime(position[2], at)
    listener.forwardX.setValueAtTime(direction[0], at); listener.forwardY.setValueAtTime(direction[1], at); listener.forwardZ.setValueAtTime(direction[2], at)
    listener.upX.setValueAtTime(0, at); listener.upY.setValueAtTime(1, at); listener.upZ.setValueAtTime(0, at)
  } else {
    listener.setPosition(...position as [number, number, number]); listener.setOrientation(...direction as [number, number, number], 0, 1, 0)
  }
}

/** Offline authored mix, not the live rain scheduler or real-time Howler bus. */
export async function renderSceneAudio(cfg: SceneConfig, lines: Line[], options: { start: number; end: number; silent?: boolean; foley?: readonly FoleyEvent[] }) {
  if (options.silent) return null
  const duration = options.end - options.start, ctx = new OfflineAudioContext(2, Math.round(duration * SR), SR)
  const master = ctx.createGain(), duck = ctx.createGain(), background = ctx.createGain()
  background.gain.value = cfg.audio.backgroundVolume ?? 1
  background.connect(duck); duck.connect(master); master.connect(ctx.destination)
  const events = [...cfg.cues, ...expandTechniques(cfg.techniques), ...compileCues(cfg, cfg.props?.cce)].sort((a, b) => a.at - b.at)
  const beds = new Map<string, { volume: number; at?: number; action?: 'ambience' }>()
  cfg.audio.ambience.forEach(item => {
    if (item.sound === 'rain') beds.set('rain_body', { volume: item.volume * 0.85 })
    beds.set(item.sound, item)
  })
  const adaptive = cfg.audio.orchestration
  const stems = MUSIC_STEMS
  const ownedStems = new Set(adaptive?.enabled ? stems.map(stem => scoreStemId(adaptive.family, stem)) : [])
  if (cfg.audio.music && !adaptive?.enabled) beds.set(cfg.audio.music, { volume: 1 })
  if (adaptive?.enabled) for (const id of ownedStems) beds.set(id, { volume: 0 })
  for (const cue of events) if (cue.action === 'ambience' && !beds.has(cue.sound)) beds.set(cue.sound, { at: cue.at, action: cue.action, volume: 0 })

  const spatialize = (position: import('../cinematic/types').Vec3 | undefined, id: string) => {
    if (!position || !SOUNDS[id]?.spatial) return null
    const node = ctx.createPanner()
    node.panningModel = 'HRTF'; node.distanceModel = 'inverse'; node.refDistance = 3; node.rolloffFactor = 0.8
    node.setPosition(...position)
    return node
  }
  for (const [id, base] of beds) {
    const def = SOUNDS[id]
    if (!def) throw new Error(`Unknown score/ambience id: ${id}`)
    const source = ctx.createBufferSource(), output = ctx.createGain()
    const eventsFor: AmbienceEvent[] = [{ ...base, at: base.at ?? 0 }]
    const stem = stems.find(name => ownedStems.has(id) && adaptive && scoreStemId(adaptive.family, name) === id)
    if (stem && adaptive) for (const event of stemAutomation(adaptive, stem)) eventsFor.push({ ...event, action: 'ambience' })
    if (!adaptive?.enabled || !stem) for (const cue of events) if (cue.action === 'ambience' && cue.sound === id) eventsFor.push(cue)
    const authored = [...eventsFor]
    source.buffer = await decodedSound(id, ctx)
    source.loop = !!def.loop
    let volume = 0
    const levelAt = (time: number, from = eventsFor) => {
      for (const event of from) {
        const at = 'action' in event ? event.at : 0, old = volume
        if (time < at) break
        volume = event.volume * (def.volume ?? 1)
        const fade = 'fade' in event ? event.fade ?? 1.5 : 0
        if (fade > 0 && time < at + fade) volume = old + (volume - old) * Math.max(0, (time - at) / fade)
      }
      return volume
    }
    if (adaptive?.enabled && !stem) {
      for (const event of ambienceAutomation(adaptive)) {
        const volumeAtTime = levelAt(event.at, authored) / (def.volume ?? 1)
        eventsFor.push({ ...event, action: 'ambience', volume: volumeAtTime * event.volume })
      }
    }
    eventsFor.sort((a, b) => a.at - b.at)
    output.gain.setValueAtTime(levelAt(options.start), 0)
    for (const event of eventsFor) {
      if (event.at < options.start || event.at >= options.end) continue
      const at = event.at - options.start
      output.gain.setValueAtTime(levelAt(event.at), at)
      const fade = event.fade ?? (event.action ? 1.5 : 0)
      if (fade > 0) output.gain.linearRampToValueAtTime(event.volume * (def.volume ?? 1), at + fade)
      else output.gain.setValueAtTime(event.volume * (def.volume ?? 1), at)
    }
    output.gain.setValueAtTime(levelAt(options.end), duration)
    let position: import('../cinematic/types').Vec3 | undefined
    for (const cue of events) if (cue.action === 'sfx' && cue.sound === id) { position = cue.position; break }
    const pan = spatialize(position, id)
    source.connect(output)
    if (pan) output.connect(pan).connect(background)
    else output.connect(background)
    const at = base.at ?? 0
    const phase = stem ? ((scorePhaseOffset(id, adaptive, options.start) % source.buffer.duration) + source.buffer.duration) % source.buffer.duration : at > options.start ? 0 : ((options.start - at) * source.playbackRate.value % source.buffer.duration + source.buffer.duration) % source.buffer.duration
    if (stem && adaptive) {
      source.playbackRate.setValueAtTime(scoreRate(id, adaptive, options.start), 0)
      for (const event of stemAutomation(adaptive, stem)) if (event.at >= options.start && event.at < options.end) {
        const offset = event.at - options.start
        if (event.fade > 0) source.playbackRate.linearRampToValueAtTime(scoreRate(id, adaptive, event.at), offset)
        else source.playbackRate.setValueAtTime(scoreRate(id, adaptive, event.at), offset)
      }
    }
    source.start(Math.max(0, at - options.start), phase)
  }

  const scoreShots: SoundShot[] = (adaptive?.beats ?? []).filter(beat => beat.state === 'jumpscare' && beat.impact).map(beat => ({ at: beat.at, sound: resolveVariation(beat.impact!, { key: `${adaptive!.seed}:${beat.id}` }), position: beat.position, volume: .42 * (adaptive!.master ?? .65), duration: beat.impactDuration ?? .85 }))
  const shots: SoundShot[] = [...events.filter((cue): cue is Extract<Cue, { action: 'sfx' }> => cue.action === 'sfx'), ...(options.foley ?? []), ...scoreShots]
  for (const cue of shots) {
    if (cue.at >= options.end || !SOUNDS[cue.sound] || silenceAt(adaptive, cue.at)) continue
    const nextSilence = adaptive?.beats.find(beat => (beat.state === 'silence' || beat.muffle) && beat.at > cue.at)?.at
    if (nextSilence !== undefined && nextSilence <= options.start) continue
    const def = SOUNDS[cue.sound], at = cue.at - options.start, rate = cue.rate ?? 1
    const audio = await decodedSound(cue.sound, ctx)
    const offset = Math.max(0, -at) * rate
    if (!def.loop && offset >= audio.duration) continue
    const source = ctx.createBufferSource(), level = ctx.createGain(), pan = spatialize(cue.position, cue.sound)
    source.buffer = audio; source.loop = !!def.loop; source.playbackRate.value = rate
    level.gain.value = (cue.volume ?? 1) * (def.volume ?? 1)
    source.connect(level)
    if (pan) level.connect(pan).connect(master)
    else level.connect(master)
    source.start(Math.max(0, at), def.loop ? (offset % audio.duration) : offset)
    const cutoff = Math.min(...[cue.duration === undefined ? Infinity : at + cue.duration, nextSilence === undefined ? Infinity : nextSilence - options.start])
    if (cutoff > 0 && Number.isFinite(cutoff)) source.stop(cutoff)
  }

  for (let at = 0; at <= duration; at += 0.05) {
    const camera = sampleSceneCamera(cfg.shots, options.start + at)
    const forward = camera.aim.map((value, index) => value - camera.position[index])
    cuePosition(ctx.listener, at, camera.position, forward)
  }

  for (const event of options.foley ?? []) if (event.listenerPosition && event.listenerForward && event.at >= options.start && event.at < options.end) {
    cuePosition(ctx.listener, event.at - options.start, event.listenerPosition, event.listenerForward)
  }

  const timed = paceLines(lines).timed
  for (const line of timed.filter(line => !line.silent)) {
    if (!line.vo) continue
    const clip = VOICES[line.vo]
    if (!clip) continue
    const at = line.at + options.start * -1
    if (at < -clip.duration || at >= duration) continue
    const source = ctx.createBufferSource(), level = ctx.createGain()
    source.buffer = await buffer(clip.src, ctx); level.gain.value = voicePerformance(clip).volume
    source.connect(level).connect(master)
    source.start(Math.max(0, at), Math.max(0, -at))
    const start = Math.max(0, at), end = Math.min(duration, at + clip.duration)
    duck.gain.setValueAtTime(1, start)
    duck.gain.setTargetAtTime(cfg.audio.ducking ?? 0.7, start, 0.045)
    duck.gain.setTargetAtTime(1, end, 0.055)
  }

  if (!beds.size && !shots.length && !timed.some(line => line.vo && VOICES[line.vo])) return null
  const rendered = await ctx.startRendering()
  let peak = 0
  for (let channel = 0; channel < rendered.numberOfChannels; channel++) for (const sample of rendered.getChannelData(channel)) peak = Math.max(peak, Math.abs(sample))
  if (peak > 0.8) for (let channel = 0; channel < rendered.numberOfChannels; channel++) {
    const data = rendered.getChannelData(channel), scale = 0.8 / peak
    for (let i = 0; i < data.length; i++) data[i] *= scale
  }
  const { toWav } = await import('./synth')
  return { blob: toWav(rendered), peak: Math.min(peak, 0.8), duration, foleyCount: options.foley?.length ?? 0 }
}
