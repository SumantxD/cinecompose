import { EXPRESSION_PRESETS, NEUTRAL_FACE, PRESET_GROUPS, type FacePose, type PresetName } from './facial.ts'
import { sharedAnimationLibrary } from './library.ts'
import type { FacePerformanceSettings } from './performance.ts'
import './character.css'

export const FACE_LABELS: Partial<Record<PresetName, string>> = {
  crying: 'Dramatic crying', terrified: 'Terrified', psychotic: 'Psychotic grin', uncanny: 'Uncanny smile', dead: 'Dead stare', twitch: 'Eye twitch', 'jaw-drop': 'Jaw drop', frozen: 'Frozen in fear', panic: 'Extreme panic',
  realising: 'Slowly realising danger', 'look-behind': 'Looking behind', shock: 'Sudden shock', 'holding-tears': 'Trying not to cry', 'forced-smile': 'Forced smile', 'becoming-possessed': 'Slowly becoming possessed', 'frozen-reaction': 'Frozen reaction',
}
export const faceLabel = (name: string) => FACE_LABELS[name as PresetName] ?? name.replaceAll('-', ' ').replace(/^./, letter => letter.toUpperCase())
const ADVANCED: [keyof FacePose, string, number, number][] = [
  ['eyeOpen', 'Eye opening', 0, 1.65], ['eyeWide', 'Eye width', .65, 1.35], ['eyeAsymmetry', 'Eye asymmetry', -.8, .8],
  ['pupilX', 'Pupil horizontal', -1, 1], ['pupilY', 'Pupil vertical', -1, 1], ['pupilAsymmetry', 'Cross / diverge', -1, 1], ['pupilDilate', 'Pupil dilation', .25, 1.65],
  ['browRaise', 'Eyebrow height', -1.5, 1.5], ['browAngle', 'Eyebrow angle', -1.5, 1.5], ['browAsymmetry', 'Brow asymmetry', -1.5, 1.5],
  ['mouthOpen', 'Jaw opening', 0, 1], ['mouthWidth', 'Mouth width', -1, 1.5], ['smile', 'Smile', 0, 1.35], ['frown', 'Frown', 0, 1.2], ['smileAsymmetry', 'Smile asymmetry', -1, 1],
  ['teeth', 'Teeth visibility', 0, 1], ['tongue', 'Tongue visibility', 0, 1], ['cheeks', 'Cheek puff', 0, 1], ['nose', 'Nose scrunch', 0, 1],
  ['headTilt', 'Head tilt', -1, 1], ['squash', 'Squash and stretch', 0, 1], ['distort', 'Facial distortion', 0, 1], ['tremble', 'Trembling', 0, 1],
]
const LIBRARY_FACES = sharedAnimationLibrary.definitions.filter(definition => definition.category === 'Face')

interface Props {
  value: FacePerformanceSettings
  time: number
  duration: number
  onChange: (value: FacePerformanceSettings) => void
  onFocus?: () => void
  filmDialogue?: boolean
  library?: boolean
  onBlink?: () => void
}

