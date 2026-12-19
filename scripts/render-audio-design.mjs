import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const SR = 44100
const TAU = Math.PI * 2
const output = path.resolve(process.argv[2] ?? 'public/audio/design')
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'kaali-score-'))
const clamp = (x = 1) => Math.max(0, Math.min(1, x))
const fade = (t, total, seconds = 2) => clamp(t / seconds) * clamp((total - t) / seconds)

function generate(kind) {
  const seconds = kind.endsWith('score') ? (kind === 'room_score' ? 18 : 24) : kind === 'breath_tense' ? 5.5 : kind === 'iron_creak' ? 3.1 : 2.7
  const n = Math.round(seconds * SR), pcm = new Float64Array(n * 2)
  for (let c = 0; c < 2; c++) {
    let seed = 1877 + c * 71, air = 0
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return ((seed >>> 0) / 4294967296) * 2 - 1 }
    for (let i = 0; i < n; i++) {
      const t = i / SR, edge = fade(t, seconds, kind.endsWith('score') ? 2.5 : 0.025)
      let sample = 0
      if (kind === 'road_score') {
        const swell = 0.65 + 0.2 * Math.sin(TAU * t / 24 - 0.8)
        sample = swell * (0.2 * Math.sin(TAU * 146.83 * t) + 0.055 * Math.sin(TAU * 220 * t + c * 0.1) + 0.06 * Math.sin(TAU * 233.08 * t) + 0.075 * Math.sin(TAU * 293.66 * t + c * 0.12) + 0.03 * Math.sin(TAU * 415.3 * t))
      } else if (kind === 'crossing_score') {
        const swell = 0.65 + 0.26 * Math.sin(TAU * t / 24 - 1.1)
        sample = swell * (0.18 * Math.sin(TAU * 164.81 * t) + 0.08 * Math.sin(TAU * 246.94 * t + c * 0.1) + 0.052 * Math.sin(TAU * 261.63 * t) + 0.036 * Math.sin(TAU * 369.99 * t))
        const phase = t % 6.3
        sample += 0.025 * Math.exp(-phase * 1.4) * (Math.sin(TAU * 523.25 * phase) + 0.35 * Math.sin(TAU * 1427 * phase))
      } else if (kind === 'room_score') {
        sample = 0.042 * Math.sin(TAU * 220 * t) + 0.045 * Math.sin(TAU * 233.08 * t + c * 0.1)
        ;[1, 5.7, 11.2, 14.9].forEach((at, note) => {
          const age = t - at
          if (age <= 0) return
          const f = [220, 196, 233.08, 207.65][note], attack = 1 - Math.exp(-age * 75)
          ;[1, 1.997, 2.989, 4.13, 5.24].forEach((ratio, partial) => {
            sample += attack * Math.exp(-age * (1.2 + partial * 0.42)) * Math.sin(TAU * f * ratio * age + c * 0.03) * 0.095 / (partial + 1) ** 1.6
          })
        })
      } else if (kind === 'wood_creak') {
        const slip = 0.18 + 0.82 * Math.max(0, Math.sin(TAU * 5.8 * t + 0.5)) ** 5
        sample = slip * Math.exp(-t * 1.25) * (0.66 * Math.sin(TAU * (180 * t - 18 * t * t)) + 0.27 * Math.sin(TAU * (367 * t - 27 * t * t)))
      } else if (kind === 'iron_creak') {
        sample = [223, 347, 419, 571].reduce((sum, f, index) => sum + Math.sin(TAU * (f * t - (5 + index) * t * t)) / (index + 2), 0) * Math.exp(-t * 1.45) * (0.3 + 0.7 * Math.max(0, Math.sin(TAU * 5.3 * t)) ** 2)
      } else {
        const phase = t % 2.6, envelope = phase < 2.25 ? Math.sin(Math.PI * phase / 2.35) ** 1.4 : 0
        sample = envelope * (air * 0.65 + random() * 0.35)
      }
      air += 0.035 * (random() - air)
      if (kind.endsWith('score')) sample += air * 0.16
      pcm[i * 2 + c] = sample * edge
    }
  }
  // Sparse room reflections keep the bed behind the speaker rather than widening the vocal range.
  const wet = new Float64Array(pcm)
  for (let c = 0; c < 2; c++) {
    for (const [time, amount] of [[0.173, 0.2], [0.397, 0.12], [0.719, 0.07]]) {
      const delay = Math.round((time + c * 0.013) * SR)
      for (let i = delay; i < n; i++) wet[i * 2 + c] += pcm[(i - delay) * 2 + (1 - c)] * amount
    }
  }
  let peak = 0, energy = 0
  for (const sample of wet) { peak = Math.max(peak, Math.abs(sample)); energy += sample * sample }
  const scale = (kind.endsWith('score') ? 0.62 : 0.73) / Math.max(peak, 0.0001)
  for (let i = 0; i < wet.length; i++) wet[i] *= scale
  return { pcm: wet, seconds, rms: Math.sqrt(energy * scale * scale / wet.length) }
}

function wav(samples) {
  const bytes = Buffer.alloc(44 + samples.length * 2)
  bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20); bytes.writeUInt16LE(2, 22)
  bytes.writeUInt32LE(SR, 24); bytes.writeUInt32LE(SR * 4, 28); bytes.writeUInt16LE(4, 32); bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36); bytes.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((sample, index) => bytes.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32767), 44 + index * 2))
  return bytes
}

fs.mkdirSync(output, { recursive: true })
const manifest = []
for (const id of ['road_score', 'crossing_score', 'room_score', 'wood_creak', 'iron_creak', 'breath_tense']) {
  const { pcm, seconds, rms } = generate(id)
  const raw = path.join(scratch, `${id}.wav`), target = path.join(output, `${id}.mp3`)
  fs.writeFileSync(raw, wav(pcm))
  const result = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-codec:a', 'libmp3lame', '-b:a', '160k', target], { encoding: 'utf8' })
  if (result.status !== 0) throw Error(result.stderr)
  manifest.push({ id, file: `audio/design/${id}.mp3`, seconds, sourceRms: +rms.toFixed(5), sha256: createHash('sha256').update(fs.readFileSync(target)).digest('hex'), bytes: fs.statSync(target).size, seed: 1877 })
}
fs.writeFileSync(path.join(output, 'provenance.json'), JSON.stringify({ source: 'Original project-owned procedural synthesis; no third-party recordings, samples or model weights.', renderer: 'scripts/render-audio-design.mjs', sampleRate: SR, channels: 2, format: '160 kbps MP3', files: manifest }, null, 2) + '\n')
fs.rmSync(scratch, { recursive: true, force: true })
console.table(manifest.map(({ id, seconds, sourceRms, bytes }) => ({ id, seconds, sourceRms, bytes })))
