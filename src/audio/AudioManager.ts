import { Howl, Howler } from 'howler'
import { SOUNDS } from './manifest.ts'
import { synthUrl } from './synth.ts'
import { LIBRARY_BY_ID, MUSIC_STEMS, type MusicFamily, type MusicState } from './library.ts'
import { resolveVariation, type SoundEventOptions } from './variation.ts'
import { sampleScore, scoreStemId, scorePhaseOffset, type AdaptiveScorePlan } from './orchestration.ts'
import { clock } from '../cinematic/clock.ts'
import type { Vec3, SceneConfig } from '../cinematic/types'
import type { VoiceClip } from './voices'
import { voicePerformance } from './voiceMix.ts'

const howls = new Map<string, Howl>()
const pendingLoads = new Map<string, Promise<Howl>>()
const loops = new Map<string, number>()
let audioEpoch = 0
let captureFoley = false
let foleyEvents: FoleyEvent[] = []
let completedFoley: FoleyEvent[] = []

export interface FoleyEvent {
  at: number
  sound: string
  position?: Vec3
  volume: number
  rate: number
  listenerPosition?: Vec3
  listenerForward?: Vec3
}
const ambienceLevels = new Map<string, number>()
const bedIntent = new Map<string, { volume: number; kind: 'ambience' | 'music' }>()
const stemRates = new Map<string, number>()
const liveShots = new Map<string, { h: Howl; pid: number; startedAt: number; duration?: number }>()
let ambienceScale = 1
let adaptiveFamily: MusicFamily | null = null
let adaptiveState: MusicState | null = null
let adaptiveKey = '', adaptiveTime = 0, adaptiveBeat = -1
let activePlan: AdaptiveScorePlan | undefined
let listenerState: { position: Vec3; forward: Vec3 } | undefined
let scorePhase = 0
let scoreMuffle = false
const voiceLoads = new Map<string, Promise<Howl>>()
const voiceHowls = new Map<string, Howl>()
const voiceFailures = new Set<string>()
let duckVoice = false
let backgroundScale = 1
let duckLevel = 0.7
let voiceSerial = 0
let voicePaused = false
let musicId: string | null = null
let auditionState: { id: string; element: HTMLAudioElement } | undefined
let activeVoice: { clip: VoiceClip; at: number; playId?: number } | undefined
let timedVoice: { clip: VoiceClip; at: number } | undefined

function setDucking(value: boolean) {
  if (duckVoice === value) return
  duckVoice = value
  for (const [id, volume] of ambienceLevels) {
    const pid = loops.get(id)
    if (pid === undefined) continue
    const h = howls.get(id)
    if (h) h.fade(h.volume(pid) as number, volume * (value ? duckLevel : 1), 180, pid)
  }
}

function stopExpiredShots() {
  for (const [key, shot] of liveShots) if (shot.duration !== undefined && clock.t - shot.startedAt >= shot.duration) { shot.h.stop(shot.pid); liveShots.delete(key) }
}

function stopVoice() {
  voiceSerial++
  const active = activeVoice
  activeVoice = undefined
  setDucking(false)
  if (!active) return
  const h = voiceHowls.get(active.clip.src)
  if (active.playId !== undefined && h) h.stop(active.playId)
}

function voiceAt(clip: VoiceClip | undefined, at: number) {
  if (scrubbing || voicePaused || !clip || at < 0 || at >= clip.duration) return stopVoice()
  if (voicePaused) return
  if (activeVoice?.clip.id !== clip.id) stopVoice()
  if (!activeVoice) activeVoice = { clip, at }
  const active = activeVoice
  active.at = at
  setDucking(true)
  const serial = voiceSerial
  const h = voiceHowls.get(clip.src)
  if (!h) {
    if (voiceFailures.has(clip.src)) return stopVoice()
    if (!voiceLoads.has(clip.src)) {
      voiceLoads.set(clip.src, load(clip.src, false, false).then((loaded) => {
        voiceHowls.set(clip.src, loaded)
        return loaded
      }).catch((error) => {
        voiceLoads.delete(clip.src)
        voiceFailures.add(clip.src)
        console.warn(`[audio] voice unavailable: ${clip.src}`, error)
        if (serial === voiceSerial) stopVoice()
        throw error
      }))
    }
    void voiceLoads.get(clip.src)!.catch(() => {})
    return
  }
  const end = Math.min(clip.duration, h.duration())
  if (at >= end) return stopVoice()
  if (active.playId === undefined || !h.playing(active.playId)) {
    const pid = h.play()
    active.playId = pid
    h.volume(voicePerformance(clip).volume, pid)
    h.seek(at, pid)
    h.once('end', () => { if (activeVoice === active) stopVoice() }, pid)
  } else if (Math.abs(Number(h.seek(active.playId)) - at) > 0.08) h.seek(at, active.playId)
}

