import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { SOUNDS } from '../src/audio/manifest.ts'

for (const [id, fileName, fallback] of [['house_rain', 'outdoor_rain.wav', 'rain'], ['house_rain_indoor', 'indoor_rain_soft.wav', 'rain_indoor']]) {
  const sound = SOUNDS[id]
  assert.deepEqual(sound, { file: `/audio/house/${fileName}`, synth: fallback, loop: true })
  const bytes = fs.readFileSync(`public/audio/house/${fileName}`)
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
  assert.equal(bytes.readUInt16LE(20), 1)
  assert.equal(bytes.readUInt16LE(22), 2)
  assert.equal(bytes.readUInt32LE(24), 48000)
  assert.equal(bytes.readUInt16LE(34), 24)
  assert.equal(bytes.readUInt32LE(40), 22.8 * 48000 * 2 * 3)
  assert(bytes.length > bytes.readUInt32LE(40))
}
const soft = JSON.parse(fs.readFileSync('public/audio/house/indoor-rain-soft-provenance.json', 'utf8'))
assert.equal(createHash('sha256').update(fs.readFileSync('public/audio/house/indoor_rain_soft.wav')).digest('hex'), soft.sha256)
assert.equal(soft.chosenSeed, 201)
assert.equal(soft.approved, false)
assert(soft.notes.some(note => note.includes('No frequency filter')))
assert(soft.negative_prompt ?? soft.source.args.negative_prompt)
assert.equal(SOUNDS.rain.file, undefined)
assert.equal(SOUNDS.rain_indoor.file, undefined)
const scenes = fs.readdirSync('src/scenes/house-in-rain').filter(name => name.endsWith('.json')).map(name => JSON.parse(fs.readFileSync(`src/scenes/house-in-rain/${name}`, 'utf8')))
assert.equal(scenes.length, 8)
for (const scene of scenes) {
  const expected = scene.props?.house?.interior ? 'house_rain_indoor' : 'house_rain'
  assert(scene.audio.ambience.some(item => item.sound === expected), scene.sceneId)
  assert(!JSON.stringify(scene).includes('"sound":"rain"'), `${scene.sceneId} has an old rain id`)
}
console.log('House weather: two distinct 22.8 s / 48 kHz / 24-bit stereo AI/generated PCM loops, eight scene assignments; canonical rain IDs are unchanged. Listening approval remains separate.')
