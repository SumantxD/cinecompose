import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'

const plan = JSON.parse(await fs.readFile('src/voice/sfx-direction.json', 'utf8'))
assert.equal(plan.assets.length, 19)
if (process.argv.includes('--check')) {
  for (const asset of plan.assets) {
    assert(/^house_[a-z0-9_]+$/.test(asset.id))
    assert(/^[a-z0-9-]+$/.test(asset.slug))
    assert(asset.prompt && asset.material && asset.action && asset.negative)
    assert(asset.seconds >= 1 && asset.seconds <= 7 && asset.lufs < 0)
  }
  console.log(`✓ ${plan.assets.length} bounded House sound-generation recipes; no jobs started`)
  process.exit(0)
}
const runId = process.argv.find(arg => arg.startsWith('--run='))?.slice(6)
assert(runId && /^[a-z][a-z0-9-]{1,50}$/.test(runId), 'Choose a new --run=<revision-name>; no selected scene asset is overwritten.')
const seedOffset = Number(process.argv.find(arg => arg.startsWith('--seed-offset='))?.slice(14) ?? 0)
assert(Number.isInteger(seedOffset) && seedOffset >= 0 && seedOffset <= 100000)
const home = process.env.HOME
const root = path.join(home, '.cache', 'cine-compose', 'audio-authoring')
const out = path.join(root, 'proof', runId)
const preserve = async (target, bytes, verify = false) => {
  const old = await fs.readFile(target).catch(() => null)
  if (old) { if (verify) assert(old.equals(bytes), `${target}: a previous candidate differs; choose another run name.`); return }
  await fs.writeFile(target, bytes, { flag: 'wx' })
}
await fs.mkdir(out, { recursive: process.argv.includes('--resume') })
const origin = 'http://127.0.0.1:8765'
const request = async (endpoint, init) => {
  const response = await fetch(origin + endpoint, { ...init, headers: { ...init?.headers, origin }, signal: AbortSignal.timeout(9000) })
  if (!response.ok) throw Error(`${response.status}: ${(await response.text()).slice(0, 500)}`)
  return response
}
const server = await request('/api/status').then(r => r.json())
assert.equal(server.backend, 'sa3-mlx')
assert.equal(server.model, 'sm-sfx + same-s')
const report = {
  schemaVersion: 1, schema: 'local-generated-house-micro-sfx', status: 'awaiting-listening-and-selection-review', runId, server,
  application: 'Audio Studio MCP 1.2.0', applicationRevision: '9ee4eca519fa93a93f7e9f60cee18c64aa095fe0',
  modelSourceRevision: '77e0398c26f7d22d801ec1bb036307e8b231f741', weightRevision: '30cb2644da54bfa63275d1bc7f1fa67fc718680f',
  selection: 'First bounded source take is a provisional technical candidate; audition alternatives before any scene assignment.',
  automaticSceneAssignment: false, listeningApproved: false, assets: [],
}
const paths = job => {
  const found = []
  const visit = value => {
    if (typeof value === 'string' && value.endsWith('.wav')) found.push(value)
    else if (Array.isArray(value)) value.forEach(visit)
    else if (value && typeof value === 'object') Object.values(value).forEach(visit)
  }
  visit(job.result)
  return [...new Set(found)].map(file => path.resolve(root, 'output', path.basename(file)))
}
const watch = async (tool, args, existing) => {
  const response = !existing && await request('/api/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tool, arguments: args }) })
  const id = existing?.id ?? (await response.json()).id
  let job = existing
  for (let i = 0; i < 480; i++) {
    job = await request('/api/jobs/' + id).then(r => r.json())
    if (job.status === 'done' || job.status === 'error') break
    if (i % 40 === 0) console.log(tool, args.title, job.status, job.elapsed + 's')
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  assert.equal(job.status, 'done', job.error)
  return job
}
try {
  for (const [index, asset] of plan.assets.entries()) {
    const variations = ['house_girl_cry', 'house_engine_idle'].includes(asset.id) ? 2 : 1
    const seed = 211 + seedOffset + index
    const title = `House detail ${runId} ${asset.slug}`
    const args = {
      title, audio_type: 'sfx', duration_seconds: asset.seconds, seed, variations, cfg: 3,
      prompt: asset.prompt, sound_source: asset.material, sound_action: asset.action, sound_material: asset.material,
      sound_space: /engine|car|cloth|phone|step_wet|girl|paper/.test(asset.id) ? 'Close, intimate and dry beside a wooden porch in light rain; the physical detail stays distinct from the rain bed.' : 'Close inside a modest wooden hallway with a short natural room response; no cathedral or metallic resonance.',
      negative_prompt: asset.negative, original_idea: `House micro-sound study ${asset.id}`,
    }
    const history = await request('/api/jobs?limit=200').then(r => r.json())
    const existing = history.items.find(job => job.arguments?.title === title)
    if (existing) assert.deepEqual(existing.arguments, args)
    const job = await watch('generate_audio', args, existing)
    const sources = paths(job)
    assert.equal(sources.length, variations, `${asset.id}: source take count`)
    const sourceFiles = []
    for (const [index, source] of sources.entries()) {
      const bytes = await fs.readFile(source)
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
      const file = path.join(out, `${asset.slug}-source-${index + 1}.wav`)
      await preserve(file, bytes, true)
      sourceFiles.push({ path: source, proofFile: file, sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length, candidate: index + 1 })
      if (variations > 1) await preserve(`${home}/Downloads/house-${runId}-${asset.slug}-source-${index + 1}.wav`, bytes, true)
    }
    const masterArgs = {
      input_audio: sourceFiles[0].path, title: `${title} mastered`, trim_silence: !asset.loop,
      silence_threshold_db: -55, mono: false, normalize: 'loudness', target_lufs: asset.lufs,
      peak_ceiling_db: -1, loop: asset.loop, loop_crossfade_ms: asset.loop ? 350 : 200,
      fade_in_ms: asset.loop ? 0 : 4, fade_out_ms: asset.loop ? 0 : 80,
      format: 'wav', sample_rate: 48000,
    }
    const allJobs = await request('/api/jobs?limit=200').then(r => r.json())
    const oldMaster = allJobs.items.find(job => job.arguments?.title === masterArgs.title)
    if (oldMaster) assert.deepEqual(oldMaster.arguments, masterArgs)
    const master = await watch('process_audio', masterArgs, oldMaster)
    const bytes = await fs.readFile(paths(master)[0])
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', paths(master)[0]], { encoding: 'utf8', maxBuffer: 200000 }))
    const stream = probe.streams[0]
    assert.equal(stream.codec_name, 'pcm_s24le')
    assert.equal(stream.sample_rate, '48000')
    assert.equal(stream.channels, 2)
    assert(Number(stream.duration) >= .15)
    const sound = spawnSync('ffmpeg', ['-hide_banner', '-i', paths(master)[0], '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' })
    assert.equal(sound.status, 0, sound.stderr)
    const levels = sound.stderr.match(/(?:mean_volume|max_volume):[^\n]+/g)
    assert(levels && !levels.some(level => level.includes('-inf')), `${asset.id}: silent master`)
    const output = path.join(out, `${asset.slug}.wav`)
    await preserve(output, bytes, true)
    await preserve(`${home}/Downloads/house-${runId}-${asset.slug}.wav`, bytes, true)
    const record = { ...asset, sourceJob: job.id, sourceFiles, selectedSource: sourceFiles[0], sourceModel: server.model, masterJob: master.id, masterArgs, master, output, outputBytes: bytes.length, outputSha256: crypto.createHash('sha256').update(bytes).digest('hex'), probe, levels, approval: false }
    report.assets.push(record)
    console.log(JSON.stringify({ asset: asset.id, duration: Number(stream.duration), bytes: bytes.length, sha256: record.outputSha256, levels }))
    await fs.writeFile(`${out}/progress.json`, JSON.stringify({ completed: report.assets.length, total: plan.assets.length, latest: asset.id, sources: sourceFiles.length, job: master.id }, null, 2))
  }
  assert.equal(report.assets.length, 19)
  await preserve(`${out}/provenance.json`, Buffer.from(JSON.stringify(report, null, 2) + '\n'), true)
  console.log(`Candidates saved in ${out}. No scene or selected audio was written; listening approval remains open.`)
} catch (error) {
  await fs.writeFile(`${out}/failure-${Date.now()}.json`, JSON.stringify({ error: String(error), stack: error.stack, completed: report.assets.length }, null, 2))
  throw error
}