/** The same controls are mounted in Character Lab and the main film Studio. */
export function FaceSettingsEditor({ value, time, duration, onChange, onFocus, filmDialogue = false, library = false, onBlink }: Props) {
  const currentPreset = value.preset ?? 'neutral', intensity = value.intensity ?? .85
  function edit(fn: (next: FacePerformanceSettings) => void) {
    const next = { ...value }
    fn(next)
    onChange(next)
  }
  function preset(name: PresetName) {
    edit(next => {
      next.preset = name; next.intensity = intensity
      delete next.events; delete next.controls; delete next.clip
    })
  }
  function control(name: keyof FacePose, amount: number) {
    if (!Number.isFinite(amount)) return
    edit(next => {
      if (!next.clip) next.preset = currentPreset
      delete next.events
      next.controls = { ...next.controls, [name]: amount }
    })
  }
  return <>
    <div className="char-section-heading"><h2>Expression preset</h2><span>Shared facial rig</span></div>
    <div className="char-face-top"><button className="char-wide" disabled={!onFocus} onClick={onFocus}>Focus face</button><button className="char-wide" onClick={() => preset('neutral')}>Neutral</button></div>
    {library && <section className="char-face-group"><h3>Facial animation library</h3>
      <select aria-label="Facial animation clip" value={value.clip?.id ?? ''} onChange={event => edit(next => {
        next.clip = event.target.value ? { id: event.target.value, speed: 1, strength: 1, mirror: false } : undefined
        delete next.preset; delete next.events; delete next.controls
      })}>
        <option value="">No library clip</option>
        {LIBRARY_FACES.map(clip => <option key={clip.id} value={clip.id}>{clip.name}</option>)}
      </select>
      {value.clip && <><label className="char-field"><span>Speed</span><input aria-label="Facial clip speed" type="range" min="0.2" max="4" step="0.05" value={value.clip.speed ?? 1} onChange={event => edit(next => { next.clip = { ...next.clip!, speed: event.target.valueAsNumber } })} /><output>{(value.clip.speed ?? 1).toFixed(2)}×</output></label>
      <label className="char-field"><span>Strength</span><input aria-label="Facial clip strength" type="range" min="0" max="1.5" step="0.05" value={value.clip.strength ?? 1} onChange={event => edit(next => { next.clip = { ...next.clip!, strength: event.target.valueAsNumber } })} /><output>{Math.round((value.clip.strength ?? 1) * 100)}%</output></label>
      <label className="char-check"><input aria-label="Mirror facial clip" type="checkbox" checked={value.clip.mirror === true} onChange={event => edit(next => { next.clip = { ...next.clip!, mirror: event.target.checked } })} /> Mirror facial clip</label><p className="char-note">Facial clips alter the face and head only. Body blocking remains in the film scene.</p></>}
    </section>}
    {PRESET_GROUPS.map(group => <section className="char-face-group" key={group.category}><h3>{group.category}</h3><div className="char-face-presets">{group.presets.map(name => <button key={name} aria-pressed={!value.clip && currentPreset === name} className={!value.clip && currentPreset === name ? 'is-on' : ''} onClick={() => preset(name)} title={`Apply ${faceLabel(name)}`}>{faceLabel(name)}</button>)}</div></section>)}
    <label className="char-field"><span>Intensity</span><input aria-label="Expression intensity" type="range" min="0" max="1" step="0.05" value={intensity} onChange={event => edit(next => { next.intensity = event.target.valueAsNumber })} /><output>{Math.round(intensity * 100)}%</output></label>
    <details className="char-face-advanced"><summary>Advanced facial controls</summary>{ADVANCED.map(([name, title, min, max]) => {
      const amount = value.controls?.[name] ?? EXPRESSION_PRESETS[currentPreset]?.[name] ?? NEUTRAL_FACE[name]
      return <label className="char-field" key={name}><span>{title}</span><input aria-label={title} type="range" min={min} max={max} step="0.01" value={amount} onChange={event => control(name, event.target.valueAsNumber)} /><output>{Number(amount).toFixed(2)}</output></label>
    })}</details>
    <details className="char-face-idle"><summary>Idle behaviour</summary>
      <label className="char-check"><input aria-label="Blink and saccades" type="checkbox" checked={value.idle !== false} onChange={event => edit(next => { next.idle = event.target.checked })} /> Seeded blinks and saccades</label>
      <label className="char-check"><input aria-label="Track camera with pupils" type="checkbox" checked={!!value.eyeTracking} onChange={event => edit(next => { next.eyeTracking = event.target.checked })} /> Track camera with pupils</label>
      {onBlink && <button className="char-wide" onClick={onBlink}>Blink once</button>}
    </details>
    <div className="char-section-heading"><h2>Expression sequence</h2><span>{value.events?.length ?? 0}/16</span></div>
    <button className="char-wide" disabled={time >= duration - .2 || (value.events?.length ?? 0) >= 16} onClick={() => {
      const eventDuration = Math.min(1.6, duration - time)
      edit(next => { next.events = [...next.events ?? [], { start: time, duration: eventDuration, preset: currentPreset, intensity, transition: Math.min(.25, eventDuration * .25), exit: Math.min(.2, eventDuration * .2) }].sort((a, b) => a.start - b.start) })
    }}>＋ Add {faceLabel(currentPreset)} at playhead</button>
    <button className="char-wide" onClick={() => {
      const names: PresetName[] = ['goofy','confused','suspicious','terrified','possessed']
      edit(next => { next.events = names.map((name, index) => ({ start: duration * index / names.length, duration: duration / names.length, preset: name, intensity: .85, transition: .18, exit: .18 })) })
    }}>Load five-expression demo</button>
    {value.events?.map((event, index) => <div className="char-face-event" key={`${event.start}-${index}`}>
      <span className="char-face-event-seek">{faceLabel(event.preset)}<small>{event.start.toFixed(2)}s · {event.duration.toFixed(2)}s</small></span>
      <button aria-label={`Remove ${faceLabel(event.preset)}`} title="Remove event" onClick={() => edit(next => { next.events = next.events?.filter((_, item) => item !== index) })}>×</button>
    </div>)}
    {filmDialogue && <section className="char-face-group"><h3>Recorded dialogue</h3><label className="char-check"><input aria-label="Animate recorded dialogue" type="checkbox" checked={(value.speech?.intensity ?? .9) > 0} onChange={event => edit(next => { next.speech = { mode: 'viseme', intensity: event.target.checked ? .9 : 0, ...next.speech } })} /> Use the actor's recorded voice</label><label className="char-field"><span>Speech intensity</span><input aria-label="Film speech intensity" type="range" min="0" max="1" step="0.05" value={value.speech?.intensity ?? .9} onChange={event => edit(next => { next.speech = { mode: 'viseme', ...next.speech, intensity: event.target.valueAsNumber } })} /><output>{Math.round((value.speech?.intensity ?? .9) * 100)}%</output></label><p className="char-note">Uses visemes analysed from the actual scene WAV, aligned to the film clock. No speech is generated here.</p></section>}
  </>
}
