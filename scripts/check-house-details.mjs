import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { Compiler } from 'inkjs/full'
import { StoryEngine } from '../src/story/StoryEngine.ts'
import { SOUNDS } from '../src/audio/manifest.ts'
import { resolveVariation } from '../src/audio/variation.ts'
import { paceLines } from '../src/cinematic/timeline.ts'

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const plan = read('voice-production/house-detail-cues.json')
const provenance = read('public/audio/house/details/provenance.json')
assert.equal(provenance.status, 'awaiting-listening-review')
assert.equal(provenance.assets.length, 19)
assert(provenance.assets.every(asset => asset.approval === false))

for (const asset of provenance.assets) {
  assert(existsSync(asset.selectedSource.proofFile), `Missing retained source: ${asset.id}`)
  const master = asset.master
  assert.equal(asset.selectedSource.sha256, createHash('sha256').update(readFileSync(asset.selectedSource.proofFile)).digest('hex'))
  assert.equal(master.status, 'done')
  assert.equal(asset.sourceModel, 'sm-sfx + same-s')
  assert.equal(master.arguments.loop, asset.loop)
  assert.equal(master.arguments.sample_rate, 48000)
  assert.equal(asset.outputSha256, createHash('sha256').update(readFileSync(asset.output)).digest('hex'))
  assert.equal(asset.outputBytes, readFileSync(asset.output).length)
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels,bits_per_sample,duration', '-of', 'json', asset.output], { encoding: 'utf8' })).streams[0]
  assert.equal(probe.codec_name, 'pcm_s24le')
  assert.equal(probe.sample_rate, '48000')
  assert.equal(probe.channels, 2)
  assert.equal(probe.bits_per_sample, 24)
  assert(Number(probe.duration) > .1 && Number(probe.duration) <= 7, asset.id)
  assert.equal(SOUNDS[asset.id].file.split('/').at(-1), asset.output.split('/').at(-1))
}

let count = 0
for (const [sceneId, expected] of Object.entries(plan)) {
  const scene = read(`src/scenes/house-in-rain/${sceneId}.json`)
  const cues = scene.cues.filter(cue => cue.detail)
  count += cues.length
  assert.equal(cues.length, expected.length, sceneId)
  for (const cue of cues) {
    assert(cue.at >= 0 && cue.at < scene.duration)
    assert(cue.position.length === 3 && cue.position.every(Number.isFinite))
    assert(cue.volume >= 0 && cue.volume <= 1)
    const authored = expected.find(item => item.at === cue.at && item.sound === cue.sound)
    assert(authored, `${sceneId}: unplanned ${cue.sound} at ${cue.at}`)
    assert.deepEqual(cue.position, authored.position)
    if (cue.duration !== undefined) assert(cue.duration > 0 && cue.duration <= 12)
  }
}
assert.equal(count, 33)
assert(SOUNDS.house_engine_idle.loop)
const idleProbe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'json', 'public/audio/house/details/engine-idle.wav'], { encoding: 'utf8' })).streams[0]
assert(Number(idleProbe.duration) < plan.house_arrival[0].duration, 'The engine test must require a genuine loop before its cutoff.')

for (const surface of ['house_steps', 'house_steps_wood']) {
  const variants = Array.from({ length: 3 }, (_, index) => resolveVariation(surface, { key: 'house_player', index }))
  assert.equal(new Set(variants).size, 3)
  assert.equal(resolveVariation(surface, { key: 'house_player', index: 3 }), variants[0])
}
assert.equal(resolveVariation('footstep', { fixed: true }), 'footstep')

const story = new StoryEngine(new Compiler(readFileSync('src/story/house-in-rain.ink', 'utf8')).Compile().ToJson())
story.start('warning')
const beat = story.next(), mime = beat.lines.find(line => line.mime)
assert(mime && mime.mime === 'house_033' && !mime.vo)
assert(paceLines(beat.lines).timed.some(line => line.mime === mime.mime && line.at >= 14.5 && line.at + line.hold >= 16.8))
assert(existsSync('public/audio/house/voices/house_033.wav'), 'Preserve the archived rejected spoken take.')
console.log(`✓ House detail audio: ${count} authored cues, ${provenance.assets.length} local stereo WAV assets, deterministic footsteps, timed engine loop and silent mime metadata; listening approval remains open`)
