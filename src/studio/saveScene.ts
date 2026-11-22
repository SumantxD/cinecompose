import type { CharacterSequence } from '../cinematic/characterChoreography.ts'
import { validateScene } from '../cinematic/validate.ts'
import type { SceneConfig } from '../cinematic/types.ts'
import { SCENES, SCENE_FILES } from '../scenes/registry'
import { useStudio } from './studioStore.ts'

/** The only Studio write path: validate invariants, then send stable JSON to the dev-only endpoint. */
export async function saveSceneDocument(cfg: SceneConfig, sceneId = cfg.sceneId): Promise<string | undefined> {
  if (cfg.sceneId !== sceneId) return 'Scene id and filename must match.'
  const errors = validateScene(cfg)
  if (errors.length) return errors.join(' · ')
  let file = SCENE_FILES.get(sceneId)
  if (!file) {
    const folder = SCENE_FILES.get(useStudio.getState().sceneId)?.split('/')[0]
    if (!folder || !/^[a-z][\w-]*$/.test(sceneId)) return 'Choose a lowercase scene id using letters, numbers, _ or -.'
    file = `${folder}/${sceneId}.json`
  }
  if (!/^[\w-]+\/[a-z][\w-]*\.json$/.test(file)) return 'Invalid scene filename.'
  try {
    const response = await fetch(`/__scene?file=${encodeURIComponent(file)}`, { method: 'POST', body: `${JSON.stringify(cfg, null, 2)}\n` })
    if (!response.ok) return `Save failed · ${await response.text()}`
    SCENES.set(sceneId, cfg)
    if (!SCENE_FILES.has(sceneId)) SCENE_FILES.set(sceneId, file)
    const state = useStudio.getState()
    if (state.sceneId === sceneId) state.set({ saved: JSON.stringify(cfg) })
  } catch {
    return 'Save failed — is the dev server running?'
  }
}

export function withCharacterSequence(cfg: SceneConfig, sequence: CharacterSequence): SceneConfig {
  const next = structuredClone(cfg)
  next.props = { ...next.props, characterChoreography: structuredClone(sequence) }
  return next
}
