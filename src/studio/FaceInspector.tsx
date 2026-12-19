import { useEffect, useMemo, useState } from 'react'
import { useStudio } from './studioStore.ts'
import { FaceSettingsEditor } from '../characters/FaceSettingsEditor.tsx'
import { characterActorIds } from '../cinematic/CharacterCameraRig.ts'
import { linesForScene } from './lines.ts'
import { EVIL_FACES, EVIL_FACE_NAMES, EVIL_RED, type EvilFaceName } from '../characters/evilFace'

/** Film actors opt in through ordinary scene JSON, discovered from the live shared actor registry. */
export function FaceInspector() {
  const { cfg, t, sceneId, edit } = useStudio()
  // recomputed every render: actors register after the panel first mounts
  const ids = [...new Set([...characterActorIds(), ...Object.keys(cfg.props?.acting ?? {})])].sort()
  const [actor, setActor] = useState(() => ids[0] ?? '')
  const [villain, setVillain] = useState<EvilFaceName>('watcher'), [redEyes, setRedEyes] = useState(false), [fade, setFade] = useState(0), [villainBody, setVillainBody] = useState(true)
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
    {actor && <div className="char-section">
      <div className="char-section-heading"><h2>Villain face</h2><span>Malo grammar · at the playhead</span></div>
      <p className="char-note">{EVIL_FACES[villain].note}. Change the face on a cut; escalate down the list.</p>
      <label className="char-field"><span>Face</span><select aria-label="Villain face" value={villain} onChange={event => setVillain(event.target.value as EvilFaceName)}>{EVIL_FACE_NAMES.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
      <label className="char-field"><span>Red eyes</span><input type="checkbox" aria-label="Red eyes" checked={redEyes} onChange={event => setRedEyes(event.target.checked)} /></label>
      <label className="char-field"><span>Fade (s)</span><input type="number" aria-label="Villain colour fade" min={0} max={10} step={.5} value={fade} onChange={event => setFade(Number(event.target.value))} /></label>
      <label className="char-field"><span>Black body</span><input type="checkbox" aria-label="Villain body" checked={villainBody} onChange={event => setVillainBody(event.target.checked)} /></label>
      <button className="char-wide" onClick={() => edit(scene => { scene.cues.push({ at: Math.round(t * 100) / 100, action: 'entity', target: actor, visible: true, keep: true, evil: { face: villain, body: villainBody, ...(redEyes ? { eyes: EVIL_RED } : {}), ...(fade ? { fade } : {}) } }); scene.cues.sort((a, b) => a.at - b.at) })}>Add villain face at {t.toFixed(2)} s</button>
      <button className="char-wide" onClick={() => edit(scene => { scene.cues.push({ at: Math.round(t * 100) / 100, action: 'entity', target: actor, visible: true, keep: true, evil: false }); scene.cues.sort((a, b) => a.at - b.at) })}>Clear villain face at {t.toFixed(2)} s</button>
    </div>}
    {actor && cfg.props?.acting?.[actor] && <button className="char-wide" onClick={() => edit(next => { const remaining = { ...next.props?.acting }; delete remaining[actor]; next.props!.acting = remaining })}>Remove facial profile</button>}
  </div>
}
