import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { SOUNDS } from '../src/audio/manifest.ts'
import { validateScene } from '../src/cinematic/validate.ts'

const ids = ['road_score', 'crossing_score', 'room_score', 'wood_creak', 'iron_creak', 'breath_tense']
const source = JSON.parse(fs.readFileSync('public/audio/design/provenance.json', 'utf8'))
assert(source.source.includes('no third-party'), 'Sound origin must be explicit')
assert.equal(source.renderer, 'scripts/render-audio-design.mjs')
for (const id of ids) {
  const def = SOUNDS[id]
  assert(def?.file && def.synth, `${id}: file and fallback required`)
  assert(def.volume > 0 && def.volume <= 0.8, `${id}: safe gain`)
  const item = source.files.find(file => file.id === id)
  const file = `public${def.file}`
  assert(item && fs.existsSync(file), `${id}: provenance and local asset`)
  const bytes = fs.readFileSync(file)
  assert.equal(bytes.length, item.bytes, `${id}: size`)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), item.sha256, `${id}: provenance hash`)
  assert.equal(item.seed, 1877)
  assert(item.sourceRms > 0, `${id}: must not be silent`)
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels:format=duration', '-of', 'json', file], { encoding: 'utf8' }))
  const stream = probe.streams[0]
  assert.equal(stream.codec_name, 'mp3')
  assert.equal(stream.sample_rate, '44100')
  assert.equal(stream.channels, 2)
  assert(Math.abs(Number(probe.format.duration) - item.seconds) < 0.001, `${id}: duration`)
  execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'null', '-'])
}
for (const id of ['road_score', 'crossing_score', 'room_score']) assert.equal(SOUNDS[id].loop, true, `${id}: must loop as music`)

const cfg = JSON.parse(fs.readFileSync('src/scenes/railway-crossing/p1_car.json', 'utf8'))
assert.equal(cfg.audio.music, 'road_score')
assert(validateScene(cfg).length === 0)
assert(validateScene({ ...cfg, audio: { ...cfg.audio, music: ' ' } }).some(error => error.includes('audio.music must be null or a nonempty sound id.')))
for (const dir of fs.readdirSync('src/scenes', { withFileTypes: true })) {
  if (!dir.isDirectory()) continue
  for (const file of fs.readdirSync(`src/scenes/${dir.name}`).filter(file => file.endsWith('.json'))) {
    const scene = JSON.parse(fs.readFileSync(`src/scenes/${dir.name}/${file}`, 'utf8'))
    if (scene.audio.music) assert(SOUNDS[scene.audio.music], `${scene.sceneId}: unknown music id`)
    assert(validateScene(scene).length === 0, `${scene.sceneId}: invalid scene audio/structure`)
  }
}
console.log(`audio-design: ${ids.length} verified procedural assets, three looped scores, valid scene music and fallback manifest.`)
