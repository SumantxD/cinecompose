import { useEffect, useMemo, useState } from 'react'
import { useStudio } from './studioStore.ts'
import { FaceSettingsEditor } from '../characters/FaceSettingsEditor.tsx'
import { characterActorIds } from '../cinematic/CharacterCameraRig.ts'
import { linesForScene } from './lines.ts'

/** Film actors opt in through ordinary scene JSON, discovered from the live shared actor registry. */
export function FaceInspector() {
  const { cfg, t, sceneId, edit } = useStudio()
  const ids = useMemo(() => [...new Set([...characterActorIds(), ...Object.keys(cfg.props?.acting ?? {})])].sort(), [sceneId, cfg.props?.acting])
  const [actor, setActor] = useState(() => ids[0] ?? '')
  useEffect(() => { setActor(current => ids.includes(current) ? current : ids[0] ?? '') }, [ids])
  const value = cfg.props?.acting?.[actor] ?? {}
  const speakers = useMemo(() => [...new Set([value.speaker, ...linesForScene(sceneId).filter(line => line.vo).map(line => line.speaker)])].filter((name): name is string => !!name).sort(), [sceneId, value.speaker])
  const inferredSpeaker = actor.split('_').at(-1)?.toUpperCase()
  const speaker = value.speaker ?? (speakers.includes(inferredSpeaker ?? '') ? inferredSpeaker : '')
  return <div className="char-face-panel">
    <div className="char-section-heading"><h2>Film performance</h2><span>Shared face system</span></div>
    <p className="char-note">Choose a facial library clip or expression, tune it and save this scene. The same controls feed the original Character Lab.</p>
    <label className="char-field"><span>Actor</span><select aria-label="Facial actor" value={actor} onChange={event => setActor(event.target.value)}>{ids.length ? ids.map(id => <option key={id} value={id}>{id}</option>) : <option value="">No actors detected</option>}</select></label>
    <label className="char-field"><span>Ink speaker</span><select aria-label="Dialogue speaker" value={speaker} disabled={!actor} onChange={event => edit(next => { (next.props ??= {}).acting = { ...next.props.acting, [actor]: { ...value, speaker: event.target.value || undefined } } })}><option value="">No recorded speech</option>{speakers.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
    {actor && <FaceSettingsEditor value={value} time={t} duration={cfg.duration} library filmDialogue onChange={next => edit(scene => { (scene.props ??= {}).acting = { ...scene.props.acting, [actor]: next } })} />}
    {actor && cfg.props?.acting?.[actor] && <button className="char-wide" onClick={() => edit(next => { const remaining = { ...next.props?.acting }; delete remaining[actor]; next.props!.acting = remaining })}>Remove facial profile</button>}
  </div>
}
