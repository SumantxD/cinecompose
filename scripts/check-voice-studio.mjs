import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { QWEN_SPEAKER, VOICE_PRESETS } from '../src/studio/voicePresets.ts'

assert.deepEqual(VOICE_PRESETS.map(preset => preset.id), ['normal', 'suspicious', 'scared', 'terrified', 'monologue', 'whispering'])
assert.equal(QWEN_SPEAKER, 'ryan')
for (const preset of VOICE_PRESETS) {
  assert.ok(preset.label && preset.note && preset.direction.length > 180)
  assert.ok(preset.direction.includes('Keep the model speaker’s timbre and accent unchanged'))
  assert.ok(preset.direction.includes('Do not add, repeat or translate words'))
  assert.ok(!preset.direction.includes('reference speaker'))
  assert.ok(!/Meera|child|growl|demon/i.test(preset.id + preset.note))
}
const embedded = readFileSync('src/studio/VoiceStudioEmbedded.tsx', 'utf8')
assert.ok(embedded.includes('data-aviary-direction'))
assert.ok(embedded.includes('data-aviary-engine-id="qwen3_tts"'))
assert.ok(!embedded.includes('data-aviary-voice-id'))
assert.ok(embedded.includes('Qwen3 CustomVoice bfloat16'))
assert.ok(embedded.includes('Hindi is not declared for this checkpoint'))
assert.ok(embedded.includes('Line language') && embedded.includes('Language for this line: ${lineLanguage}.'))
assert.ok(embedded.includes("if (!doc?.querySelector('[data-aviary-script]'))"))
assert.ok(embedded.includes('Meera is locked:') && embedded.includes('no adult performer reshaped into Meera'))
assert.ok(embedded.includes('sandbox="allow-same-origin allow-scripts allow-forms allow-downloads allow-popups allow-modals"'))
assert.ok(!embedded.includes('.clickGenerate') && !embedded.includes('fetch('))
const app = readFileSync('src/app/App.tsx', 'utf8')
const panel = readFileSync('src/studio/SoundPanel.tsx', 'utf8')
assert.ok(app.includes("import.meta.env.DEV && new URLSearchParams(window.location.search).has('voice-studio')"))
assert.ok(panel.includes('import.meta.env.DEV &&') && panel.includes('?voice-studio&scene='))
for (const file of ['src/studio/VoiceStudioEmbedded.tsx', 'src/studio/voicePresets.ts', 'src/studio/voiceStudio.css', 'vite.config.ts']) {
  assert.ok(!/kr-aviary-local-|Bearer [A-Za-z0-9_-]{20}/.test(readFileSync(file, 'utf8')), 'No local speech-server secret may ship in the project')
}
console.log('voice-studio: fixed CustomVoice speaker, full-precision English study, six directions, native editor and Meera boundary')