// Live rain: random one-shot drops + slow gusts on the beds, so rain never audibly repeats.
const DROPS: [string, number][] = [['drop_asphalt', 0.5], ['drop_leaf', 0.3], ['drop_puddle', 0.15], ['drip_tin', 0.05]]
const IN_DOOR_DROPS: [string, number][] = [['drip_tin', 0.9], ['drop_puddle', 0.1]]
let rainLevel = 0
let rainIndoors = false
const houseRainIds = new Set(['house_rain', 'house_rain_indoor'])
let rainGenerated = false
let scrubbing = false
let rainTimer: ReturnType<typeof setTimeout> | undefined
function dropLoop() {
  if (rainSample() <= 0 || scrubbing || scoreMuffle || rainGenerated) return (rainTimer = undefined)
  let r = Math.random()
  const drops = rainIndoors ? IN_DOOR_DROPS : DROPS
  let id = drops[0][0]
  for (const [d, w] of drops) if ((r -= w) < 0) { id = d; break }
  const h = howls.get(id)
  if (h) {
    const level = rainSample() * (rainIndoors ? 0.16 : 0.08) + Math.random() * Math.random() * rainSample() * 0.24
    const pid = playLoadedSfx(id, level, undefined, 1)
    if (pid === undefined) return
    h.volume(level, pid)
    h.stereo(Math.random() * 1.8 - 0.9, pid)
    h.rate(0.8 + Math.random() * 0.45, pid)
  }
  // Gusts: the beds drift around their set level.
  for (const bed of ['rain', 'rain_body']) {
    const pid = loops.get(bed)
    if (pid !== undefined && Math.random() < 0.08) howls.get(bed)?.fade(howls.get(bed)!.volume(pid) as number, rainSample() * (bed === 'rain' ? 1 : 0.85) * (0.75 + Math.random() * 0.4), 1800, pid)
  }
  rainTimer = setTimeout(dropLoop, 25 + Math.random() * 140)
}

function load(src: string, loop: boolean, isSynth: boolean) {
  return new Promise<Howl>((resolve, reject) => {
    const h: Howl = new Howl({
      src: [src],
      format: isSynth ? ['wav'] : undefined,
      loop,
      preload: true,
      onload: () => resolve(h),
      onloaderror: (_, e) => reject(e),
    })
  })
}

async function loadSound(id: string) {
  const def = SOUNDS[id]
  if (def.file) {
    try {
      return await load(def.file, !!def.loop, false)
    } catch {
      console.warn(`[audio] ${def.file} failed, using synth for "${id}"`)
    }
  }
  return load(await synthUrl(def.synth), !!def.loop, true)
}

function ensureSound(id: string): Promise<Howl> {
  const existing = howls.get(id)
  if (existing) return Promise.resolve(existing)
  if (!SOUNDS[id]) return Promise.reject(new Error(`Unknown sound: ${id}`))
  const pending = pendingLoads.get(id)
  if (pending) return pending
  const task = loadSound(id).then((h) => { howls.set(id, h); pendingLoads.delete(id); return h }).catch((error) => { pendingLoads.delete(id); throw error })
  pendingLoads.set(id, task)
  return task
}

