import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import process from 'node:process'
import { voiceProduction } from '../src/voice/devServer.ts'
import { directedTake } from '../src/voice/director.ts'

const production = await voiceProduction()
assert.equal(production.prepared.omitted.length, 0, production.prepared.omitted.join(', '))
assert.equal(new Set(production.prepared.perform.map(item => item.text)).size, production.prepared.perform.length)
for (const beat of production.prepared.perform) {
  assert(!/CONTEXT FOR ACTING|DELIVERY:|SCENE:/.test(beat.text))
  for (let take = 1; take <= 3; take++) {
    const directed = directedTake(beat, take)
    assert.equal(directed.request.params.speaker, production.plan.characters[beat.beat.characterId].modelSpeaker)
    assert.equal(directed.request.params.control, directed.instruction)
  }
}
assert(!production.prepared.perform.some(item => item.text.includes("Don't enter.")))
console.log(`Voice plan: ${production.prepared.perform.length} directed beats, four fixed speakers, no omissions or generated mimes.`)
if (process.argv.includes('--check')) process.exit(0)
const only = process.argv.find(arg => arg.startsWith('--beats='))?.slice(8).split(',')
const count = Number(process.argv.find(arg => arg.startsWith('--takes='))?.slice(8) ?? 3)
for (const beat of production.prepared.perform) {
  if (only && !only.includes(beat.beat.id)) continue
  for (let take = 1; take <= count; take++) {
    console.log(`Generating ${beat.beat.id}, take ${take}, fixed ${beat.speaker}, ${beat.text.length} characters`)
    const response = await fetch('http://127.0.0.1:5173/__voice-director/', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://127.0.0.1:5173' }, body: JSON.stringify({ beatId: beat.beat.id, take }) })
    const candidate = await response.json()
    assert(response.ok, candidate.error)
    const audio = await fetch('http://127.0.0.1:5173' + candidate.url)
    assert.equal(audio.status, 200)
    const bytes = Buffer.from(await audio.arrayBuffer())
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    console.log(JSON.stringify({ beat: beat.beat.id, take, duration: candidate.probe?.duration, bytes: bytes.length, speaker: beat.speaker, job: candidate.jobId }))
  }
}
await fs.mkdir(production.directory, { recursive: true })
await fs.writeFile(`${production.directory}/cli-report-${Date.now()}.json`, JSON.stringify({ runId: production.runId, created: new Date().toISOString(), requestedBeats: only ?? 'all', takesPerBeat: count, fixedSpeakers: true, spokenMimes: false, automaticFilmAssignment: false, listeningApproved: false }, null, 2) + '\n', { flag: 'a' })
console.log(`Saved candidates outside film audio. Run: ${production.runId}. Listening approval is still required.`)
