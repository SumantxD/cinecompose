import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { AUDIO_CATEGORIES, LIBRARY, LIBRARY_ASSET_COUNT, MUSIC_FAMILIES, MUSIC_STEMS } from '../src/audio/library.ts'
import { renderLayers, pcmToWav, validateLayers, MAX_SOUND_SECONDS } from '../src/audio/synthesis.ts'
import { resolveVariation } from '../src/audio/variation.ts'
import { addScorePhase, createScorePlan, MUSIC_STATES, pulseBpm, sampleScore, scorePhaseOffset, scoreRate, validateScorePlan } from '../src/audio/orchestration.ts'
import { stemAutomation } from '../src/audio/automation.ts'
import { sampleSceneCamera, sampleShot } from '../src/cinematic/curve.ts'

const exec = promisify(execFile)
const reportPath = process.argv.includes('--report') ? process.argv[process.argv.indexOf('--report') + 1] : undefined
if (reportPath && existsSync(reportPath)) throw new Error('Use a new evidence path; verified reports are never overwritten.')
const provenance = JSON.parse(await readFile('public/audio/library-v1/provenance.json', 'utf8'))
assert.equal(LIBRARY.length, LIBRARY_ASSET_COUNT)
assert.equal(provenance.assets.length, LIBRARY_ASSET_COUNT)
assert.equal(AUDIO_CATEGORIES.length, 10)
assert.equal(new Set(LIBRARY.map(asset => asset.id)).size, LIBRARY_ASSET_COUNT)
const hashes = new Set()
let totalBytes = 0, decoded = 0
const decodedQuality = []
const chosen = new Set(AUDIO_CATEGORIES.map(category => LIBRARY.find(asset => asset.category === category.id).id))
for (const asset of LIBRARY) {
  const meta = provenance.assets.find(entry => entry.id === asset.id)
  assert.ok(meta, `Missing provenance: ${asset.id}`)
  const path = `public${asset.file}`, bytes = await readFile(path)
  assert.equal(bytes.length, meta.bytes, asset.id)
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', asset.id)
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8, asset.id)
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE', asset.id)
  assert.equal(bytes.toString('ascii', 12, 16), 'fmt ', asset.id)
  assert.equal(bytes.readUInt16LE(20), 1, asset.id)
  assert.equal(bytes.readUInt16LE(22), asset.channels, asset.id)
  assert.equal(bytes.readUInt32LE(24), 48000, asset.id)
  assert.equal(bytes.readUInt16LE(34), 24, asset.id)
  assert.equal(bytes.readUInt32LE(40), bytes.length - 44, asset.id)
  const hash = createHash('sha256').update(bytes).digest('hex')
  assert.equal(hash, meta.sha256, asset.id)
  assert.ok(!hashes.has(hash), `Duplicate waveform: ${asset.id}`)
  hashes.add(hash)
  totalBytes += bytes.length
  const probe = JSON.parse((await exec('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels,bits_per_raw_sample,duration', '-of', 'json', path], { timeout: 15000 })).stdout)
  const stream = probe.streams[0]
  assert.equal(stream.codec_name, 'pcm_s24le', asset.id)
  assert.equal(Number(stream.sample_rate), 48000, asset.id)
  assert.equal(stream.channels, asset.channels, asset.id)
  assert.equal(Number(stream.bits_per_raw_sample), 24, asset.id)
  assert.ok(Math.abs(stream.duration - asset.duration) < 1 / 44100, asset.id)
  await exec('ffmpeg', ['-v', 'error', '-i', path, '-f', 'null', '-'], { timeout: 15000 })
  decoded++
  if (chosen.has(asset.id)) {
    const { stderr } = await exec('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], { timeout: 15000 })
    const mean = Number(stderr.match(/mean_volume:\s*(-?[\d.]+) dB/)?.[1])
    const peak = Number(stderr.match(/max_volume:\s*(-?[\d.]+) dB/)?.[1])
    assert.ok(Number.isFinite(mean) && Number.isFinite(peak) && mean > -70 && peak < 0, `${asset.id} measured level`)
    decodedQuality.push({ id: asset.id, meanDb: mean, peakDb: peak })
  }
}

const takes = Array.from({ length: 4 }, (_, index) => resolveVariation('footstep', { key: 'aarav:left', index }))
assert.equal(new Set(takes).size, 4)
assert.notEqual(resolveVariation('footstep', { key: 'aarav:left', index: 0 }), resolveVariation('footstep', { key: 'aarav:left', index: 1 }))
assert.equal(resolveVariation('foley_asphalt_walk_02', { key: 'different-frame' }), 'foley_asphalt_walk_02')
assert.equal(resolveVariation('footstep', { fixed: true, key: 'meera' }), 'footstep')
const foot = LIBRARY.find(asset => asset.id === takes[0])
const original = renderLayers(foot.layers, foot)
const repeat = renderLayers(foot.layers, foot)
assert.deepEqual(original.left, repeat.left)
assert.deepEqual(original.right, repeat.right)
assert.equal(createHash('sha256').update(Buffer.from(pcmToWav(original))).digest('hex'), createHash('sha256').update(Buffer.from(pcmToWav(repeat))).digest('hex'))
const hall = renderLayers(foot.layers, { duration: foot.duration, channels: 2, loop: false, space: 'hall' })
assert.equal(createHash('sha256').update(Buffer.from(pcmToWav(original))).digest('hex'), provenance.assets.find(entry => entry.id === foot.id).sha256)
assert.equal(Math.round(hall.duration * 48000), Math.round((foot.duration + 1.4) * 48000))
assert.ok(hall.left.slice(Math.ceil(foot.duration * 48000)).some(sample => Math.abs(sample) > .0001))
assert.throws(() => renderLayers([{ kind: 'tone', at: .4, duration: 1, gain: .4, frequency: 80 }], { duration: .5, channels: 2, loop: false }))
assert.throws(() => validateLayers([{ kind: 'unknown', at: 0, duration: .2, gain: .5, frequency: 80 }], .5))
assert.throws(() => validateLayers([{ kind: 'noise', at: 0, duration: .2, gain: .5, frequency: 80, label: { untrusted: true } }], .5))
assert.throws(() => validateLayers([{ kind: 'noise', at: 0, duration: .2, gain: .5, frequency: 180, seed: -1 }], .5))
assert.equal(MAX_SOUND_SECONDS, 30)
assert.equal(new Set(LIBRARY.filter(asset => asset.category === 'foley' && asset.tags.includes('footstep')).map(asset => asset.variationGroup)).size, 12)

