import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clock } from '../cinematic/clock'
import { rng } from '../utils/random'

// Malo's villain grammar: a glossy black head whose only features are glowing 2D decals. Menace escalates by
// shape (dots → smile → toothy grin → gleeful arcs → slanted eyes + jagged grin) and by colour (white → red).
// Eyes and mouth are separate layers so the eyes can redden on their own.

export type EvilEyes = 'none' | 'dot' | 'wide' | 'pinprick' | 'slant' | 'arc' | 'slit' | 'ring' | 'uneven' | 'smudge'
export type EvilMouth = 'none' | 'line' | 'smile' | 'grin' | 'jagged' | 'ear_to_ear' | 'gape' | 'crooked' | 'stitched'
export type EvilFaceName = 'watcher' | 'watcher_red' | 'stare' | 'hollow' | 'smile' | 'cat' | 'grin' | 'gleeful' | 'lopsided' | 'stitched' | 'angry' | 'laugh' | 'lunge' | 'rage' | 'smudged'

export const EVIL_WHITE = '#f6f2e6', EVIL_RED = '#ff1206'  // deep: brightened for bloom it must stay red, not salmon

/** Ordered by escalation: earlier faces belong to first sightings, later ones to the attack. */
export const EVIL_FACES: Record<EvilFaceName, { eyes: EvilEyes; mouth: EvilMouth; eyeColor?: string; mouthColor?: string; note: string }> = {
  watcher: { eyes: 'dot', mouth: 'none', note: 'eyes only, in the dark: first sighting' },
  watcher_red: { eyes: 'dot', mouth: 'none', eyeColor: EVIL_RED, note: 'red dots: it has seen you' },
  stare: { eyes: 'pinprick', mouth: 'none', note: 'tiny pupils, too still' },
  hollow: { eyes: 'ring', mouth: 'none', note: 'empty ring eyes: something dead looking back' },
  smile: { eyes: 'dot', mouth: 'line', note: 'thin crescent: fake calm, "not yet"' },
  cat: { eyes: 'slit', mouth: 'line', note: 'slit pupils, knowing smile' },
  grin: { eyes: 'wide', mouth: 'grin', note: 'the reveal: huge block-toothed grin' },
  gleeful: { eyes: 'arc', mouth: 'grin', note: 'closed ^ ^ eyes: it is enjoying this' },
  lopsided: { eyes: 'uneven', mouth: 'crooked', note: 'one eye wrong, crooked grin: a bad copy' },
  stitched: { eyes: 'dot', mouth: 'stitched', note: 'mouth sewn shut: it cannot answer' },
  angry: { eyes: 'slant', mouth: 'jagged', note: 'slanted eyes, shark-tooth grin: top menace' },
  laugh: { eyes: 'arc', mouth: 'gape', note: 'open laughing mouth' },
  lunge: { eyes: 'wide', mouth: 'gape', eyeColor: EVIL_RED, note: 'the attack frame' },
  rage: { eyes: 'slant', mouth: 'ear_to_ear', eyeColor: EVIL_RED, note: 'red slants, grin to the ears: capture' },
  smudged: { eyes: 'smudge', mouth: 'none', eyeColor: '#d9d6c9', note: 'wiped like a board: one chalk-dust duster stroke, hollow eyes under it (use glow 0)' },
}
export const EVIL_FACE_NAMES = Object.keys(EVIL_FACES) as EvilFaceName[]

export interface EvilFaceCue {
  face: EvilFaceName
  /** Eye/mouth colour; a change lerps over `fade` seconds ("the eyes go red"). */
  eyes?: string
  mouth?: string
  fade?: number
  /** Brightness above white; >0 blooms. Default 1.2. */
  glow?: number
  /** Whole body glossy black, not just the head. */
  body?: boolean
}

// Canvas covers a spherical cap on the head: u = longitude ±1.05 rad around +z, v = polar 0.96..2.36 rad.
const W = 1024, H = 768, CX = W / 2, EYE_Y = 259, EYE_DX = 170, MOUTH_Y = 557
const PHI = 1.05, THETA0 = .96, THETA1 = 2.36

function crescent(c: CanvasRenderingContext2D, w: number, top: number, bottom: number, y = MOUTH_Y, x = CX) {
  c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y + top, x + w / 2, y); c.quadraticCurveTo(x, y + bottom, x - w / 2, y); c.closePath(); c.fill()
}
/** Point on a crescent edge (quadratic from corner to corner with control depth d). */
const edge = (w: number, d: number, s: number, y = MOUTH_Y) => ({ x: CX - w / 2 + s * w, y: y + 2 * s * (1 - s) * d })

