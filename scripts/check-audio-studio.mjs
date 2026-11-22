import assert from 'node:assert/strict'
import { AUDIO_PRESETS } from '../src/studio/audioPresets.ts'

const fields = new Set(['audio_type', 'prompt', 'sound_source', 'sound_action', 'sound_material', 'sound_space', 'duration_seconds', 'bpm', 'title', 'seed', 'cfg', 'steps', 'peak_ceiling_db', 'negative_prompt'])
assert.equal(new Set(AUDIO_PRESETS.map(preset => preset.id)).size, AUDIO_PRESETS.length)
for (const preset of AUDIO_PRESETS) {
  const type = preset.fields.audio_type
  assert.ok(['music', 'instrument', 'sfx'].includes(type))
  assert.ok(preset.label && preset.fields.prompt && /^[a-z0-9][a-z0-9_-]+$/.test(preset.fields.title))
  assert.ok(Number(preset.seconds) >= .5 && Number(preset.seconds) <= 30)
  assert.equal(preset.fields.duration_seconds, preset.seconds)
  assert.ok(Object.keys(preset.fields).every(field => fields.has(field)))
  if (preset.fields.bpm) assert.ok(+preset.fields.bpm >= 30 && +preset.fields.bpm <= 300)
  if (type !== 'sfx') {
    assert.equal(preset.fields.sound_source, undefined)
    assert.equal(preset.fields.sound_action, undefined)
    assert.equal(preset.fields.sound_material, undefined)
    assert.equal(preset.fields.sound_space, undefined)
  }
  for (const [name, text] of Object.entries(preset.fields)) if (name !== 'negative_prompt') assert.ok(!/monster growl|demonic|jump scare|synthetic beep/i.test(text))
}
const motif = AUDIO_PRESETS.find(preset => preset.id === 'payal-motif').fields
assert.ok(motif.prompt.includes('E5, C5, then B-flat 4'))
assert.ok(motif.sound_action.includes('0.62') || motif.prompt.includes('0.62'))
assert.ok(motif.sound_action.includes('flat'))
assert.ok(!AUDIO_PRESETS.some(preset => /narrator|Meera.*voice|child voice/i.test(preset.fields.prompt)))
console.log(`audio-studio: ${AUDIO_PRESETS.length} horror recipes with canonical motif and voice boundaries`)
