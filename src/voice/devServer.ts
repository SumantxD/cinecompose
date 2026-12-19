/// <reference types="node" />
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { homedir } from 'node:os'
import { Compiler } from 'inkjs/full'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createVoicePlan, directedTake, type DirectedTake, type VoicePlan, type VoiceRegistryEntry } from './director.ts'
import { StoryEngine, type Beat } from '../story/StoryEngine.ts'

interface Candidate { fingerprint: string; beatId: string; take: number; jobId: string; file: string; bytes: number; sha256: string; request: DirectedTake['request']; history: Record<string, unknown>; probe: unknown; listeningApproved: false }
interface Progress { beatId: string; take: number; status: string; detail?: string; jobId?: string }
const pending = new Map<string, Promise<Candidate>>()
let generationQueue: Promise<unknown> = Promise.resolve()
const progress = new Map<string, Progress>()
const base = path.join(homedir(), '.cache', 'cine-compose', 'voice-production')
const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function story() {
  const compiler = new Compiler(await fs.readFile('src/story/house-in-rain.ink', 'utf8'))
  const data = JSON.parse(compiler.Compile().ToJson() as string)
  const beats: Beat[] = []
  const walk = (choices: number[] = []) => {
    const branch = new StoryEngine(data)
    let index = 0
    for (let i = 0; i < 40; i++) {
      const beat = branch.next()
      if (!beats.some(existing => existing.sceneId === beat.sceneId)) beats.push(beat)
      if (beat.choices.length) {
        if (index < choices.length) branch.choose(choices[index++])
        else { for (const choice of beat.choices) walk([...choices, choice.index]); return }
      }
      if (beat.ended) return
    }
  }
  walk()
  return beats
}

export async function voiceProduction() {
  const plan = JSON.parse(await fs.readFile('voice-production/house-episode-01.json', 'utf8')) as VoicePlan
  const provenance = JSON.parse(await fs.readFile('public/audio/house/provenance.json', 'utf8'))
  const registry = Object.fromEntries(provenance.files.map((file: VoiceRegistryEntry) => [file.id, file]))
  const prepared = createVoicePlan(plan, await story(), registry)
  const runId = `${plan.episodeId}-${hash(await fs.readFile('voice-production/house-episode-01.json')).slice(0, 12)}`
  return { plan, prepared, registry, runId, directory: path.join(base, runId) }
}