function drawEyes(c: CanvasRenderingContext2D, eyes: EvilEyes) {
  c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'
  for (const side of [-1, 1]) {
    const x = CX + side * EYE_DX, y = EYE_Y
    c.beginPath()
    if (eyes === 'dot') { c.arc(x, y, 38, 0, Math.PI * 2); c.fill() }
    if (eyes === 'wide') { c.arc(x, y, 56, 0, Math.PI * 2); c.fill() }
    if (eyes === 'pinprick') { c.arc(x, y, 13, 0, Math.PI * 2); c.fill() }
    if (eyes === 'uneven') { c.arc(x, y + (side > 0 ? 8 : 0), side < 0 ? 48 : 16, 0, Math.PI * 2); c.fill() }
    if (eyes === 'slit') { c.ellipse(x, y, 13, 46, 0, 0, Math.PI * 2); c.fill() }
    if (eyes === 'ring') { c.lineWidth = 13; c.arc(x, y, 40, 0, Math.PI * 2); c.stroke() }
    if (eyes === 'arc') { c.lineWidth = 17; c.arc(x, y + 26, 44, Math.PI + .35, Math.PI * 2 - .35); c.stroke() }
    if (eyes === 'smudge' && side < 0) {  // drawn once: a duster stroke across the face, dust dragged in streaks
      const r = rng(41)
      c.save(); c.translate(CX, EYE_Y + 70); c.rotate(-.32)
      for (let i = 0; i < 1400; i++) { const y = (r() - .5) * 190, len = 120 + r() * 520; c.globalAlpha = .05 + r() * .22; c.fillRect(-420 + r() * 120, y, len, 2 + r() * 5) }
      c.restore(); c.globalAlpha = 1
      c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 12
      for (const s of [-1, 1]) { c.beginPath(); c.arc(CX + s * EYE_DX, EYE_Y, 34, 0, Math.PI * 2); c.stroke() }
      c.restore()
      for (const s of [-1, 1]) { c.globalAlpha = .55; c.lineWidth = 6; c.beginPath(); c.arc(CX + s * EYE_DX, EYE_Y, 42, 0, Math.PI * 2); c.stroke() }
      c.globalAlpha = 1
    }
    if (eyes === 'slant') {  // inner corner low: the angry "\ /"
      const inX = x - side * 64, outX = x + side * 64
      c.moveTo(outX + side * 6, y - 48); c.lineTo(inX, y - 6); c.lineTo(inX + side * 8, y + 30); c.lineTo(outX - side * 2, y + 22); c.closePath(); c.fill()
    }
  }
}

function cutTeeth(c: CanvasRenderingContext2D, draw: () => void) {
  c.save(); c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; draw(); c.restore()
}

function drawMouth(c: CanvasRenderingContext2D, mouth: EvilMouth) {
  c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round'
  if (mouth === 'line') { c.lineWidth = 11; c.beginPath(); c.moveTo(CX - 200, MOUTH_Y - 10); c.quadraticCurveTo(CX, MOUTH_Y + 110, CX + 200, MOUTH_Y - 10); c.stroke() }
  if (mouth === 'smile') crescent(c, 520, 50, 200)
  if (mouth === 'grin' || mouth === 'crooked') {
    c.save()
    if (mouth === 'crooked') { c.translate(CX + 40, MOUTH_Y); c.rotate(-.14); c.translate(-CX, -MOUTH_Y) }
    const w = 620, top = 60, bottom = 250
    crescent(c, w, top, bottom)
    cutTeeth(c, () => {
      c.lineWidth = 7; c.beginPath()
      for (let s = .1; s < .95; s += .075) { const a = edge(w, top, s), b = edge(w, bottom, s); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y) }
      c.moveTo(CX - w / 2 + 30, MOUTH_Y + 8); c.quadraticCurveTo(CX, MOUTH_Y + (top + bottom) / 2 + 6, CX + w / 2 - 30, MOUTH_Y + 8)
      c.stroke()
    })
    c.restore()
  }
  if (mouth === 'jagged' || mouth === 'ear_to_ear') {
    const w = mouth === 'ear_to_ear' ? 860 : 640, top = 50, bottom = 260, y = mouth === 'ear_to_ear' ? MOUTH_Y - 30 : MOUTH_Y
    crescent(c, w, top, bottom, y)
    cutTeeth(c, () => {  // interlocking shark teeth: one dark zigzag through the band
      c.lineWidth = 11; c.beginPath()
      const n = mouth === 'ear_to_ear' ? 22 : 16
      for (let i = 0; i <= n; i++) {
        const s = .04 + i / n * .92, a = edge(w, top, s, y), b = edge(w, bottom, s, y), m = (a.y + b.y) / 2, amp = (b.y - a.y) * .34
        const p = { x: a.x, y: m + (i % 2 ? amp : -amp) }
        if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y)
      }
      c.stroke()
    })
  }
  if (mouth === 'gape') {
    const w = 560, y = MOUTH_Y - 20
    crescent(c, w, 10, 360, y)
    c.save(); c.globalCompositeOperation = 'destination-out'
    crescent(c, w - 90, 60, 320, y + 4)
    c.restore()
    c.beginPath()  // upper and lower fangs into the hole
    for (let i = 0; i < 9; i++) {
      const s = .14 + i * .09, a = edge(w - 90, 60, s, y + 4), b = edge(w - 90, 320, s, y + 4)
      c.moveTo(a.x - 15, a.y - 4); c.lineTo(a.x, a.y + 34); c.lineTo(a.x + 15, a.y - 4)
      c.moveTo(b.x - 15, b.y + 4); c.lineTo(b.x, b.y - 30); c.lineTo(b.x + 15, b.y + 4)
    }
    c.fill()
  }
  if (mouth === 'stitched') {
    c.lineWidth = 9; c.beginPath(); c.moveTo(CX - 190, MOUTH_Y + 30); c.lineTo(CX + 190, MOUTH_Y + 30)
    for (let x = CX - 165; x <= CX + 165; x += 47) { c.moveTo(x - 6, MOUTH_Y + 2); c.lineTo(x + 6, MOUTH_Y + 58) }
    c.stroke()
  }
}

