import { MAX_REEL_FRAMES, MAX_REEL_SECONDS } from './reelLimits'
import * as THREE from 'three'
import type { ReelOverlay, SceneConfig, Vec3 } from '../cinematic/types'
import { rng } from '../utils/random'
import type { Line } from '../story/StoryEngine'
import type { RootState } from '@react-three/fiber'
import * as player from '../app/player'
import { useStore } from '../state/store'
import { clock } from '../cinematic/clock'
import { cceFrame } from '../cce/runtime'
import { AudioManager } from '../audio/AudioManager.ts'
import { EPISODE } from '../story/catalog'

export type ReelSize = '720' | '1080' | '720-landscape' | '1080-landscape'
export interface ReelOptions { start: number; end: number; size: ReelSize; silent?: boolean; onProgress?: (done: number, total: number) => void; signal?: AbortSignal }
export interface ReelResult { url: string; file: string; frames: number; duration: number; silent: boolean }

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
const wavBytes = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onerror = () => reject(reader.error)
  reader.onload = () => resolve(String(reader.result).split(',')[1])
  reader.readAsDataURL(blob)
})
function dimensions(size: ReelSize) {
  return size === '1080' ? [1080, 1920] : size === '720' ? [720, 1280] : size === '1080-landscape' ? [1920, 1080] : [1280, 720]
}
function fit(ctx: CanvasRenderingContext2D, text: string, max: number, width: number) {
  let size = max
  while (ctx.measureText(text).width > width && size > 18) { size -= 2; ctx.font = `600 ${size}px system-ui` }
}
export function overlay(ctx: CanvasRenderingContext2D, w: number, h: number, marker: string | null, t: number, duration: number, endCard: boolean) {
  const caption = useStore.getState().caption
  ctx.fillStyle = `rgba(0,0,0,${Math.max(useStore.getState().blackout, cceFrame.blackout)})`
  ctx.fillRect(0, 0, w, h)
  if (cceFrame.text) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#eee7d8'; ctx.shadowColor = '#000'; ctx.shadowBlur = 12
    ctx.font = `600 ${Math.round(w / 10)}px "Cormorant Garamond", Georgia, serif`
    fit(ctx, cceFrame.text, Math.round(w / 9), w * .82)
    ctx.fillText(cceFrame.text, w / 2, h * .43, w * .82); ctx.shadowBlur = 0
  }
  if (cceFrame.flash) { ctx.fillStyle = `rgba(238,231,216,${cceFrame.flash})`; ctx.fillRect(0, 0, w, h) }
  if (marker) {
    ctx.font = `600 ${Math.round(w / 35)}px system-ui`; ctx.textAlign = 'center'; ctx.fillStyle = '#e6c490'
    ctx.fillText(marker, w / 2, w / 12)
  }
  const decision = endCard && t >= duration - 1.2
  const text = decision ? 'What would you do?' : caption?.text
  if (text && !decision && caption && 'captionStyle' in EPISODE && EPISODE.captionStyle === 'reel') {
    reelCaption(ctx, w, h, captionPhrase(text, (t - (caption.start ?? t)) / Math.max(caption.duration ?? 1, .1)))
  } else if (text) {
    const prefix = caption?.speaker && caption.speaker !== 'NARRATOR' ? `${caption.speaker}: ` : ''
    ctx.textAlign = 'center'; ctx.fillStyle = '#eee7d8'; ctx.shadowColor = '#000'; ctx.shadowBlur = 10
    ctx.font = `${decision ? 600 : 500} ${Math.round(w / (decision ? 14 : 22))}px "Cormorant Garamond", Georgia, serif`
    fit(ctx, prefix + text, Math.round(w / 18), w * .82)
    ctx.fillText(decision ? text : prefix + text, w / 2, h * (decision ? .73 : .8), w * .82)
    ctx.shadowBlur = 0
  }
  if (useStore.getState().showTitle) {
    ctx.fillStyle = '#ddd3be'; ctx.textAlign = 'center'; ctx.font = `600 ${Math.round(w / 22)}px "Cormorant Garamond", Georgia, serif`
    ctx.fillText(EPISODE.title, w / 2, h * .42)
    ctx.font = `500 ${Math.round(w / 45)}px system-ui`; ctx.fillStyle = '#b8b09f'
    ctx.fillText(EPISODE.subtitle, w / 2, h * .465, w * .9)
  }
}
const ease = (x: number) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3)
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}
/** Malo's pill: dark rounded tag, thin white outline, coloured badge on the left, white bold caps. Returns its width. */
function pill(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, text: string, badge?: string, color = '#3d8bff', alpha = 1, maxW = Infinity, frameW = Infinity) {
  ctx.save(); ctx.globalAlpha = alpha
  const measure = (k: number) => { ctx.font = `800 ${Math.round(k * .42)}px Montserrat, "Arial Black", system-ui`; return ctx.measureText(text.toUpperCase()).width + (badge ? k * .62 : 0) + k * .7 }
  while (measure(s) > maxW && s > 20) s *= .94
  const tw = ctx.measureText(text.toUpperCase()).width, bw = badge ? s * .62 : 0, w = tw + bw + s * .7, h = s * .82
  const margin = frameW === Infinity ? 0 : frameW * .04
  if (frameW !== Infinity) cx = Math.min(Math.max(cx, w / 2 + margin), frameW - w / 2 - margin)  // never off the edge of a phone
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fillStyle = 'rgba(14,16,20,.86)'; ctx.fill(); ctx.lineWidth = Math.max(1.5, s * .045); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke()
  if (badge) { ctx.beginPath(); ctx.arc(cx - w / 2 + s * .2 + bw / 2, cy, bw / 2, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.round(s * .36)}px Montserrat, "Arial Black", system-ui`; ctx.fillText(badge, cx - w / 2 + s * .2 + bw / 2, cy + 1) }
  ctx.font = `800 ${Math.round(s * .42)}px Montserrat, "Arial Black", system-ui`; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
  ctx.fillText(text.toUpperCase(), cx - w / 2 + s * .35 + bw, cy + 1)
  ctx.restore(); ctx.textBaseline = 'alphabetic'
  return w
}
export type Project = (v: Vec3) => [number, number] | null
/** Branch pill, VHS rewind, choice tags (leader line to a glowing dot on the object). Deterministic on t. */
export function reelUI(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, ui: ReelOverlay | undefined, project: Project) {
  if (!ui) return
  const s = w / 9
  for (const r of ui.rewinds ?? []) {
    const k = (t - r.at) / r.duration
    if (k < 0 || k > 1) continue
    const rand = rng(Math.floor(t * 30) + 7)
    ctx.fillStyle = 'rgba(20,24,40,.25)'; ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 5; i++) {  // tracking-error bands rolling up the frame
      const y = ((rand() + k * 2.3 + i * .21) % 1) * h, bh = h * (.012 + rand() * .035)
      ctx.fillStyle = `rgba(235,235,245,${.12 + rand() * .22})`; ctx.fillRect(0, y, w, bh)
      for (let j = 0; j < 40; j++) { ctx.fillStyle = `rgba(255,255,255,${rand() * .5})`; ctx.fillRect(rand() * w, y + rand() * bh, 4 + rand() * w * .08, 2) }
    }
    ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = s * .15
    ctx.font = `900 ${Math.round(s * .9)}px "Arial Black", system-ui`; ctx.textAlign = 'left'; ctx.fillText('◀◀', w * .07, h * .1)
    ctx.restore()
  }
  for (const p of ui.pills ?? []) {
    if (t < p.from || t > p.to) continue
    const a = Math.min(ease((t - p.from) / .25), ease((p.to - t) / .2))
    pill(ctx, w / 2, h * .07, s * .95, p.text, p.badge, p.color ?? '#e0453a', a, w * .9, w)
  }
  for (const tag of ui.tags ?? []) {
    // a docked tag clears when the next branch pill starts (Malo), unless it has its own `to`
    const until = tag.to ?? (tag.dock === undefined ? undefined : (ui.pills ?? []).map(p => p.from).filter(f => f > tag.dock!).sort((x, y) => x - y)[0])
    if (t < tag.from || (until !== undefined && t > until)) continue
    const pop = ease((t - tag.from) / .3), dock = tag.dock === undefined ? 0 : ease((t - tag.dock) / .45)
    const index = (ui.tags ?? []).filter(o => o.dock === tag.dock && o.from <= tag.from).length - 1
    const x = (tag.x + ((index ? .73 : .27) - tag.x) * dock) * w, y = (tag.y + (.15 - tag.y) * dock) * h
    // fit: a free tag may use 88% of the width, a docked one its half of the top row
    const k = .6 + .4 * pop, maxW = (w * .88 + (w * .45 - w * .88) * dock) / k, ps = s * (1 - .15 * dock)
    ctx.font = `800 ${Math.round(ps * .42)}px Montserrat, "Arial Black", system-ui`
    const half = Math.min(maxW, ctx.measureText(tag.label.toUpperCase()).width + (tag.badge ? ps * .62 : 0) + ps * .7) * k / 2
    const cx = Math.min(Math.max(x, half + w * .04), w - half - w * .04)
    const at = project(tag.anchor)
    if (at && dock < 1) {
      ctx.save(); ctx.globalAlpha = pop * (1 - dock)
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(2, s * .03); ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(at[0], at[1]); ctx.stroke()
      const g = ctx.createRadialGradient(at[0], at[1], 0, at[0], at[1], s * .32); g.addColorStop(0, tag.color); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(at[0], at[1], s * .32, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(at[0], at[1], s * .07, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    }
    ctx.save(); ctx.translate(cx, y); ctx.scale(k, k)
    pill(ctx, 0, 0, ps, tag.label, tag.badge, tag.color, pop, maxW)
    ctx.restore()
  }
}
/** The series end card, drawn after `overlay` so the scene's fade-to-black can't cover it. */
export function reelEnd(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, ui: ReelOverlay | undefined) {
  const s = w / 9
  for (const n of ui?.notes ?? []) {
    if (t < n.from || t > n.to) continue
    const a = Math.min(ease((t - n.from) / .35), ease((n.to - t) / .3))
    ctx.save(); ctx.globalAlpha = a * .62; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = a
    ctx.fillStyle = '#f2ebdc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = s * .2
    ctx.font = `800 ${Math.round(s * .5)}px Montserrat, "Arial Black", system-ui`
    const words = n.text.toUpperCase().split(' '), lines: string[] = []
    for (const word of words) { const last = lines.at(-1); if (last && ctx.measureText(`${last} ${word}`).width < w * .84) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word) }
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h * .36 + (i - (lines.length - 1) / 2) * s * .66))
    ctx.restore()
  }
  if (ui?.end && t >= ui.end.at) {
    ctx.save(); ctx.globalAlpha = ease((t - ui.end.at) / .8); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h)
    ctx.globalAlpha = ease((t - ui.end.at - .6) / 1.2); ctx.fillStyle = '#efe9dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `800 ${Math.round(s * .78)}px Montserrat, "Arial Black", system-ui`; ctx.fillText(ui.end.text, w / 2, h / 2)
    ctx.restore(); ctx.textBaseline = 'alphabetic'
  }
}
/** Projects world points through the film camera into export-canvas pixels (null when behind the camera). */
export function projector(camera: THREE.Camera, w: number, h: number): Project {
  const v = new THREE.Vector3()
  return ([x, y, z]) => { v.set(x, y, z).project(camera); return v.z > 1 ? null : [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h] }
}

/** Reel captions (measured play.malo style): 1–3 word phrases, heavy all-caps, ~62% height, popping with the voice. */
export function captionPhrase(line: string, progress: number) {
  const phrases: string[] = []
  let current: string[] = []
  for (const token of line.trim().split(/\s+/)) {
    current.push(token)
    if (current.length === 3 || /[.!?,;:”"…]$/.test(token)) { phrases.push(current.join(' ')); current = [] }
  }
  if (current.length) phrases.push(current.join(' '))
  let cursor = Math.min(Math.max(progress, 0), 1) * phrases.reduce((n, p) => n + p.length + 2, 0)
  for (const p of phrases) { cursor -= p.length + 2; if (cursor <= 0) return p }
  return phrases.at(-1) ?? line
}
function reelCaption(ctx: CanvasRenderingContext2D, w: number, h: number, phrase: string) {
  const words = phrase.toUpperCase()
  let size = Math.round(w / 11)
  ctx.font = `800 ${size}px Montserrat, "Arial Black", system-ui`
  while (ctx.measureText(words).width > w * .86 && size > 24) { size -= 2; ctx.font = `800 ${size}px Montserrat, "Arial Black", system-ui` }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .16; ctx.strokeStyle = 'rgba(10,14,18,.85)'
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = size * .35
  ctx.strokeText(words, w / 2, h * .62); ctx.shadowBlur = 0
  ctx.fillStyle = '#fbf7ee'; ctx.fillText(words, w / 2, h * .62)
  ctx.textBaseline = 'alphabetic'
}
function blob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Image capture failed.')), 'image/jpeg', .93))
}

/** Uses the composed film canvas; never the reference video or the director canvas. */
export async function exportReel(cfg: SceneConfig, lines: Line[], options: ReelOptions): Promise<ReelResult> {
  if (!Number.isFinite(options.start) || !Number.isFinite(options.end) || options.start < 0 || options.end <= options.start || options.end > cfg.duration + .001 || options.end - options.start > MAX_REEL_SECONDS) throw new Error(`Choose a clip within the scene, up to ${MAX_REEL_SECONDS} seconds.`)
  const state = (window as unknown as { filmR3f?: RootState }).filmR3f
  const canvas = document.querySelector('.st-preview canvas') as HTMLCanvasElement | null
  if (!state || !canvas || state.gl.domElement !== canvas) throw new Error('The film renderer is not ready. Try again in a moment.')
  const [width, height] = dimensions(options.size)
  const total = Math.round((options.end - options.start) * 30)
  if (total < 1 || total > MAX_REEL_FRAMES) throw new Error(`Clip must contain 1–${MAX_REEL_FRAMES} frames at 30 fps.`)
  const originalDpr = state.viewport.dpr
  const [preview] = [width / height]
  if (Math.abs(state.size.width / state.size.height - preview) > .02) throw new Error(`Set the preview to ${width > height ? '16:9' : '9:16'} so its aspect matches the export.`)
  const job = `reel-${crypto.randomUUID()}`
  const target = document.createElement('canvas'); target.width = width; target.height = height
  const ctx = target.getContext('2d', { alpha: false })!
  const endCard = cfg.props?.choreography?.endCard ?? false
  const originalTime = clock.t
  await document.fonts.ready
  player.setPaused(true)
  // Render the film at the export size; loading a scene re-applies the Stage's own dpr, so re-assert it every frame.
  const exportDpr = width / state.size.width
  const holdDpr = async () => { if (Math.abs(state.viewport.dpr - exportDpr) > 1e-3) { state.setDpr(exportDpr); await nextFrame() } }
  useStore.getState().set({ exportDpr })
  state.setDpr(exportDpr)
  await nextFrame(); await nextFrame()
  try {
    AudioManager.startFoleyCapture()
    for (let i = 0; i < total; i++) {
      if (options.signal?.aborted) throw new DOMException('Export cancelled.', 'AbortError')
      const t = options.start + i / 30
      if (i === 0) player.previewScene(cfg, t, lines)
      else player.step(t - clock.t)
      await holdDpr()
      await nextFrame(); await nextFrame()
      if (canvas.width < width * .98) throw new Error(`Film rendered at ${canvas.width}px wide, not ${width}px: refusing an upscaled export.`)
      ctx.drawImage(canvas, 0, 0, width, height)
      const marker = cfg.props?.referenceStudy?.showPlaceholders ? 'REFERENCE STUDY · UNRELEASED FRAMES' : cfg.props?.world?.image?.observation?.projection?.photoUrl ? 'DEPTH STUDY · RELATIVE 2.5D · PRIVATE' : null
      reelUI(ctx, width, height, t, cfg.props?.reel, projector(state.camera, width, height))
      overlay(ctx, width, height, marker, t, cfg.duration, endCard)
      reelEnd(ctx, width, height, t, cfg.props?.reel)
      const response = await fetch(`/__reel/frame?job=${job}&index=${i}`, { method: 'POST', body: await blob(target) })
      if (!response.ok) throw new Error(await response.text())
      options.onProgress?.(i + 1, total)
      await nextFrame()
    }
    const foley = AudioManager.finishFoleyCapture()
    const audio = await (await import('../audio/sceneMix')).renderSceneAudio(cfg, lines, { ...options, foley })
    const response = await fetch(`/__reel/encode?job=${job}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ job, sceneId: cfg.sceneId, frames: total, width, height, fps: 30, reference: !!cfg.props?.referenceStudy || !!cfg.props?.world?.image?.observation?.projection?.photoUrl, audio: audio ? await wavBytes(audio.blob) : undefined, audioPeak: audio?.peak }) })
    if (!response.ok) throw new Error(await response.text())
    return (await response.json()) as ReelResult
  } catch (error) {
    await fetch(`/__reel/cancel?job=${encodeURIComponent(job)}`, { method: 'POST' }).catch(() => undefined)
    throw error
  } finally {
    AudioManager.finishFoleyCapture()
    useStore.getState().set({ exportDpr: undefined })
    state.setDpr(originalDpr)
    player.previewScene(cfg, originalTime, lines)
    player.setPaused(true)
  }
}
