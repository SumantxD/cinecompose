import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'

const privateRoot = `${process.env.HOME}/.cache/cine-compose/voice-authoring`
const out = 'public/audio/house/voices'
const reports = []
for (const name of ['core.json', 'children-presets.json']) reports.push(...JSON.parse(await readFile(`${privateRoot}/house-audio/${name}`, 'utf8')).clips)
const proof = JSON.parse(await readFile(`${privateRoot}/proof/house/native-playback.json`, 'utf8'))
assert.equal(proof.errors.length, 0)
assert.equal(proof.report.length, 32)
assert(proof.report.every(r => r.playback.time > .1 && !r.playback.paused && !r.playback.muted && r.stopped))
await mkdir(out, { recursive: true })
const inkFile = 'src/story/house-in-rain.ink'
const silentForPictureEdit = new Set(['house_006', 'house_008', 'house_009', 'house_013', 'house_015', 'house_019', 'house_021', 'house_023', 'house_025', 'house_026'])
let ink = await readFile(inkFile, 'utf8')
for (const id of silentForPictureEdit) {
  const pattern = new RegExp(` # vo:\\s*${id}(?= |$)`)
  if (pattern.test(ink)) ink = ink.replace(pattern, '')
  else assert(!new RegExp(`# vo:\\s*${id}`, 'u').test(ink), `Mixed narration formatting for ${id}`)
}
const records = []
for (const take of reports) {
  const tempo = take.speaker === 'NARRATOR' ? 1.2 : take.speaker === 'MOTHER' ? 1.1 : 1
  const file = `${out}/${take.id}.wav`
  const bytes = await readFile(take.file)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), take.sha256)
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', take.file, '-af', `atempo=${tempo}`, '-c:a', 'pcm_s16le', file])
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels,duration', '-of', 'json', file], { encoding: 'utf8' }))
  const stream = probe.streams[0]
  assert.equal(stream.codec_name, 'pcm_s16le')
  assert.equal(stream.sample_rate, '24000')
  assert.equal(stream.channels, 1)
  const duration = Number(stream.duration)
  assert(duration > .3)
  records.push({ ...take, sourceWav: take.file, tempo, duration, probe, outputSha256: createHash('sha256').update(await readFile(file)).digest('hex'), usedInEpisode: !silentForPictureEdit.has(take.id) || take.id === 'house_032', publicFile: file })
}
const { VOICES: local } = await import(path.resolve('src/audio/voices.ts'))
const VOICES = { ...local }
for (const take of records) VOICES[take.id] = { id: take.id, src: `/audio/house/voices/${take.id}.wav`, duration: take.duration, volume: take.speaker === 'NARRATOR' ? .8 : .86 }
await writeFile('src/audio/voices.ts', `export interface VoiceClip {\n  id: string\n  src: string\n  duration: number\n  volume?: number\n}\n\n// Provisional House in the Rain casting also lives in public/audio/house/provenance.json.\nexport const VOICES: Record<string, VoiceClip> = ${JSON.stringify(VOICES, null, 2)}\n`)

