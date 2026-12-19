import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { LIBRARY, LIBRARY_ROOT, LIBRARY_ASSET_COUNT, AUDIO_CATEGORIES } from '../src/audio/library.ts'
import { renderLayers, pcmToWav, AUDIO_RATE, AUDIO_BITS } from '../src/audio/synthesis.ts'

const destination = `public${LIBRARY_ROOT}`
if (fs.existsSync(destination)) throw new Error(`${destination} already exists. Never overwrite a reviewed bank; use a new library version/root for revisions.`)
const records = [], hashes = new Set()
const started = performance.now()
for (const [index, asset] of LIBRARY.entries()) {
  const pcm = renderLayers(asset.layers, asset)
  const bytes = Buffer.from(pcmToWav(pcm))
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (hashes.has(sha256)) throw new Error(`Duplicate waveform: ${asset.id}`)
  hashes.add(sha256)
  const file = `public${asset.file}`
  fs.mkdirSync(dirname(file), { recursive: true })
  fs.writeFileSync(file, bytes)
  records.push({ id: asset.id, title: asset.title, category: asset.category, file: asset.file.replace(/^\//, ''), source: asset.source, generator: asset.sourceModel, seed: asset.layers[0]?.seed ?? 197, duration: pcm.duration, sampleRate: pcm.sampleRate, bitDepth: AUDIO_BITS, channels: asset.channels, spatial: asset.spatial, loop: asset.loop, voiceStudy: asset.voiceStudy === true, peak: pcm.peak, rms: pcm.rms, bytes: bytes.length, sha256 })
  if (index % 20 === 0 || index === LIBRARY.length - 1) console.log(`${index + 1}/${LIBRARY.length} · ${asset.id}`)
}
fs.writeFileSync(`${destination}/provenance.json`, JSON.stringify({
  version: 1,
  renderer: 'scripts/render-sound-library.mjs',
  source: 'Original project-owned, deterministic layered PCM synthesis. No third-party recordings, samples, model weights or generative-model output.',
  rightsNote: 'The synthesis contains no external recordings. Vocal/emotion/presence studies are not appropriate character performances and do not imply story-canon approval.',
  counts: Object.fromEntries(AUDIO_CATEGORIES.map(({ id }) => [id, records.filter(r => r.category === id).length])),
  totalSeconds: records.reduce((sum, r) => sum + r.duration, 0),
  totalBytes: records.reduce((sum, r) => sum + r.bytes, 0),
  renderedMs: Math.round(performance.now() - started),
  assets: records,
}, null, 2) + '\n')
if (records.length !== LIBRARY_ASSET_COUNT) throw Error('Incomplete sound bank')
console.log(`sound-library: ${records.length} unique assets · ${(records.reduce((sum, r) => sum + r.bytes, 0) / 1048576).toFixed(1)} MiB · ${AUDIO_RATE} Hz / ${AUDIO_BITS}-bit · ${Math.round(performance.now() - started)}ms`)
