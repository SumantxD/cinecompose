export interface VoiceSource { clipId: string; sentence?: number }
export interface VoiceBeat { id: string; sceneId: string; characterId: string; sources: VoiceSource[]; direction: string; from: string; to: string }
export interface VoicePlan {
  schemaVersion: 1
  episodeId: string
  storyDirection: string
  characters: Record<string, { speaker: string; name: string; actor: string; modelSpeaker: string; baseline: string; provisional?: boolean }>
  scenes: Record<string, { title: string; state: string; context: string }>
  beats: VoiceBeat[]
}
export interface DirectedTake {
  beatId: string
  text: string
  actor: string
  modelSpeaker: string
  narrativeContext: string
  instruction: string
  request: { engine: 'qwen3_tts'; text: string; params: { speaker: string; language: 'english'; control: string; seed: number; temperature: number; repetition_penalty: number } }
}

interface StoryLine { speaker: string; text: string; at?: number; hold?: number; vo?: string; mime?: string }
interface StoryBeat { sceneId: string; lines: StoryLine[] }
export interface VoiceRegistryEntry { id: string; role: string; sourceText: string }

/** Pure planner. Only spoken text enters `request.text`; all context is an instruction. */
export function createVoicePlan(plan: VoicePlan, beats: StoryBeat[], registry: Record<string, VoiceRegistryEntry>) {
  const allLines = beats.flatMap(beat => beat.lines)
  const lines = allLines.flatMap(line => {
    const id = line.vo ?? line.mime
    return id ? [{ ...line, id }] : []
  })
  const byClip = new Map<string, { line: typeof lines[number]; sceneId: string; index: number }>()
  for (const line of lines) {
    if (byClip.has(line.id)) throw Error(`Duplicate audio source: ${line.id}`)
    byClip.set(line.id, { line, sceneId: beats.find(beat => beat.lines.some(source => (source.vo ?? source.mime) === line.id))!.sceneId, index: allLines.indexOf(line) })
  }
  for (const record of Object.values(registry)) {
    if (byClip.has(record.id)) continue
    const matches = beats.flatMap(beat => beat.lines.filter(line => line.text === record.sourceText && line.speaker === record.role).map(line => ({ line, beat })))
    if (matches.length > 1) throw Error(`Unassigned source ${record.id} matches more than one story line.`)
    if (matches.length) byClip.set(record.id, { line: { ...matches[0].line, vo: record.id, id: record.id }, sceneId: matches[0].beat.sceneId, index: allLines.indexOf(matches[0].line) })
  }
  const mimeIds = new Set(lines.filter(line => line.mime).map(line => line.id))
  for (const clipId of mimeIds) {
    if (plan.beats.some(beat => beat.sources.some(source => source.clipId === clipId))) throw Error(`${clipId} is a silent mime and must not be generated.`)
  }
  const perform = plan.beats.map(beat => {
    const scene = plan.scenes[beat.sceneId], character = plan.characters[beat.characterId]
    if (!scene) throw Error(`${beat.id}: unknown scene.`)
    if (!character) throw Error(`${beat.id}: unknown character.`)
    if (!beat.sources.length || beat.sources.length > 4) throw Error(`${beat.id}: use 1–4 source lines in an emotional beat.`)
    const spoken = beat.sources.map(source => {
      const entry = byClip.get(source.clipId)
      if (!entry) throw Error(`${beat.id}: ${source.clipId} is not a spoken source in the episode.`)
      if (entry.line.mime || entry.sceneId !== beat.sceneId) throw Error(`${beat.id}: ${source.clipId} is silent or belongs to another scene.`)
      const speaker = entry.line.speaker
      if (speaker !== character.actor) throw Error(`${beat.id}: ${source.clipId} belongs to ${speaker}, not ${character.actor}.`)
      const sentences = entry.line.text.split(/(?<=[.!?])\s+/).filter(Boolean)
      if (source.sentence === undefined) return sentences.join(' ')
      if (!Number.isInteger(source.sentence) || source.sentence < 0 || source.sentence >= sentences.length) throw Error(`${beat.id}: invalid sentence split in ${source.clipId}.`)
      return sentences[source.sentence]
    }).join(' ')
    const first = byClip.get(beat.sources[0].clipId)!
    const previous = lines[first.index - 1], next = lines[first.index + beat.sources.length]
    const narrativeContext = `${scene.context} Previous performance context: ${previous?.text ?? 'The opening begins with no established fear.'} Following story context: ${next?.text ?? 'The episode ends here.'}`
    const instruction = `${plan.storyDirection}\nCHARACTER: ${character.baseline}\nSCENE: ${scene.title}. ${scene.state}\nCONTEXT FOR ACTING ONLY: ${narrativeContext}\nPERFORMANCE ARC: Begin ${beat.from}; finish ${beat.to}. Preserve that transition through the beat.\nDELIVERY: ${beat.direction}\nSpeak only the supplied dialogue. Never read this context or these instructions aloud.`
    return { beat, text: spoken, actor: character.actor, speaker: character.modelSpeaker, character, instruction, narrativeContext }
  })
  const covered = new Set(perform.flatMap(item => item.beat.sources.map(source => source.clipId)))
  const omitted = [...byClip.keys()].filter(id => !covered.has(id) && !mimeIds.has(id))
  return { perform, omitted, byClip }
}

export function directedTake(perform: ReturnType<typeof createVoicePlan>['perform'][number], take = 1): DirectedTake {
  if (!Number.isInteger(take) || take < 1 || take > 4) throw Error('Choose take 1–4.')
  return {
    beatId: perform.beat.id, text: perform.text, actor: perform.actor, modelSpeaker: perform.speaker,
    narrativeContext: perform.narrativeContext, instruction: perform.instruction,
    request: { engine: 'qwen3_tts', text: perform.text, params: { speaker: perform.speaker, language: 'english', control: perform.instruction, seed: 196 + take * 23, temperature: 0.75, repetition_penalty: 1.05 } },
  }
}