const lines = ink.split('\n')
const groups = new Map()
let sceneId
for (let i = 0; i < lines.length; i++) {
  const line = lines[i]
  sceneId = line.match(/#\s*scene:\s*(house_\w+)/)?.[1] || sceneId
  if (!line.match(/#\s*vo:\s*(house_\d+)/)) continue
  const id = line.match(/#\s*vo:\s*(house_\d+)/)[1]
  const take = records.find(r => r.id === id)
  assert(take && sceneId)
  const authoredAt = Number(line.match(/#\s*at:\s*([\d.]+)/)?.[1] || 1)
  const authoredHold = Number(line.match(/#\s*hold:\s*([\d.]+)/)?.[1] || durationEstimate(line.replace(/#.*/, '')))
  const endBefore = groups.get(sceneId)?.[groups.get(sceneId).length - 1]?.endBefore || 0
  const at = Math.max(authoredAt, endBefore + .18)
  const hold = Math.max(authoredHold, take.duration + .2)
  const endBeforeNext = at + take.duration
  lines[i] = line.replace(/#\s*at:\s*[\d.]+/, `# at:${at.toFixed(2)}`).replace(/#\s*hold:\s*[\d.]+/, `# hold:${hold.toFixed(2)}`)
  const group = groups.get(sceneId) || []
  group.push({ sceneId, id, at, hold, endBefore: endBeforeNext })
  groups.set(sceneId, group)
}
function durationEstimate(text) { return Math.max(1.5, Math.min(6, text.split(/\s+/).filter(Boolean).join(' ').length / 16)) }
await writeFile(inkFile, lines.join('\n'))
for (const [scene, sceneLines] of groups) {
  const file = `src/scenes/house-in-rain/${scene}.json`
  const cfg = JSON.parse(await readFile(file, 'utf8'))
  cfg.duration = Math.max(cfg.duration, Math.ceil((Math.max(...sceneLines.map(l => l.at + l.hold)) + .35) * 10) / 10)
  cfg.audio.music = 'house_score'
  cfg.cues = (cfg.cues || []).filter(c => c.sound !== 'house_score')
  const shotDuration = cfg.shots.reduce((total, shot) => total + shot.duration, 0)
  cfg.shots.at(-1).duration = Number((cfg.shots.at(-1).duration + cfg.duration - shotDuration).toFixed(3))
  assert(cfg.shots.at(-1).duration > 0)
  await writeFile(file, JSON.stringify(cfg, null, 2) + '\n')
}
for (const scene of ['house_arrival', 'house_warning', 'house_trap', 'house_refuse', 'house_reveal', 'house_cliffhanger', 'house_decision', 'house_episode_end']) {
  const file = `src/scenes/house-in-rain/${scene}.json`
  const cfg = JSON.parse(await readFile(file, 'utf8'))
  cfg.audio.music = 'house_score'
  await writeFile(file, JSON.stringify(cfg, null, 2) + '\n')
}
await writeFile('public/audio/house/provenance.json', JSON.stringify({
  status: 'provisional-technical-candidates',
  actingApproved: false,
  castingApproved: false,
  sourceModel: 'mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-bf16',
  revision: '52f4770fd9726457eae3d3b6aa92047a25a10776',
  license: 'Apache-2.0',
  sourceCheckpointProof: '~/.cache/cine-compose/voice-authoring/proof/qwen-customvoice-bf16-verified.json',
  authoring: { application: 'Aviary', revision: 'd7c666a5dcb22266fc0119f3d1f375cf288486a0', engine: 'qwen3_tts', language: 'english', mode: 'custom_voice', referenceAudio: false, seed: 197, temperature: .9, repetitionPenalty: 1.05 },
  speakers: { NARRATOR: 'ryan', MOTHER: 'vivian', GIRL: 'serena', BOY: 'aiden' },
  notes: ['Generated role studies, not a cloned person or casting approval. They are unrelated to Meera and do not adopt a real child performer.', 'No checkpoint has declared Hindi support; these files use English only.', 'Narrator audio is pitch-preserving 1.2x editing; mother audio is 1.1x. Some descriptive action lines deliberately retain captions only in the short film cut.', 'Native Aviary History playback and pause passed for all 32 raw files; this is not a subjective audio-quality verdict.'],
  nativePlaybackProof: '~/.cache/cine-compose/voice-authoring/proof/house/native-playback.json',
  files: records.map(t => ({ id: t.id, role: t.speaker, sourceText: t.text, control: t.params.control, sourceSha256: t.sha256, outputSha256: t.outputSha256, outputFile: t.publicFile, duration: t.duration, tempo: t.tempo, usedInEpisode: t.usedInEpisode, sourceJob: t.jobId }))
}, null, 2) + '\n')
console.log(JSON.stringify({ files: records.length, spoken: records.filter(r => r.usedInEpisode).length, totalDuration: records.filter(r => r.usedInEpisode).reduce((a, r) => a + r.duration, 0), sceneDurations: Object.fromEntries([...groups].map(([id, lines]) => [id,Math.max(...lines.map(l=>l.at+l.hold))])) }, null, 2))
