// Local authoring only. Extracts authoritative Ink lines, calls Aviary, and retains private candidates.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const mode = process.argv[2] ?? 'core'
assert.ok(['core', 'children-presets', 'children-design'].includes(mode))
const root = `${process.env.HOME}/.cache/cine-compose/voice-authoring`
const output = `${root}/house-audio`
const controls = JSON.parse(await readFile('scripts/house-voice-controls.json', 'utf8'))
const ink = await readFile('src/story/house-in-rain.ink', 'utf8')
const clips = []
for (const match of ink.matchAll(/\bvo:\s*(\S+)/g)) {
  const lineEnd = ink.indexOf('\n', match.index)
  const lineStart = ink.lastIndexOf('\n', match.index) + 1
  let text = ink.slice(lineStart, lineEnd < 0 ? ink.length : lineEnd).split(/\s+#/)[0].trim(), speaker = 'NARRATOR'
  const spoken = /^([A-Z]{2,12}):\s*(.*)$/.exec(text)
  if (spoken) { speaker = spoken[1]; text = spoken[2] }
  clips.push({ id: match[1], speaker, text, sourceHash: createHash('sha256').update(text).digest('hex') })
}
clips.push({ id: 'house_032', speaker: 'BOY', text: controls.perLine.house_032.text, sourceHash: createHash('sha256').update(controls.perLine.house_032.text).digest('hex') })
assert.equal(clips.length, 22)
assert.equal(new Set(clips.map(c => c.id)).size, 32)
const token = (await readFile(`${root}/data/hub-token`, 'utf8')).trim()
const origin = 'http://127.0.0.1:5050'
const request = async (path, options = {}) => {
  const response = await fetch(origin + path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}`, Origin: origin } })
  if (!response.ok) throw Error(`Aviary ${path}: HTTP ${response.status}: ${(await response.text()).slice(0, 250)}`)
  return response
}
const engines = await (await request('/api/engines')).json()
const engine = engines.find(e => e.id === 'qwen3_tts')
assert.ok(engine?.enabled && !engine.error && engine.status !== 'error', 'The controlled Qwen engine must be enabled and available.')
const nativeSpeaker = name => engine.capabilities?.params?.find(p => p.name === 'speaker')?.choices?.includes(name)
const activeMode = engine.capabilities?.params?.some(p => p.name === 'speaker') ? 'custom_voice' : 'voice_design'
if (mode === 'core') assert.equal(activeMode, 'custom_voice', 'Narrator/mother require the fixed CustomVoice engine.')
if (mode === 'children-design') assert.equal(activeMode, 'voice_design', 'Switch Aviary to the verified VoiceDesign profile before generating children.')
if (mode === 'children-presets') assert.equal(activeMode, 'custom_voice', 'Child preset studies use the CustomVoice model; these are not final age-appropriate casting approval.')
await mkdir(output, { recursive: true })
await mkdir(`${output}/reports`, { recursive: true })
const reportFile = `${output}/${mode}.json`
let report = { version: 1, mode, modelEngine: 'qwen3_tts', modelRuntime: 'MLX', language: 'english', seed: 197, activeProfile: activeMode, clips: [], audioApproved: false, referenceCloning: false, sourceEpisode: 'src/story/house-in-rain.ink' }
try { report = { ...report, ...JSON.parse(await readFile(reportFile, 'utf8')) } } catch {}
let complete = 0
for (const clip of clips) {
  const isChild = clip.speaker === 'GIRL' || clip.speaker === 'BOY'
  if (mode === 'core' && isChild) continue
  if (mode !== 'core' && !isChild) continue
  const role = controls[clip.speaker], line = controls.perLine[clip.id]
  if (!role) throw Error(`Missing role control for ${clip.speaker}`)
  if (mode === 'core' && !nativeSpeaker(role.speaker)) throw Error(`Model does not declare ${role.speaker}`)
  const control = line?.control ?? role.control
  const params = { seed: 197, temperature: .9, repetition_penalty: 1.05, control, language: 'english' }
  if (activeMode === 'custom_voice') params.speaker = line?.speaker ?? role.speaker
  const previous = report.clips.find(c => c.id === clip.id)
  if (previous?.sha256 && previous.sourceHash === clip.sourceHash && previous.params?.control === control && previous.params?.speaker === params.speaker && previous.activeProfile === activeMode) {
    console.log('Verified candidate retained:', clip.id)
    continue
  }
  console.log('Generating', clip.id, clip.speaker, activeMode)
  const created = await request('/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ engine: 'qwen3_tts', text: clip.text, params, response_format: 'wav' }) })
  const { job_id: id } = await created.json()
  let job
  for (let i = 0; i < 240; i++) {
    job = await (await request(`/api/jobs/${id}`)).json()
    if (job.status === 'done' || job.status === 'error') break
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  if (job?.status !== 'done') throw Error(`${clip.id}: ${job?.error || 'bounded 120-second generation wait expired'}`)
  const history = await (await request(`/api/history/${id}`)).json()
  assert.equal(history.text.trim(), clip.text)
  const nativeParams = typeof history.params === 'string' ? JSON.parse(history.params) : history.params
  assert.equal(nativeParams.language, 'english')
  assert.equal(nativeParams.seed, 197)
  assert.equal(nativeParams.control, control)
  if (params.speaker) assert.equal(nativeParams.speaker, params.speaker)
  assert.equal(history.voice_id, null)
  const wav = Buffer.from(await (await request(`/api/jobs/${id}/audio`)).arrayBuffer())
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  const file = `${output}/${clip.id}-${activeMode}.wav`
  await writeFile(file, wav, { flag: 'wx' })
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels,duration', '-of', 'json', file], { encoding: 'utf8' }))
  assert.ok(Number(probe.streams[0].duration) > .3)
  report.clips = [...report.clips.filter(c => c.id !== clip.id), { ...clip, jobId: id, file, bytes: wav.length, sha256: createHash('sha256').update(wav).digest('hex'), params, activeProfile: activeMode, history, probe }]
  report.clips.sort((a, b) => a.id.localeCompare(b.id))
  await writeFile(reportFile, JSON.stringify(report, null, 2) + '\n')
  console.log('Saved', clip.id, probe.streams[0].duration + 's', report.clips.at(-1).sha256)
  complete++
}
await writeFile(`${output}/candidates-${mode}.txt`, report.clips.filter(c => c.activeProfile === activeMode).map(c => `${c.id}\t${c.speaker}\t${c.probe.streams[0].duration}s\t${c.file}\t${c.text}`).join('\n') + '\n')
console.log(JSON.stringify({ mode, activeProfile: activeMode, generated: complete, retained: report.clips.length, reportFile, audioApproved: false }, null, 2))
