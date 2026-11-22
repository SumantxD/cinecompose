import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const take = JSON.parse(fs.readFileSync(`${process.env.HOME}/.cache/cine-compose/voice-authoring/proof/house-dont-enter.json`, 'utf8'))
const playback = JSON.parse(fs.readFileSync(`${process.env.HOME}/.cache/cine-compose/voice-authoring/proof/house-dont-enter-report.json`, 'utf8'))
assert.equal(playback.jobId, take.jobId)
assert.equal(playback.stopped, true)
assert(playback.playback.time > .1 && !playback.playback.paused && !playback.playback.muted)
assert.deepEqual(playback.errors, [])
const provenancePath = 'public/audio/house/provenance.json', text = fs.readFileSync(provenancePath, 'utf8'), provenance = JSON.parse(text)
assert.equal(provenance.files.length, 32)
assert(!provenance.files.some(clip => clip.id === take.id))
for (const clip of provenance.files) assert.equal(createHash('sha256').update(fs.readFileSync(clip.outputFile)).digest('hex'), clip.outputSha256, `${clip.id} changed`)
const source = fs.readFileSync(take.file)
assert.equal(createHash('sha256').update(source).digest('hex'), take.sha256)
const file = `public/audio/house/voices/${take.id}.wav`
fs.copyFileSync(take.file, file, fs.constants.COPYFILE_EXCL)
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels,duration', '-of', 'json', file], { encoding: 'utf8' }))
assert.equal(probe.streams[0].codec_name, 'pcm_s16le')
assert.equal(probe.streams[0].sample_rate, '24000')
assert.equal(probe.streams[0].channels, 1)
const duration = Number(probe.streams[0].duration), sha256 = createHash('sha256').update(source).digest('hex')
provenance.files.push({ id: take.id, role: 'GIRL', sourceText: take.text, control: take.control, sourceSha256: sha256, outputSha256: sha256, outputFile: file, duration, tempo: 1, usedInEpisode: true, sourceJob: take.jobId })
fs.writeFileSync(provenancePath, JSON.stringify(provenance, null, 2) + '\n')
const { VOICES } = await import(path.resolve('src/audio/voices.ts'))
VOICES[take.id] = { id: take.id, src: `/audio/house/voices/${take.id}.wav`, duration, volume: .86 }
const header = 'export interface VoiceClip {\n  id: string\n  src: string\n  duration: number\n  volume?: number\n  /** Supplied by the story timeline; the WAV registry itself does not assign casting. */\n  speaker?: string\n}\n\n'
fs.writeFileSync('src/audio/voices.ts', header + `// Provisional House in the Rain casting also lives in public/audio/house/provenance.json.\nexport const VOICES: Record<string, VoiceClip> = ${JSON.stringify(VOICES, null, 2)}\n`)
console.log(JSON.stringify({ id: take.id, duration, outputFile: file, sha256, preservedExisting: 32 }))
