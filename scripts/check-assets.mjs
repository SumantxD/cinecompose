import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { SURFACES } from '../src/assets/manifest.ts'
import { VOICES } from '../src/audio/voices.ts'

for (const [kind, asset] of Object.entries(SURFACES)) {
  assert.equal(asset.license, 'CC0-1.0', `${kind}: verified license required`)
  assert.equal(asset.optimized, true)
  assert.equal(asset.linearMean.length, 3)
  assert(asset.linearMean.every(mean => Number.isFinite(mean) && mean > 0 && mean < 0.55))
  assert.equal(asset.resolution, '1K')
  for (const channel of Object.values(asset.maps)) {
    const file = `public/textures/${asset.id}/${channel}.webp`
    const bytes = fs.readFileSync(file)
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', `${file}: unexpected format`)
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `${file}: unexpected format`)
    assert(bytes.length > 1000, `${file}: empty or truncated`)
  }
}
const credits = fs.readFileSync('public/CREDITS.md', 'utf8')
assert(credits.includes('Poly Haven') && credits.includes('KinemIQ'))
const environments = JSON.parse(fs.readFileSync('public/environments/manifest.json', 'utf8'))
assert.equal(environments.version, 1)
for (const asset of environments.assets) {
  assert.equal(asset.license, 'CC0 1.0', `${asset.id}: verified license required`)
  assert.match(asset.source, /^https:\/\/polyhaven\.com\/a\//, `${asset.id}: source page required`)
  const data = fs.readFileSync(`public/environments/${asset.file}`)
  assert.equal(data.length > 500_000, true, `${asset.id}: truncated HDRI`)
  assert.equal(data.toString('ascii', 0, 11).trim(), '#?RADIANCE', `${asset.id}: RGBE HDRI required`)
  assert.equal(createHash('sha256').update(data).digest('hex'), asset.sha256, `${asset.id}: source hash mismatch`)
  assert(credits.includes(asset.file), `${asset.id}: CREDITS.md entry required`)
}
for (const file of ['public/textures/POLY-HAVEN-LICENSE.txt', 'public/textures/provenance.json', 'public/animations/KinemIQ-CC0-LICENSE.txt']) {
  assert(fs.statSync(file).size > 0, `Missing license/provenance: ${file}`)
}
const fonts = JSON.parse(fs.readFileSync('public/fonts/provenance.json', 'utf8'))
assert.equal(fonts.fonts.length, 4)
for (const font of fonts.fonts) {
  const data = fs.readFileSync(`public/fonts/${font.file}`)
  assert.equal(data.length, font.bytes, `${font.file}: size mismatch`)
  assert.equal(createHash('sha256').update(data).digest('hex'), font.sha256, `${font.file}: source hash mismatch`)
  assert([0x00010000, 0x4f54544f].includes(data.readUInt32BE(0)), `${font.file}: unexpected font format`)
  assert.equal(font.license, 'OFL-1.1')
  assert(fs.statSync(`public/fonts/${font.licenseFile}`).size > 1000)
}
assert(credits.includes('Cormorant') && credits.includes('Tiro Devanagari Hindi') && credits.includes('OFL'))
assert(!fs.readFileSync('index.html', 'utf8').includes('fonts.googleapis.com'))

const voiceSource = JSON.parse(fs.readFileSync('public/audio/vo/provenance.json', 'utf8'))
assert.equal(voiceSource.synthetic, true)
assert.equal(voiceSource.model.sourceLicense, 'apache-2.0')
assert.equal(voiceSource.clips.length, Object.values(VOICES).filter(v => v.src.startsWith('/audio/vo/')).length)
for (const clip of voiceSource.clips) {
  assert.match(clip.id, /^[a-z0-9_-]{1,64}$/)
  assert.equal(clip.file, `${clip.id}.wav`)
  assert.equal(VOICES[clip.id]?.src, `/audio/vo/${clip.file}`)
  assert.equal(VOICES[clip.id].duration, clip.durationSeconds)
  assert((VOICES[clip.id].volume ?? 0.75) <= 0.8)
  const data = fs.readFileSync(`public/audio/vo/${clip.file}`)
  assert.equal(data.length, clip.bytes, `${clip.id}: file size`)
  assert.equal(createHash('sha256').update(data).digest('hex'), clip.sha256, `${clip.id}: file hash`)
  assert.equal(data.subarray(0, 4).toString('ascii'), 'RIFF', `${clip.id}: WAV required`)
  assert.equal(data.subarray(8, 12).toString('ascii'), 'WAVE', `${clip.id}: WAV required`)
}
const voiceLicense = fs.readFileSync('public/audio/vo/KOKORO-APACHE-2.0.txt', 'utf8')
assert(voiceLicense.includes('Apache License') && voiceLicense.includes('Version 2.0, January 2004'))
assert(credits.includes('Kokoro-82M'))
assert(credits.includes('hm_omega'))

const houseVoice = JSON.parse(fs.readFileSync('public/audio/house/provenance.json', 'utf8'))
assert.equal(houseVoice.revision, '52f4770fd9726457eae3d3b6aa92047a25a10776')
assert.equal(houseVoice.authoring.mode, 'custom_voice')
assert.equal(houseVoice.authoring.referenceAudio, false)
assert.equal(houseVoice.authoring.language, 'english')
assert.equal(houseVoice.actingApproved, false)
assert.equal(houseVoice.files.length, 33)
for (const clip of houseVoice.files) {
  assert.equal(clip.id, VOICES[clip.id]?.id)
  assert.equal(VOICES[clip.id].src, `/${clip.outputFile.replace(/^public\//, '')}`)
  assert.equal(VOICES[clip.id].duration, clip.duration)
  assert((VOICES[clip.id].volume ?? .8) <= .9)
  assert(clip.outputFile.startsWith('public/audio/house/voices/'))
  const data = fs.readFileSync(clip.outputFile)
  assert.equal(data.subarray(0, 4).toString(), 'RIFF')
  assert.equal(data.subarray(8, 12).toString(), 'WAVE')
  assert.equal(createHash('sha256').update(data).digest('hex'), clip.outputSha256)
}
const houseScore = JSON.parse(fs.readFileSync('public/audio/house/score-provenance.json', 'utf8'))
const houseScoreBytes = fs.readFileSync('public/audio/house/rain_score.ogg')
assert.equal(houseScore.approved, false)
assert.equal(houseScore.nativeExport.probe.streams[0].channels, 2)
assert.equal(createHash('sha256').update(houseScoreBytes).digest('hex'), houseScore.nativeExport.sha256)
assert(credits.includes('Qwen3-TTS') && credits.includes('sm-sfx') && credits.includes('Family House'))

console.log('✓ appearance assets: local 1K maps, verified fonts, verified-license records and source provenance')