function playLoadedSfx(id: string, volume: number, position: Vec3 | undefined, rate: number, duration?: number) {
  const h = howls.get(id), def = SOUNDS[id]
  if (!h || !def) return
  const pid = h.play()
  if (def.loop) h.loop(true, pid)
  if (scoreMuffle) { h.stop(pid); return pid }
  h.volume(volume * (def.volume ?? 1), pid)
  if (rate !== 1) h.rate(rate, pid)
  if (position && def.spatial) spatialize(h, pid, position)
  const key = `${id}:${pid}`
  liveShots.set(key, { h, pid, startedAt: clock.t, duration })
  if (!def.loop) h.once('end', () => liveShots.delete(key), pid)
  return pid
}

function setScoreMuffle(value: boolean) {
  if (scoreMuffle === value) return
  scoreMuffle = value
  if (value) {
    for (const { h, pid } of liveShots.values()) h.stop(pid)
    liveShots.clear()
  }
}

function resetAdaptive() {
  if (adaptiveFamily) for (const stem of MUSIC_STEMS) AudioManager.ambienceBed(scoreStemId(adaptiveFamily, stem), 0, .5, undefined, 'music')
  adaptiveFamily = null; adaptiveState = null; adaptiveKey = ''; adaptiveTime = 0; adaptiveBeat = -1
  activePlan = undefined; scorePhase = 0
  for (const [id, pid] of loops) if (stemRates.has(id)) howls.get(id)?.rate(1, pid)
  stemRates.clear()
  ambienceScale = 1
  setScoreMuffle(false)
}

function rainSample() { return rainLevel * ambienceScale }

function spatialize(h: Howl, playId: number, p: Vec3) {
  h.pannerAttr({ panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 3, rolloffFactor: 0.8 }, playId)
  h.pos(p[0], p[1], p[2], playId)
}