const textures = new Map<string, THREE.CanvasTexture>()
function layer(key: string, draw: (c: CanvasRenderingContext2D) => void) {
  let tex = textures.get(key)
  if (!tex) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
    draw(canvas.getContext('2d')!)
    tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4
    textures.set(key, tex)
  }
  return tex
}

const glowMaterial = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
const from = new THREE.Color(), to = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }

/** The glowing decal shell; sits on the Actor head sphere (centre y .06, r .1, scale .86 × 1.08 × 1). */
export function EvilFace({ spec }: { spec: EvilFaceCue }) {
  const preset = EVIL_FACES[spec.face] ?? EVIL_FACES.watcher
  const geometry = useMemo(() => new THREE.SphereGeometry(.1012, 40, 28, Math.PI / 2 - PHI, PHI * 2, THETA0, THETA1 - THETA0), [])
  const eyes = useMemo(glowMaterial, []), mouth = useMemo(glowMaterial, [])
  useEffect(() => () => { geometry.dispose(); eyes.dispose(); mouth.dispose() }, [geometry, eyes, mouth])
  eyes.map = layer(`eyes:${preset.eyes}`, c => drawEyes(c, preset.eyes))
  mouth.map = layer(`mouth:${preset.mouth}`, c => drawMouth(c, preset.mouth))
  eyes.visible = preset.eyes !== 'none'; mouth.visible = preset.mouth !== 'none'
  const target = { eyes: spec.eyes ?? preset.eyeColor ?? EVIL_WHITE, mouth: spec.mouth ?? preset.mouthColor ?? EVIL_WHITE }
  // a colour change starts from whatever was showing, at the clock time the cue landed
  const shift = useRef({ at: -1, eyes: target.eyes, mouth: target.mouth, fromEyes: target.eyes, fromMouth: target.mouth })
  if (shift.current.eyes !== target.eyes || shift.current.mouth !== target.mouth) {
    shift.current = { at: clock.t, eyes: target.eyes, mouth: target.mouth, fromEyes: shift.current.eyes, fromMouth: shift.current.mouth }
  }
  useFrame(() => {
    const s = shift.current, k = spec.fade ? THREE.MathUtils.smoothstep(clock.t, s.at, s.at + spec.fade) : 1
    const pulse = (spec.glow ?? 1.2) * (1 + .05 * Math.sin(clock.t * 2.3))  // slow breathing, never a glitch
    for (const [material, a, b] of [[eyes, s.fromEyes, s.eyes], [mouth, s.fromMouth, s.mouth]] as const) {
      material.color.copy(from.set(a)).lerp(to.set(b), k)
      // tone mapping turns over-driven saturated colour salmon/white: only near-white glows get the full overdrive
      material.color.multiplyScalar(1 + pulse * (1 - material.color.getHSL(hsl).s * .85))
    }
  })
  return <group position={[0, .06, 0]} scale={[.86, 1.08, 1]}>
    <mesh geometry={geometry} material={eyes} renderOrder={2} />
    <mesh geometry={geometry} material={mouth} renderOrder={2} />
  </group>
}
