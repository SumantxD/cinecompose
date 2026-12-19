import type { SceneConfig } from '../cinematic/types'
import type { Line } from '../story/StoryEngine'
import { clock } from '../cinematic/clock'
import * as player from '../app/player'
import { useStore } from '../state/store'
import { AudioManager, type FoleyEvent } from '../audio/AudioManager'
import { linesForScene } from '../studio/lines'
import { renderSceneAudio } from '../audio/sceneMix'
import { overlay } from '../studio/exportReel'
import type { RootState } from '@react-three/fiber'
import plan from './decision-rewind.json'

interface Capture { sceneId: string; job: string; startAt: number; frames: number; at: number[]; cfg: SceneConfig; lines: Line[]; foley: FoleyEvent[]; audioPeak?: number; file?: string }
type Store = ReturnType<typeof useStore.getState>
type Chunk = { frames: number; speed?: number; video: string; audio: Blob; label?: string; rewind?: boolean; proof: Record<string, unknown> }
const next = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const b64 = (blob: Blob) => new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(reader.error); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(blob) })

async function post(action: string, init: RequestInit) {
  const response = await fetch('/__reel/' + action, init)
  if (!response.ok) throw Error(await response.text())
  return response.json()
}

export async function exportDecisionRewind(onProgress: (message: string) => void) {
  if (plan.episodeId !== 'house-in-rain') throw Error('Choose The House in the Rain before exporting this decision Reel.')
  const source = document.querySelector<HTMLCanvasElement>('.st-preview canvas') ?? document.querySelector<HTMLCanvasElement>('.app canvas')
  const state = (window as unknown as { filmR3f?: RootState; r3f?: RootState }).filmR3f ?? (window as unknown as { r3f?: RootState }).r3f
  if (!source || !state) throw Error('The film renderer is not ready.')
  const originalTime = clock.t, originalScene = player.scene, originalPaused = player.paused, originalMuted = useStore.getState().muted
  const canvas = document.createElement('canvas'); canvas.width = plan.width; canvas.height = plan.height
  const ctx = canvas.getContext('2d', { alpha: false })!
  const prefix = `house-rewind-${Date.now()}`, chunks: Chunk[] = []
  let choiceFrame = ''
  const choices: Store['choices'] = []
  const progressBlock = document.createElement('div')
  progressBlock.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#09101599;pointer-events:auto;display:grid;place-items:center;color:#d5c59c;font:18px system-ui'
  document.body.appendChild(progressBlock)
  const report: { scene: string; realChoice?: number; frames: number; foley: number; noDeathShown?: boolean }[] = []
  const image = () => new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Portrait frame capture failed.')), 'image/jpeg', .94))
  function editorial(text: string, subtitle = '') {
    if (!text && !subtitle) return
    ctx.textAlign = 'center'; ctx.shadowColor = '#000'; ctx.shadowBlur = 15
    ctx.fillStyle = '#d5c49d'; ctx.font = '500 31px "Cormorant Garamond", Georgia, serif'
    ctx.fillText(text, plan.width / 2, 126, plan.width * .84)
    if (subtitle) { ctx.font = '400 25px system-ui'; ctx.fillStyle = '#ccd5d0'; ctx.fillText(subtitle, plan.width / 2, 165, plan.width * .84) }
    ctx.shadowBlur = 0
  }
  function drawChoices(current: Store['choices'], highlighted: number) {
    ctx.textAlign = 'center'; ctx.shadowColor = '#000'; ctx.shadowBlur = 12
    ctx.font = '600 43px "Cormorant Garamond", Georgia, serif'; ctx.fillStyle = '#eee6d8'
    ctx.fillText('What would you do?', plan.width / 2, plan.height * .48)
    current.forEach((choice, index) => {
      const y = plan.height * .55 + index * 118
      ctx.shadowBlur = 0; ctx.beginPath(); ctx.roundRect(plan.width * .0875, y, plan.width * .825, 96, 10)
      ctx.fillStyle = highlighted === index ? 'rgba(89,68,39,.92)' : 'rgba(8,13,17,.84)'; ctx.fill()
      ctx.lineWidth = 2; ctx.strokeStyle = highlighted === index ? '#d9bb82' : '#68727a'; ctx.stroke()
      const direction = choice.dir === 'ahead' ? '↑ ' : choice.dir === 'behind' ? '↓ ' : ''
      ctx.font = '500 30px "Cormorant Garamond", Georgia, serif'; ctx.fillStyle = '#eee6d8'
      ctx.fillText(direction + choice.text, plan.width / 2, y + 61, plan.width * .76)
    })
    ctx.shadowBlur = 0
  }
  async function sceneFrames(sceneId: string, end: number, capture = true, job = '', startAt = 0, choiceIndex?: number) {
    const cfg = player.scene
    if (cfg.sceneId !== sceneId) throw Error(`Expected ${sceneId}, received ${cfg.sceneId}.`)
    const lines = linesForScene(sceneId)
    const captureData: Capture = { sceneId, job, startAt, frames: 0, cfg, lines, at: [], foley: [] }
    AudioManager.startFoleyCapture()
    let choiceFrames = 0, guard = 0
    while (guard++ < 2400) {
      const before = useStore.getState()
      if (before.phase === 'ended' || before.phase === 'dead') throw Error(`The Reel stopped before the allowed ending in ${sceneId}.`)
      const atChoice = before.phase === 'choice'
      if (atChoice && choiceFrames >= plan.warning.choiceHold * 30 && choiceIndex !== undefined) {
        captureData.foley = AudioManager.finishFoleyCapture()
        player.choose(choiceIndex)
        report.push({ scene: sceneId, realChoice: choiceIndex, frames: captureData.at.length, foley: captureData.foley.length })
        return { capture: captureData, atChoice: true, choices: before.choices }
      }
      player.step(1 / 30)
      await next(); await next()
      if (player.scene.sceneId !== sceneId) throw Error(`Unexpected scene transition before the Reel boundary: ${player.scene.sceneId}.`)
      if (player.scene.sceneId !== cfg.sceneId) break
      if (clock.t >= end) break
      if (clock.t >= startAt && capture) {
        ctx.drawImage(source!, 0, 0, plan.width, plan.height)
        overlay(ctx, plan.width, plan.height, null, clock.t, cfg.duration, false)
        const state = useStore.getState()
        if (state.phase === 'choice') drawChoices(state.choices, plan.warning.badIndex)
        if (sceneId === plan.wrong.sceneId) editorial(plan.labels.wrong)
        if (sceneId === plan.correct.sceneId) editorial(plan.labels.correct)
        if (state.phase === 'choice' && !choiceFrame) choiceFrame = canvas.toDataURL('image/jpeg', .94)
        await post(`frame?job=${job}&index=${captureData.at.length}`, { method: 'POST', body: await image() })
        captureData.at.push(clock.t)
        onProgress(`${sceneId}: ${captureData.at.length} frames captured`)
        progressBlock.textContent = `${sceneId} · ${captureData.at.length} frames`
      }
      choiceFrames = atChoice ? choiceFrames + 1 : 0
    }
    captureData.foley = AudioManager.finishFoleyCapture()
    return { capture: captureData, atChoice: false, choices: [] }
  }
  async function encode(capture: Capture, muteSpeech = false) {
    const start = capture.startAt - 1 / 30, end = capture.at.at(-1)! + 1 / 30
    const audio = await renderSceneAudio(capture.cfg, muteSpeech ? [] : capture.lines, { start, end, foley: capture.foley })
    if (!audio) throw Error(`No audio mix was produced for ${capture.sceneId}.`)
    const encoded = await post(`encode?job=${capture.job}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job: capture.job, sceneId: capture.sceneId, frames: capture.at.length, width: plan.width, height: plan.height, fps: 30, audioPeak: audio?.peak, audio: audio ? await b64(audio.blob) : undefined }) })
    Object.assign(capture, encoded)
    report.push({ scene: capture.sceneId, frames: capture.at.length, foley: capture.foley.length, ...(capture.sceneId === plan.wrong.sceneId && { noDeathShown: true }) })
    return { video: capture.file!, audio, duration: capture.at.length / 30 }
  }
  async function still(blob: Blob, job: string, seconds: number, background: { cfg: SceneConfig; at: number }, label: string) {
    const frames = Math.round(seconds * 30)
    for (let index = 0; index < frames; index++) await post(`frame?job=${job}&index=${index}`, { method: 'POST', body: blob })
    const audio = await renderSceneAudio(background.cfg, [], { start: background.at, end: background.at + seconds })
    if (!audio) throw Error('No audio mix was produced for the editorial hold.')
    const encoded = await post(`encode?job=${job}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, sceneId: 'house_decision_edit', frames, width: plan.width, height: plan.height, fps: 30, audio: audio ? await b64(audio.blob) : undefined, audioPeak: audio?.peak }) })
    return { frames, video: encoded.file, audio: audio?.blob, label, proof: { editorial: true } }
  }
  try {
    AudioManager.mute(true)
    state.setDpr(1)
    await next(); await next()
    if (source.width !== plan.width || source.height !== plan.height) throw Error(`Use a 720×1280 portrait film canvas. It is currently ${source.width}×${source.height}.`)
    if (state.gl.domElement !== source) throw Error('Capture must use the film canvas, not the director canvas.')
    for (let wait = 0; wait < 600 && !state.scene.getObjectByName('house_family_model'); wait++) await next()
    if (!state.scene.getObjectByName('house_family_model')) throw Error('The House model is not ready for capture.')
    await document.fonts.ready
    onProgress('Capturing the warning, then taking the wrong choice')
    player.start(plan.warning.knot); player.setPaused(true)
    const warning = await sceneFrames(plan.warning.sceneId, Infinity, true, `${prefix}-warning`, plan.warning.start, plan.warning.badIndex)
    if (warning.atChoice) choices.push(...warning.choices)
    const warningCapture = warning.capture
    const warningAudio = await encode(warningCapture)
    chunks.push({ frames: warningCapture.at.length, video: warningAudio.video, audio: warningAudio.audio!.blob, proof: { scene: 'warning', start: plan.warning.start, end: warningCapture.at.at(-1) } })
    onProgress('Capturing the early bad-choice consequence, before the lights fail')
    const wrong = await sceneFrames(plan.wrong.sceneId, plan.wrong.end, true, `${prefix}-wrong`)
    const wrongAudio = await encode(wrong.capture)
    const reverseAudio = await renderSceneAudio(wrong.capture.cfg, [], { start: 0, end: plan.wrong.end, foley: wrong.capture.foley })
    if (!reverseAudio) throw Error('No ambience-only reverse mix was produced.')
    chunks.push({ frames: wrong.capture.at.length, speed: 2, video: wrongAudio.video, audio: reverseAudio.blob, label: plan.labels.rewind, rewind: true, proof: { speed: 2, noDeath: true, muteSpeech: true } })
    onProgress('Returning to the real choice and choosing to listen')
    player.start(plan.warning.knot); player.setPaused(true)
    await sceneFrames(plan.warning.sceneId, Infinity, false, '', plan.warning.start, plan.warning.correctIndex)
    const correct = await sceneFrames(plan.correct.sceneId, plan.correct.end, true, `${prefix}-correct`)
    const loaded = new Image(); loaded.src = choiceFrame; await loaded.decode()
    ctx.drawImage(loaded, 0, 0)
    drawChoices(choices, plan.warning.correctIndex)
    editorial(plan.labels.correct)
    const correctAudio = await encode(correct.capture)
    const decisionImage = await image()
    ctx.drawImage(source!, 0, 0, plan.width, plan.height)
    overlay(ctx, plan.width, plan.height, null, clock.t, correct.capture.cfg.duration, false)
    editorial(plan.labels.end)
    const endImage = await image()
    const card = await still(decisionImage, `${prefix}-decision`, plan.correctDecisionHold, { cfg: warningCapture.cfg, at: warningCapture.at.at(-1)! }, plan.labels.correct)
    const end = await still(endImage, `${prefix}-end`, plan.endHold, { cfg: correct.capture.cfg, at: correct.capture.at.at(-1)! }, plan.labels.end)
    chunks.push({ frames: correct.capture.at.length, video: correctAudio.video, audio: correctAudio.audio!.blob, proof: { scene: 'refuse', actualCorrectBranch: true } }, card, end)
    const job = `${prefix}.json`
    const result = { plan, prefix, chunks: chunks.map(chunk => ({ ...chunk, audio: chunk.audio instanceof Blob ? 'local scene mix' : chunk.audio })), proofDirectory: prefix, sourceChoices: [0, 1], fullDeathSequenceIncluded: false, rewindUsesMutedDialogue: true, report }
    const response = await post(`assemble-rewind?job=${prefix}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(result) })
    onProgress(`Decision Reel exported: ${response.file}`)
    return { ...response, job, chunks: result.chunks, report }
  } finally {
    AudioManager.finishFoleyCapture()
    AudioManager.stopAll(); AudioManager.mute(originalMuted)
    player.previewScene(originalScene, originalTime, linesForScene(originalScene.sceneId)); player.setPaused(originalPaused)
    progressBlock.remove()
  }
}