export const AudioManager = {
  /** Must be called from a user gesture (tap) so mobile browsers allow playback. */
  async init() {
    Howler.autoUnlock = true
    voiceFailures.clear()
    await Promise.all(Object.keys(SOUNDS).filter((id) => !LIBRARY_BY_ID.has(id)).map((id) => ensureSound(id)))
  },

  sfx(id: string, volume = 1, position?: Vec3, rate = 1, options: SoundEventOptions = {}) {
    const sound = resolveVariation(id, options)
    if (!SOUNDS[sound]) return console.warn(`[audio] unknown sound "${sound}"`)
    const epoch = audioEpoch
    if (captureFoley && (id === 'footstep' || id === 'footstep_wood' || id === 'house_steps' || id === 'house_steps_wood' || options.group?.startsWith('footstep:'))) foleyEvents.push({ at: clock.t, sound, position, volume, rate, listenerPosition: listenerState?.position, listenerForward: listenerState?.forward })
    if (scoreMuffle || scrubbing) return
    if (howls.has(sound)) return playLoadedSfx(sound, volume, position, rate, options.duration)
    void ensureSound(sound).then(() => {
      if (epoch === audioEpoch && !scrubbing && !scoreMuffle) playLoadedSfx(sound, volume, position, rate, options.duration)
    }).catch((error) => console.warn(`[audio] unable to play "${sound}"`, error))
  },

  /** Starts (or retargets) a looping bed. volume 0 fades it out and stops it. */
  ambience(id: string, volume: number, fade = 1.5, position?: Vec3) {
    if (id === 'rain' || id === 'rain_indoor' || houseRainIds.has(id)) {
      if (volume > 0) rainIndoors = id === 'rain_indoor' || id === 'house_rain_indoor'
      rainGenerated = houseRainIds.has(id) && volume > 0
      rainLevel = volume
      if (rainSample() > 0 && !rainTimer) dropLoop()
      if (id === 'rain' || id === 'rain_indoor') {
        ambienceLevels.set('rain_body', !rainIndoors ? rainSample() * 0.85 : 0)
        AudioManager.ambienceBed('rain_body', !rainIndoors ? volume * 0.85 : 0, fade)
      } else AudioManager.ambienceBed('rain_body', 0, fade)
    }
    AudioManager.ambienceBed(id, volume, fade, position)
  },

  score(id: string | null) {
    if (adaptiveFamily) resetAdaptive()
    if (musicId && musicId !== id) AudioManager.ambienceBed(musicId, 0, 1.8, undefined, 'music')
    if (musicId !== id) scorePhase = 0
    musicId = id
    if (id) AudioManager.ambienceBed(id, 1, 2.5, undefined, 'music')
  },

  adaptScore(plan: AdaptiveScorePlan | undefined, time: number, seek = false) {
    stopExpiredShots()
    const score = sampleScore(plan, time)
    if (!score) return resetAdaptive()
    activePlan = plan
    scorePhase = time
    const seeking = seek || time + 1e-6 < adaptiveTime
    if (adaptiveFamily && adaptiveFamily !== score.family) for (const stem of MUSIC_STEMS) AudioManager.ambienceBed(scoreStemId(adaptiveFamily, stem), 0, seeking ? 0 : 1.2, undefined, 'music')
    const transition = seeking ? 0 : score.progress > 0 ? Math.max(.06, score.beat.transition / 8) : Math.min(1.8, score.beat.transition)
    const key = `${score.family}:${score.index}:${score.progress.toFixed(2)}:${seeking}`
    adaptiveFamily = score.family
    if (key !== adaptiveKey) {
      for (const stem of MUSIC_STEMS) {
        const id = scoreStemId(score.family, stem)
        if (stem === 'pulse') stemRates.set(id, score.mix.tempo)
        AudioManager.ambienceBed(id, score.mix[stem], transition, undefined, 'music')
      }
      if (ambienceScale !== score.mix.ambience) {
        ambienceScale = score.mix.ambience
        for (const [id, desired] of bedIntent) if (desired.kind === 'ambience') AudioManager.ambienceBed(id, desired.volume, transition)
      }
      adaptiveKey = key
    }
    adaptiveState = score.state
    setScoreMuffle(score.muffle)
    if (!seeking) for (const beat of plan!.beats) {
      if (beat.at <= adaptiveTime || beat.at > time || beat.state !== 'jumpscare' || !beat.impact) continue
      AudioManager.sfx(beat.impact, .42 * (plan!.master ?? .65), beat.position, undefined, { key: `${plan!.seed}:${beat.id}`, duration: beat.impactDuration ?? .85 })
    }
    adaptiveTime = time
    adaptiveBeat = score.index
    if (rainSample() > 0 && !scrubbing && !scoreMuffle && !rainTimer) dropLoop()
  },

  ambienceBed(id: string, volume: number, fade = 1.5, position?: Vec3, kind: 'ambience' | 'music' = 'ambience') {
    const h = howls.get(id), def = SOUNDS[id]
    if (!def) return console.warn(`[audio] unknown sound "${id}"`)
    bedIntent.set(id, { volume, kind })
    ambienceLevels.set(id, volume * (def.volume ?? 1) * (kind === 'ambience' ? ambienceScale : 1) * backgroundScale)
    if (!h) {
      if (volume !== 0) void ensureSound(id).then(() => {
        const desired = bedIntent.get(id)
        if (desired) AudioManager.ambienceBed(id, desired.volume, fade, position, desired.kind)
      }).catch((error) => console.warn(`[audio] unable to load bed "${id}"`, error))
      return
    }
    let pid = loops.get(id)
    if (volume === 0 && fade === 0) {
      if (pid !== undefined) h.stop(pid)
      loops.delete(id)
      return
    }
    if (pid === undefined) {
      if (volume === 0) return
      pid = h.play()
      h.volume(0, pid)
      loops.set(id, pid)
      if (kind === 'music' && def.loop && h.duration() > 0) h.seek(scorePhaseOffset(id, activePlan, scorePhase) % h.duration(), pid)
      if (position && SOUNDS[id].spatial) spatialize(h, pid, position)
    }
    const target = volume * (SOUNDS[id].volume ?? 1) * (kind === 'ambience' ? ambienceScale : 1) * backgroundScale * (duckVoice ? duckLevel : 1)
    h.fade(h.volume(pid) as number, target, fade * 1000, pid)
    if (stemRates.has(id)) h.rate(stemRates.get(id) ?? 1, pid)
    if (volume === 0) {
      const p = pid
      h.once('fade', () => { h.stop(p); loops.delete(id) }, p)
    }
  },

  /** Instant volume for a running loop — used to sync the tube hum with its flicker. */
  loopVolume(id: string, volume: number) {
    const pid = loops.get(id)
    if (pid !== undefined) howls.get(id)?.volume(volume * (SOUNDS[id].volume ?? 1) * (duckVoice ? duckLevel : 1) * backgroundScale, pid)
  },

  listener(pos: Vec3, forward: Vec3) {
    listenerState = { position: [...pos], forward: [...forward] }
    const context = Howler.ctx
    if (!context || context.state !== 'running') return
    try {
      Howler.pos(pos[0], pos[1], pos[2])
      Howler.orientation(forward[0], forward[1], forward[2], 0, 1, 0)
    } catch { /* AudioContext may be torn down during navigation or hot reload. */ }
  },

  hasLoop(id: string) {
    return loops.has(id)
  },

  getRainState() {
    return { indoors: rainIndoors, level: rainSample(), generated: rainGenerated, dropScheduler: rainTimer !== undefined }
  },

  getBackgroundState() {
    return { scale: backgroundScale, duckLevel, ducked: duckVoice, beds: [...loops].map(([id, pid]) => ({ id, volume: howls.get(id)?.volume(pid), playing: !!howls.get(id)?.playing(pid) })) }
  },

  getImpactState() {
    return [...liveShots].filter(([, shot]) => shot.duration !== undefined).map(([key, shot]) => ({ id: key.split(':')[0], duration: shot.duration, elapsed: Math.max(0, clock.t - shot.startedAt), playing: shot.h.playing(shot.pid) }))
  },

  getScoreState() {
    if (adaptiveFamily) {
      const stems = MUSIC_STEMS.map((stem) => scoreStemId(adaptiveFamily!, stem))
      return { id: `adaptive:${adaptiveFamily}:${adaptiveState}`, state: adaptiveState, phase: adaptiveBeat, duration: LIBRARY_BY_ID.get(scoreStemId(adaptiveFamily, 'air'))?.duration ?? 24, time: adaptiveTime, playing: stems.some(id => { const pid = loops.get(id); return pid !== undefined && !!howls.get(id)?.playing(pid) }), level: Math.max(0, ...stems.map(id => ambienceLevels.get(id) ?? 0)), muted: (Howler as unknown as { _muted?: boolean })._muted === true, context: Howler.ctx?.state ?? 'unavailable', ambience: ambienceScale, muffle: scoreMuffle }
    }
    const h = musicId ? howls.get(musicId) : undefined
    const pid = musicId ? loops.get(musicId) : undefined
    return musicId ? { id: musicId, duration: h?.duration() ?? 0, time: clock.t, playing: pid !== undefined && !!h?.playing(pid), level: ambienceLevels.get(musicId) ?? 0, muted: (Howler as unknown as { _muted?: boolean })._muted === true, context: Howler.ctx?.state ?? 'unavailable' } : null
  },

  /** Native media preview stays independent of Howler's muted scene bus. */
  audition(id: string, volume = 0.85, source?: { url: string; loop: boolean }) {
    AudioManager.stopAudition()
    const def = SOUNDS[id]
    if (!def && !source) return console.warn(`[audio] unknown audition sound "${id}"`)
    if (source && (typeof source.url !== 'string' || (!source.url.startsWith('blob:') && !source.url.startsWith('/audio/')))) return console.warn('[audio] unsupported local audition URL')
    const element = new Audio(source?.url || def?.file || '')
    element.dataset.soundPreview = id
    element.loop = source?.loop ?? !!def?.loop
    element.volume = Math.max(0, Math.min(1, volume))
    element.style.display = 'none'
    document.body.appendChild(element)
    auditionState = { id, element }
    const synth = async () => {
      if (auditionState?.element !== element) return
      try { await synthUrl(def!.synth).then((src) => { element.src = src; return element.play() }) }
      catch (error) { console.warn(`[audio] audition failed for "${id}"`, error); AudioManager.stopAudition() }
    }
    if (source?.url || def?.file) void element.play().catch(() => {
      if (auditionState?.element !== element) return
      if (source) { console.warn('[audio] custom recipe audition failed'); AudioManager.stopAudition(); return }
      void synth()
    })
    else void synth()
    return element
  },

  stopAudition() {
    const current = auditionState
    if (!current) return
    auditionState = undefined
    current.element.pause()
    current.element.remove()
  },

  setAuditionVolume(volume: number) {
    if (auditionState) auditionState.element.volume = Math.max(0, Math.min(1, volume))
  },

  getAuditionState() {
    if (!auditionState) return null
    return { id: auditionState.id, playing: !auditionState.element.paused, paused: auditionState.element.paused, seconds: auditionState.element.currentTime, src: auditionState.element.src, volume: auditionState.element.volume }
  },

  syncMusic(time: number) {
    scorePhase = Math.max(0, time)
    for (const [id, intent] of bedIntent) {
      if (intent.kind !== 'music') continue
      const pid = loops.get(id), h = howls.get(id)
      if (pid !== undefined && h && h.duration() > 0) h.seek(scorePhaseOffset(id, activePlan, scorePhase) % h.duration(), pid)
    }
  },

  startFoleyCapture() {
    foleyEvents = []
    completedFoley = []
    captureFoley = true
  },

  finishFoleyCapture(): FoleyEvent[] {
    if (!captureFoley) return completedFoley
    captureFoley = false
    completedFoley = [...foleyEvents]
    return completedFoley
  },

  getFoleyTrace() { return completedFoley },

  /** Timeline seeks update beds silently without firing one-shots or restartable rain drops. */
  setSceneMix(audio: Pick<SceneConfig['audio'], 'backgroundVolume' | 'ducking'>) {
    backgroundScale = Number.isFinite(audio.backgroundVolume) ? Math.max(0, Math.min(1, audio.backgroundVolume!)) : 1
    duckLevel = Number.isFinite(audio.ducking) ? Math.max(0, Math.min(1, audio.ducking!)) : .7
    for (const [id, intent] of bedIntent) AudioManager.ambienceBed(id, intent.volume, .12, undefined, intent.kind)
  },

  setScrubbing(value: boolean) {
    scrubbing = value
    if (value) {
      stopVoice()
      for (const { h, pid } of liveShots.values()) h.stop(pid)
      liveShots.clear()
    }
    if (!value && rainLevel > 0 && !rainTimer) dropLoop()
  },

  voiceAt(clip: VoiceClip | undefined, offset: number) {
    voiceAt(clip, offset)
  },

  stopVoice,

  setVoicePaused(value: boolean) {
    voicePaused = value
    if (!value) return
    setDucking(false)
    const active = activeVoice
    if (active?.playId !== undefined) voiceHowls.get(active.clip.src)?.pause(active.playId)
  },

  setVoiceTiming(clip: VoiceClip | undefined, at: number) {
    if (!clip || !Number.isFinite(at) || at < 0 || at >= clip.duration) { timedVoice = undefined; return }
    if (timedVoice?.clip.id === clip.id) timedVoice.at = at
    else timedVoice = { clip, at }
  },

  getVoiceTiming() {
    const active = timedVoice
    return { id: active?.clip.id, voice: active?.clip.id.split('/').at(-1), speaker: active?.clip.speaker, offset: active?.at ?? 0 }
  },

  getVoiceState() {
    const active = activeVoice
    return {
      id: active?.clip.id,
      voice: active?.clip.id.split('/').at(-1),
      speaker: active?.clip.speaker,
      offset: active?.at ?? 0,
      playing: !!active && active.playId !== undefined && !!voiceHowls.get(active.clip.src)?.playing(active.playId),
      ducked: duckVoice,
      ...active ? voicePerformance(active.clip) : {},
    }
  },

  stopAll() {
    timedVoice = undefined
    audioEpoch++
    AudioManager.stopAudition()
    if (!captureFoley) foleyEvents = []
    resetAdaptive()
    stopVoice()
    voicePaused = false
    rainLevel = 0
    rainGenerated = false
    backgroundScale = 1
    duckLevel = .7
    if (rainTimer) clearTimeout(rainTimer)
    rainTimer = undefined
    loops.forEach((pid, id) => howls.get(id)?.stop(pid))
    loops.clear()
    ambienceLevels.clear()
    bedIntent.clear()
    stemRates.clear()
    liveShots.clear()
    musicId = null
    howls.forEach((h) => h.stop())
  },

  mute(m: boolean) {
    Howler.mute(m)
  },
}
