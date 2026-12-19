import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
import { validTimeline } from '../src/characters/lipsync.ts'

const provenance = JSON.parse(await readFile('public/audio/house/provenance.json', 'utf8'))
const clips = provenance.files.filter(clip => clip.usedInEpisode).map(clip => ({ ...clip, sha256: createHash('sha256').update(readFileSync(clip.outputFile)).digest('hex') }))
const { browser } = await import(path.join(process.env.HOME, '.cache/cine-compose/voice-authoring/browser-client.mjs'))
const b = await browser()
const out = {}
try {
  await b.call('Page.navigate', { url: 'http://127.0.0.1:5173/?characters' })
  await b.wait(1500)
  for (const clip of clips) {
    const timeline = await b.evaluate(`(async()=>{
      const context=new AudioContext()
      try {
        const response=await fetch(${JSON.stringify('/' + clip.outputFile.replace(/^public\//, ''))})
        if(!response.ok)throw Error('Audio fetch failed')
        const decoded=await context.decodeAudioData(await response.arrayBuffer())
        const {LighterSync}=await import('/node_modules/lighter-sync/dist/index.js')
        const {fromLighterKeyframes}=await import('/src/characters/lipsync.ts')
        const engine=new LighterSync({mode:'full'})
        return fromLighterKeyframes(await engine.prepare(decoded,${JSON.stringify(clip.sourceText)}),decoded.duration)
      } finally {await context.close()}
    })()`)
    assert(validTimeline(timeline), `${clip.id}: invalid timeline`)
    assert(Math.abs(timeline.duration - clip.duration) < .02, `${clip.id}: audio duration changed`)
    out[clip.id] = { ...timeline, sha256: clip.sha256, transcript: clip.sourceText }
    console.log(`${clip.id}: ${timeline.cues.length} cues, ${timeline.duration.toFixed(2)}s`)
  }
} finally { await b.close() }
const target = 'src/audio/recorded-visemes.json'
await writeFile(target, JSON.stringify({ version: 1, engine: 'lighter-sync@0.1.2/full', clips: out }, null, 2) + '\n')
console.log(`Prepared ${Object.keys(out).length} local recordings → ${target}`)