const plan = createScorePlan('folk', 12, 'nearness', .65, 42)
assert.deepEqual(validateScorePlan(plan, 12), [])
assert.ok(sampleScore(plan, 0).mix.air > 0)
assert.ok(sampleScore(plan, 10).mix.air < sampleScore(plan, 0).mix.air)
assert.equal(scoreRate('theme_folk_strings', plan, 3), 1)
assert.equal(pulseBpm('folk', { id: 'custom', at: 0, state: 'fear', transition: 1, bpm: 138 }), 138)
const bpmPlan = { ...plan, beats: [{ id: 'pressure', at: 0, state: 'fear', bpm: 138, transition: .2 }] }
assert.ok(scoreRate('theme_folk_pulse', bpmPlan, 3) > 2)
assert.ok(scorePhaseOffset('theme_folk_pulse', bpmPlan, 3) > scorePhaseOffset('theme_folk_pulse', plan, 3))
const phasePlan = addScorePhase({ ...plan, beats: [{ id: 'opening', at: 0, state: 'normal', transition: 1 }, { id: 'after', at: 9, state: 'aftermath', transition: 1 }] }, 4)
assert.deepEqual(phasePlan.beats.map(beat => beat.id), ['opening', 'phase_3', 'after'])
const quiet = { ...plan, beats: [{ id: 'before', at: 0, state: 'fear', transition: .5 }, { id: 'quiet', at: 2, state: 'silence', transition: .2 }, { id: 'hit', at: 4, state: 'jumpscare', impact: 'variation:shock:composite', impactDuration: .8, transition: .1 }] }
assert.deepEqual(validateScorePlan(quiet, 12), [])
assert.equal(sampleScore(quiet, 2).muffle, true)
assert.equal(sampleScore(quiet, 2).mix.air, 0)
for (let time = 2; time < 4; time += .037) for (const stem of [...MUSIC_STEMS, 'ambience']) assert.equal(sampleScore(quiet, time).mix[stem], 0, `Quiet phase leaks ${stem} at ${time}`)
assert.ok(sampleScore(quiet, .8).mix.air > 0)
assert.equal(sampleScore(quiet, 1.95).muffle, false)
for (const beat of MUSIC_FAMILIES.flatMap(family => [createScorePlan(family, 5), createScorePlan(family, 5, 'aftermath'), createScorePlan(family, 5, 'nearness')])) assert.deepEqual(validateScorePlan(beat, 5), [])
for (const stem of MUSIC_STEMS) assert.ok(stemAutomation(plan, stem).every(event => Number.isFinite(event.volume) && event.volume >= 0 && event.volume <= 1 && event.at >= 0 && event.fade >= 0))
assert.ok(validateScorePlan({ ...quiet, beats: [...quiet.beats, { id: 'bad', at: 3, state: 'normal', transition: 0 }] }, 12).length)
assert.ok(validateScorePlan({ ...quiet, beats: quiet.beats.map(beat => ({ ...beat, ...beat.id === 'hit' ? { at: 0 } : {} })) }, 12).length)
assert.ok(validateScorePlan({ ...quiet, master: 2 }, 12).length)
assert.ok(validateScorePlan({ ...quiet, beats: quiet.beats.map(beat => ({ ...beat, stems: { air: 4 } })) }, 12).length)

const cameraScene = JSON.parse(await readFile('src/scenes/railway-crossing/p1_road.json', 'utf8'))
let cameraStart = 0
for (const shot of cameraScene.shots) {
  assert.deepEqual(sampleSceneCamera(cameraScene.shots, cameraStart), sampleShot(shot, 0), `Offline audio camera boundary: ${shot.id}`)
  cameraStart += shot.duration
}
assert(sampleSceneCamera(cameraScene.shots, cameraStart).position.every(Number.isFinite))

const report = { assets: LIBRARY_ASSET_COUNT, categories: Object.fromEntries(AUDIO_CATEGORIES.map(({ id }) => [id, LIBRARY.filter(asset => asset.category === id).length])), codec: 'pcm_s24le', sampleRate: 48000, bitDepth: 24, totalBytes, decoded, hashes: hashes.size, footstepTakes: takes, deterministicHash: createHash('sha256').update(Buffer.from(pcmToWav(original))).digest('hex'), hallTailSeconds: hall.duration - foot.duration, measuredExamples: decodedQuality, stemModels: MUSIC_FAMILIES, phaseStates: MUSIC_STATES, roomPlanValidated: true, scoreLimitsValidated: true, caveats: ['Original procedural bank; no professional recording or listening approval.', 'Vocal studies are not approved character performances.', 'No generative model output is present in library-v1.'] }
if (reportPath) { mkdirSync(dirname(reportPath), { recursive: true }); await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n') }
console.log(JSON.stringify(report, null, 2))