export function voiceProductionEndpoint() {
  const reply = (res: ServerResponse, status: number, body: unknown) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)) }
  const call = async (_req: IncomingMessage, endpoint: string, init: RequestInit = {}) => {
    const origin = 'http://127.0.0.1:5050'
    const token = (await fs.readFile(path.join(homedir(), '.cache', 'cine-compose', 'voice-authoring', 'data', 'hub-token'), 'utf8')).trim()
    for (let attempt = 0; ; attempt++) {
      try {
        const response = await fetch(`${origin}${endpoint}`, { ...init, headers: { ...init.headers, authorization: `Bearer ${token}`, origin }, signal: AbortSignal.timeout(8000) })
        if (!response.ok) throw Error(`Aviary ${response.status}: ${(await response.text()).slice(0, 350)}`)
        return response
      } catch (error) {
        if (error instanceof Error && /^Aviary \d+/.test(error.message) || attempt === 2) throw error
        await wait(350 * (attempt + 1))
      }
    }
  }
  const generate = (req: IncomingMessage, production: Awaited<ReturnType<typeof voiceProduction>>, directed: DirectedTake): Promise<Candidate> => {
    const fingerprint = hash(JSON.stringify({ production: production.runId, directed, provider: 'aviary-qwen3-customvoice-bf16' }))
    const previous = pending.get(fingerprint)
    if (previous) return previous
    const work = async () => {
      const { beatId, request } = directed, take = directed.request.params.seed === 219 ? 1 : (directed.request.params.seed - 196) / 23
      const label = `${beatId}.take-${take}`, state: Progress = { beatId, take, status: 'starting' }
      progress.set(label, state)
      await fs.mkdir(production.directory, { recursive: true })
      const stem = `${label}.${fingerprint.slice(0, 16)}`
      const file = path.join(production.directory, `${stem}.wav`), metadata = `${stem}.json`
      const bytesBefore = await fs.readFile(file).catch(() => null)
      const savedBefore = await fs.readFile(path.join(production.directory, metadata), 'utf8').then(JSON.parse).catch(() => null)
      if (bytesBefore && savedBefore) {
        if (savedBefore.fingerprint !== fingerprint || hash(bytesBefore) !== savedBefore.sha256) throw Error(`${label}: prior output differs; choose a new request version.`)
        state.status = 'done'; state.detail = 'retained candidate'; state.jobId = savedBefore.jobId
        return savedBefore as Candidate
      }
      const engines = await (await call(req, '/api/engines')).json()
      const engine = engines.find((item: { id: string }) => item.id === request.engine)
      const speaker = engine?.capabilities?.params?.find((field: { name: string }) => field.name === 'speaker')
      if (!engine?.enabled || !speaker?.choices?.includes(request.params.speaker)) throw Error('The fixed CustomVoice model speaker is not currently available. Start the verified Qwen3 CustomVoice engine in Aviary.')
      const recent = await (await call(req, '/api/history?limit=200')).json()
      const interrupted = await fs.readFile(path.join(production.directory, `${label}.job.json`), 'utf8').then(JSON.parse).catch(() => null)
      let jobId = interrupted && JSON.stringify(interrupted.request) === JSON.stringify(request) ? interrupted.jobId : recent.items.find((item: { id?: string; text_preview?: string; text_len?: number; params?: string }) => item.text_preview === request.text.slice(0, 120) && item.text_len === request.text.length && item.params && JSON.stringify(JSON.parse(item.params)) === JSON.stringify(request.params))?.id
      if (!jobId) {
        const created = await call(req, '/api/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...request, response_format: 'wav' }) })
        jobId = (await created.json()).job_id
      }
      if (typeof jobId !== 'string' || !/^[a-z0-9-]{6,64}$/i.test(jobId)) throw Error('Aviary returned an invalid job id.')
      state.jobId = jobId; state.status = 'running'
      await fs.writeFile(path.join(production.directory, `${label}.job.json`), JSON.stringify({ jobId, request }, null, 2))
      let job
      for (let i = 0; i < 420; i++) {
        job = await (await call(req, `/api/jobs/${jobId}`)).json()
        if (job.status === 'done' || job.status === 'error') break
        await wait(1000)
      }
      if (job?.status !== 'done') throw Error(job?.error || 'The seven-minute speech generation limit expired.')
      const history = await (await call(req, `/api/history/${jobId}`)).json()
      const params = typeof history.params === 'string' ? JSON.parse(history.params) : history.params
      if (history.text.trim() !== request.text || history.voice_id !== null || JSON.stringify(params) !== JSON.stringify(request.params)) throw Error('The returned speech does not match the approved source, speaker and acting request.')
      const response = await call(req, `/api/jobs/${jobId}/audio`)
      if (Number(response.headers.get('content-length')) > 32 * 1024 * 1024) throw Error('Speech candidate exceeds the 32 MiB limit.')
      const bytes = Buffer.from(await response.arrayBuffer())
      if (bytes.length < 1024 || bytes.length > 32 * 1024 * 1024 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WAVE') throw Error('Speech candidate is not a valid bounded WAV.')
      const probe = probeWav(bytes)
      const candidate: Candidate = { fingerprint, beatId, take, jobId, file, bytes: bytes.length, sha256: hash(bytes), request, history, probe, listeningApproved: false }
      await fs.writeFile(`${file}.tmp`, bytes, { flag: 'wx' }); await fs.rename(`${file}.tmp`, file)
      await fs.writeFile(path.join(production.directory, metadata), JSON.stringify(candidate, null, 2) + '\n', { flag: 'wx' })
      state.status = 'done'; state.detail = `${probe.duration.toFixed(2)} seconds`
      return candidate
    }
    const promise = generationQueue.then(work, work).catch(error => { progress.set(`${directed.beatId}.take-${(directed.request.params.seed - 196) / 23}`, { beatId: directed.beatId, take: directed.request.params.seed, status: 'error', detail: error instanceof Error ? error.message : String(error) }); throw error }).finally(() => pending.delete(fingerprint))
    generationQueue = promise.catch(() => undefined)
    pending.set(fingerprint, promise)
    return promise
  }
  return async function endpoint(req: IncomingMessage, res: ServerResponse) {
    try {
      if (req.method !== 'GET' && req.method !== 'POST') return void reply(res, 405, { error: 'GET or POST only.' })
      const production = await voiceProduction(), url = new URL(req.url!, 'http://localhost')
      if (req.method === 'POST') {
        const body = JSON.parse(await postBody(req)), beat = production.prepared.perform.find(item => item.beat.id === body.beatId)
        if (!beat) return void reply(res, 400, { error: 'Unknown directed beat.' })
        const takes = Number(body.take ?? 1)
        if (!Number.isInteger(takes) || takes < 1 || takes > 4) return void reply(res, 400, { error: 'Choose take 1–4.' })
        if (body.direction !== undefined && (typeof body.direction !== 'string' || body.direction.length > 2000)) return void reply(res, 400, { error: 'Direction must be at most 2000 characters.' })
        if (body.feedback !== undefined && (typeof body.feedback !== 'string' || body.feedback.length > 2000)) return void reply(res, 400, { error: 'Feedback must be at most 2000 characters.' })
        if (body.direction) beat.beat.direction = body.direction
        if (body.feedback) beat.beat.direction += ` Apply this corrective direction while preserving the same speaker identity and the scene's emotional trajectory: ${body.feedback}`
        const candidate = await generate(req, production, directedTake(beat, takes))
        return void reply(res, 200, { ...candidate, file: undefined, url: `/__voice-director/audio?id=${encodeURIComponent(`${candidate.beatId}.take-${candidate.take}.${candidate.fingerprint.slice(0, 16)}`)}` })
      }
      if (url.pathname === '/audio') {
        const id = url.searchParams.get('id') ?? ''
        if (!/^[a-z][a-z0-9-]+\.take-[1-4]\.[a-f0-9]{16}$/.test(id)) return void reply(res, 400, { error: 'Unknown candidate.' })
        const bytes = await fs.readFile(path.join(production.directory, `${id}.wav`)).catch(() => null)
        if (!bytes) return void reply(res, 404, { error: 'Candidate not generated.' })
        const candidate = JSON.parse(await fs.readFile(path.join(production.directory, `${id}.json`), 'utf8')) as Candidate
        if (!candidate.sha256 || hash(bytes) !== candidate.sha256) throw Error('Candidate audio changed after validation.')
        res.statusCode = 200; res.setHeader('Content-Type', 'audio/wav'); res.setHeader('Content-Length', bytes.length); res.end(bytes); return
      }
      const files = (await fs.readdir(production.directory).catch(() => [])).filter(name => /^[a-z][a-z0-9-]+\.take-[1-4]\.[a-f0-9]{16}\.json$/.test(name))
      const takes = await Promise.all(files.map(async name => {
        const candidate = JSON.parse(await fs.readFile(path.join(production.directory, name), 'utf8')) as Candidate
        return { ...candidate, file: undefined, history: undefined, url: `/__voice-director/audio?id=${encodeURIComponent(name.slice(0, -5))}` }
      }))
      return void reply(res, 200, { episodeId: production.plan.episodeId, storyDirection: production.plan.storyDirection, characters: production.plan.characters, scenes: production.plan.scenes, runId: production.runId, beats: production.prepared.perform.map(item => ({ id: item.beat.id, sceneId: item.beat.sceneId, actor: item.actor, modelSpeaker: item.speaker, text: item.text, from: item.beat.from, to: item.beat.to, direction: item.beat.direction, instruction: item.instruction, narrativeContext: item.narrativeContext, sources: item.beat.sources })), omitted: production.prepared.omitted, listeningApproved: false, takes, progress: [...progress.values()] })
    } catch (error) { reply(res, 424, { error: error instanceof Error ? error.message : 'Local voice generation failed.' }) }
  }
}

function postBody(req: IncomingMessage) {
  return new Promise<string>((resolve, reject) => { let size = 0; const chunks: Buffer[] = []; req.on('data', (chunk: Buffer) => { size += chunk.length; if (size > 8192) { req.destroy(); reject(Error('Request exceeds 8 KiB.')) } else chunks.push(chunk) }); req.on('end', () => resolve(Buffer.concat(chunks).toString())); req.on('error', reject) })
}

export function probeWav(bytes: Buffer) {
  if (bytes.readUInt32LE(4) !== bytes.length - 8) throw Error('WAV length does not match its header.')
  let offset = 12, format = { channels: 0, sampleRate: 0, bits: 0 }, samples = 0
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString('ascii', offset, offset + 4), size = bytes.readUInt32LE(offset + 4), start = offset + 8
    if (start + size > bytes.length) throw Error('WAV chunk is truncated.')
    if (id === 'fmt ') format = { channels: bytes.readUInt16LE(start + 2), sampleRate: bytes.readUInt32LE(start + 4), bits: bytes.readUInt16LE(start + 14) }
    if (id === 'data') samples = size
    offset = start + size + (size % 2)
  }
  if (![1, 2].includes(format.channels) || ![16, 24, 32].includes(format.bits) || !samples || format.sampleRate < 8000) throw Error('Unsupported WAV format.')
  const duration = samples / (format.channels * format.sampleRate * format.bits / 8)
  if (duration < .2) throw Error('Speech candidate is too short to contain the intended performance.')
  return { ...format, bytes: samples, duration, technicalReview: 'codec and duration only; not acting or identity approval' }
}
