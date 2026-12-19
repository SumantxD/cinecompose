import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import path from 'node:path'
const root = process.env.HOME + '/.cache/cine-compose/house-authoring/proof/detail-authoring-v1'
await fs.mkdir(root, { recursive: false })
const cues = JSON.parse(await fs.readFile('voice-production/house-detail-cues.json', 'utf8'))
const report = []
for (const [sceneId, detail] of Object.entries(cues)) {
  const file = `src/scenes/house-in-rain/${sceneId}.json`, original = await fs.readFile(file, 'utf8'), scene = JSON.parse(original)
  for (const cue of detail) {
    assert(/^[a-z0-9_]+$/.test(cue.sound))
    assert(cue.action === undefined && cue.at >= 0 && cue.at <= scene.duration)
    assert(cue.volume > 0 && cue.volume <= 1)
    assert(cue.position?.length === 3 && cue.position.every(Number.isFinite))
    if (cue.duration !== undefined) assert(cue.duration > 0 && cue.at + cue.duration <= scene.duration)
  }
  await fs.mkdir(`${root}/original`, { recursive: true }); await fs.writeFile(`${root}/original/${sceneId}.json`, original)
  const before = structuredClone(scene)
  scene.cues = [...scene.cues.filter(cue => !(cue.action === 'sfx' && cue.detail === true)), ...detail.map(cue => ({ ...cue, action: 'sfx', detail: true }))].sort((a, b) => a.at - b.at)
  const changed = structuredClone(scene); changed.cues = changed.cues.map(({ detail: _detail, ...cue }) => cue)
  assert(!JSON.stringify(before).includes('"detail":true'))
  await fs.writeFile(file, JSON.stringify(scene, null, 2) + '\n')
  const diff = { house_detail_events: detail.length, preservedOtherCues: scene.cues.filter(cue => !cue.detail).length === before.cues.length, unchangedNarrativeData: ['shots', 'props', 'lighting', 'audio'].every(key => JSON.stringify(scene[key]) === JSON.stringify(before[key])) }
  assert(diff.preservedOtherCues && diff.unchangedNarrativeData)
  report.push({ sceneId, ...diff, cueFile: path.relative(process.cwd(), file), changed })
}
await fs.writeFile(`${root}/report.json`, JSON.stringify({ schema: 'story-timed spatial detail', assetsRequired: 19, sourceCuePlan: 'voice-production/house-detail-cues.json', scenes: report.map(({ changed: _changed, ...scene }) => scene), canonicalKaaliSoundbankModified: false, listeningApproval: false }, null, 2) + '\n')
console.log(`Added ${report.reduce((sum, scene) => sum + scene.house_detail_events, 0)} House detail events across ${report.length} scenes. Existing story, camera and actor cues preserved.`)
