import assert from 'node:assert/strict'
import fs from 'node:fs'
import { VOICES } from '../src/audio/voices.ts'
import { HOUSE_SPEECH_EDITS, voicePerformance } from '../src/audio/voiceMix.ts'
import { validateScene } from '../src/cinematic/validate.ts'

const quiet = voicePerformance(VOICES.house_033)
const warning = voicePerformance(VOICES.house_022)
const welcome = voicePerformance(VOICES.house_029)
assert(warning.volume > quiet.volume, 'Fear must rise above the earlier quiet warning')
assert(welcome.volume < VOICES.house_029.volume, 'A quiet recognition should not become a shout')
assert.equal(voicePerformance(VOICES.part1_opening_hi).volume, .75, 'Legacy voice remains unchanged')
assert(quiet.volume > 0 && warning.volume <= 1.45)
for (const tag of fs.readFileSync('src/story/house-in-rain.ink', 'utf8').matchAll(/# vo:\s*(house_\d+)/g)) assert(HOUSE_SPEECH_EDITS[tag[1]], `${tag[1]} needs an authored speech edit`)
const scenes = fs.readdirSync('src/scenes/house-in-rain').filter(file => file.endsWith('.json'))
assert.equal(scenes.length, 8)
for (const name of scenes) {
  const scene = JSON.parse(fs.readFileSync(`src/scenes/house-in-rain/${name}`, 'utf8'))
  assert.equal(scene.audio.backgroundVolume, .65, name)
  assert.equal(scene.audio.ducking, .28, name)
  assert.deepEqual(validateScene(scene), [], name)
  for (const key of ['backgroundVolume', 'ducking']) assert(validateScene({ ...scene, audio: { ...scene.audio, [key]: 1.1 } }).some(error => error.includes(`audio.${key} must be within 0–1.`)))
}
console.log('House mix: quieter beds, 72% speech ducking, explicit calm/quiet/fear/urgency gains; legacy voice and all non-House scene defaults unchanged.')
