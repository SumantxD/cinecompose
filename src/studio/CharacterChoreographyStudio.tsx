import { useEffect, useRef, useState } from 'react'
import * as player from '../app/player.ts'
import { clock } from '../cinematic/clock.ts'
import {
  CHARACTER_ANCHORS, CHARACTER_EASES, CHARACTER_MOTIONS, CHARACTER_SHOT_SIZES,
  CHARACTER_TEMPLATES, CHARACTER_CATEGORIES, CHARACTER_TRANSITIONS, makeCharacterSequence, sequenceDuration,
  validateCharacterSequence,
  type CharacterAnchor, type CharacterShot, type CharacterSequence, type CharacterTransition as Transition,
} from '../cinematic/characterChoreography.ts'
import { characterActorIds, characterRuntime } from '../cinematic/CharacterCameraRig.ts'
import type { SceneConfig, Vec3 } from '../cinematic/types.ts'
import { linesForScene } from './lines.ts'
import { SCENE_FILES } from '../scenes/registry'
import { saveSceneDocument, withCharacterSequence } from './saveScene.ts'
import { useStudio } from './studioStore.ts'

const categories = CHARACTER_CATEGORIES.map(([id]) => id)
const clone = <T,>(value: T): T => structuredClone(value)
const bound = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
const label = (text: string) => text.replaceAll('-', ' ')

function NumberField({ name, value, min, max, step = .1, onChange, hint }: { name: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; hint?: string }) {
  return <label className="char-field" title={hint}><span>{name}</span><input aria-label={name} type="number" min={min} max={max} step={step} value={value} onChange={e => onChange(bound(+e.target.value, min, max))} /></label>
}
function Range({ name, value, min, max, step = .1, onChange, hint }: { name: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; hint?: string }) {
  return <label className="char-range" title={hint}><span>{name} <b>{value.toFixed(step < .1 ? 2 : 0)}</b></span><input aria-label={name} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(bound(+e.target.value, min, max))} /></label>
}
function Choice<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return <label className="char-field"><span>{name}</span><select aria-label={name} value={value} onChange={e => onChange(e.target.value as T)}>{options.map(option => <option key={option} value={option}>{label(option)}</option>)}</select></label>
}
function Check({ name, value, onChange }: { name: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="char-check"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /><span>{name}</span></label>
}

/** Logical shots stay in this editor. Story Ink, authored camera paths and actor clips are untouched. */
export function CharacterChoreographyStudio({ active = true }: { active?: boolean }) {
  const st = useStudio()
  const [draft, setDraft] = useState<CharacterSequence>(() => clone(st.cfg.props?.characterChoreography ?? makeCharacterSequence('thinking-slow-push', st.t, 'aarav')))
  const [past, setPast] = useState<CharacterSequence[]>([])
  const [future, setFuture] = useState<CharacterSequence[]>([])
  const [selected, setSelected] = useState(0)
  const [category, setCategory] = useState('all')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [prepared, setPrepared] = useState(false)
  const [previewTime, setPreviewTime] = useState(st.t)
  const [previewWarning, setPreviewWarning] = useState('')
  const [newId, setNewId] = useState(`${st.sceneId}_character_study`)
  const [saving, setSaving] = useState(false)
  const [actors, setActors] = useState(['aarav'])
  const live = useRef(draft)
  const previewing = useRef(false)
  const errors = validateCharacterSequence(draft, st.cfg.duration)
  const shot = draft.shots[selected] ?? draft.shots[0]
  const total = sequenceDuration(draft)
  const visible = CHARACTER_TEMPLATES.filter(template => (category === 'all' || template.category === category) && (template.name + template.category + template.intent).toLowerCase().includes(query.toLowerCase()))

  useEffect(() => {
    const next = clone(st.cfg.props?.characterChoreography ?? makeCharacterSequence('thinking-slow-push', 0, st.cfg.props?.characterChoreography?.actor ?? 'aarav'))
    live.current = next; setDraft(next); setPast([]); setFuture([]); setSelected(0); setPreviewTime(st.t)
    setNewId(`${st.sceneId}_character_study`)
    setStatus('')
  }, [st.sceneId])

  useEffect(() => { live.current = draft }, [draft])

  const restore = () => {
    const state = useStudio.getState()
    previewing.current = false; setPrepared(false); setPreviewWarning('')
    state.set({ playing: false, t: Math.min(state.t, state.cfg.duration) })
    player.previewScene(state.cfg, state.t, linesForScene(state.sceneId))
    player.setPaused(true)
  }

  // No autosave: an experiment hides its cinematic layer on tab/scene switches and restores the existing scene.
  useEffect(() => {
    if (!active) restore()
    return () => {
      if (previewing.current) {
        const state = useStudio.getState()
        state.set({ playing: false })
        player.previewScene(state.cfg, state.t, linesForScene(state.sceneId))
        player.setPaused(true)
        previewing.current = false
      }
    }
  }, [active, st.sceneId])

  useEffect(() => {
    if (!st.playing) { setPreviewTime(clock.t); setPreviewWarning(characterRuntime.warning ?? ''); return }
    let raf = 0
    const tick = () => {
      const state = useStudio.getState()
      setPreviewTime(clock.t)
      setPreviewWarning(characterRuntime.warning ?? '')
      if (previewing.current) {
        const end = Math.min(state.cfg.duration, sequenceDuration(live.current))
        if (clock.t >= end || !state.playing) {
          state.set({ playing: false, t: Math.min(clock.t, end) })
          player.setPaused(true); setPreviewTime(Math.min(clock.t, end)); return
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [st.playing])

  const preview = (sequence = draft, at?: number) => {
    const next = { ...sequence, enabled: true }
    const limit = Math.min(st.cfg.duration, sequenceDuration(next))
    const time = bound(at ?? (st.t >= 0 && st.t < limit ? st.t : next.shots[0]?.at ?? 0), 0, limit)
    previewing.current = true; setPrepared(true); live.current = next
    requestAnimationFrame(() => requestAnimationFrame(() => setPreviewWarning(characterRuntime.warning ?? '')))
    player.previewScene(withCharacterSequence(st.cfg, next), time, linesForScene(st.sceneId))
    if (import.meta.env.DEV) Object.assign(window, { charChoreographyPreview: { sequence: clone(next), at: time, sceneActor: player.scene.props?.characterChoreography?.actor } })
    st.set({ t: time, playing: false }); setPreviewTime(time)
    player.setPaused(true)
  }
  const update = (fn: (next: CharacterSequence) => void, fromShotStart = true) => {
    const next = clone(draft); fn(next)
    setPast(old => [...old.slice(-49), clone(draft)]); setFuture([])
    setDraft(next); live.current = next; setStatus('')
    if (shot) preview(next, fromShotStart ? next.shots[selected]?.at ?? 0 : Math.min(st.t, sequenceDuration(next)))
  }
  const patch = (values: Partial<CharacterShot>) => update(next => Object.assign(next.shots[selected], values))
  const history = (direction: -1 | 1) => {
    const from = direction < 0 ? past : future
    const value = from.at(-1)
    if (!value) return
    const record = clone(value)
    if (direction < 0) { setPast(values => values.slice(0, -1)); setFuture(values => [...values, clone(draft)]) }
    else { setFuture(values => values.slice(0, -1)); setPast(values => [...values, clone(draft)]) }
    setDraft(record); live.current = record; setSelected(Math.min(selected, record.shots.length - 1)); preview(record)
  }
  const play = () => {
    const state = useStudio.getState()
    if (state.playing) { state.set({ playing: false, t: clock.t }); player.setPaused(true); return }
    const end = Math.min(state.cfg.duration, sequenceDuration(live.current))
    const next = previewing.current ? withCharacterSequence(state.cfg, live.current) : state.cfg
    const time = clock.t >= end - .01 ? 0 : state.t
    player.previewScene(next, time, linesForScene(state.sceneId))
    state.set({ t: time, playing: true }); player.setPaused(false)
  }
  const load = (id: string) => {
    const total = CHARACTER_TEMPLATES.find(template => template.id === id)?.shots.reduce((sum, item) => sum + item.duration, 0) ?? 7
    const firstAt = Math.min(st.t, Math.max(0, st.cfg.duration - total))
    const next = makeCharacterSequence(id, firstAt, draft.actor)
    setPast(old => [...old.slice(-49), clone(draft)]); setFuture([]); setSelected(0)
    setDraft(next); live.current = next; setStatus('Loaded as an editable draft. Save to write the scene.')
    preview(next, firstAt)
  }
  const save = async () => {
    if (errors.length) { setStatus(errors.join(' · ')); return }
    if (draft.shots.some(item => !item.id.trim() || !draft.actor.trim())) { setStatus('Give the sequence, shots and actor valid ids.'); return }
    setSaving(true); setStatus('Validating and saving…')
    const next: SceneConfig = clone(st.cfg)
    next.props = { ...next.props, characterChoreography: clone(draft) }
    const error = await saveSceneDocument(next)
    if (!error) { st.replace(next); preview(draft); setStatus(`Saved ${SCENE_FILES.get(st.sceneId) ?? 'scene JSON'}.`) }
    else { setStatus(error); player.previewScene(st.cfg, st.t, linesForScene(st.sceneId)); player.setPaused(true) }
    setSaving(false)
  }
  const saveAs = async () => {
    if (errors.length) { setStatus(errors.join(' · ')); return }
    if (!/^[a-z][\w-]*$/.test(newId)) { setStatus('Scene id must start with a lowercase letter; use letters, numbers, _ or -.'); return }
    if (SCENE_FILES.has(newId)) { setStatus('That scene already exists. Choose a new id.'); return }
    setSaving(true)
    const next: SceneConfig = withCharacterSequence(clone(st.cfg), draft); next.sceneId = newId
    const error = await saveSceneDocument(next, newId)
    if (error) setStatus(error)
    else { st.load(newId); setStatus(`Created ${SCENE_FILES.get(newId)}.`) }
    setSaving(false)
  }
  const exportJson = async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `${draft.actor}-character-choreography.json`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const importJson = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { setStatus('Sequence JSON must be under 2 MiB.'); return }
    try {
      const value = JSON.parse(await file.text()) as CharacterSequence
      const messages = validateCharacterSequence(value, st.cfg.duration)
      if (messages.length) { setStatus(messages.join(' · ')); return }
      const next = clone(value); setPast(old => [...old.slice(-49), clone(draft)]); setFuture([])
      setDraft(next); live.current = next; setSelected(0); preview(next, next.shots[0].at); setStatus('Imported editable sequence. Nothing saved yet.')
    } catch { setStatus('Could not read sequence JSON. Existing shots kept.') }
  }
  const uniqueShotId = (sequence: CharacterSequence, base: string) => {
    let i = 1; while (sequence.shots.some(item => item.id === `${base}-${i}`)) i++
    return `${base}-${i}`
  }

  return <div className="cce-studio character-studio">
    <section className="cce-library">
      <div className="studio-heading"><div><span className="eyebrow">Main Studio · films, not metadata</span><h3>Character choreography</h3></div></div>
      <p className="cce-help">Complete shot sequences anchored to the actor. Preview is non-destructive; save only when ready.</p>
      <label className="char-field char-search"><span>Find a sequence</span><input aria-label="Search character choreography" type="search" placeholder="Realisation, suspicion, eye match…" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="cce-categories" aria-label="Sequence category">{['all', ...categories].map(item => <button key={item} aria-pressed={category === item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item === 'all' ? 'All' : label(item)}</button>)}</div>
      <div className="character-preset-count">{visible.length} / {CHARACTER_TEMPLATES.length} complete sequences</div>
      <div className="character-preset-list">{visible.map(template => <button key={template.id} className="character-preset" onClick={() => load(template.id)} title={`${template.intent}. Replace the current editable draft; original scene unchanged.`}>
        <span className="character-preset-category">{template.category}</span><strong>{template.name}</strong><small>{template.intent}</small><span className="character-preset-meta">{template.shots.length} shots · {template.shots.reduce((sum, item) => sum + item.duration, 0).toFixed(1)}s · Load preset ↗</span>
      </button>)}</div>
    </section>
    <section className="cce-editor character-editor">
      <div className="studio-heading"><div><span className="eyebrow">Editable sequence</span><h3>{draft.name}</h3></div><button disabled={!prepared} onClick={restore}>Original scene</button></div>
      <div className="character-transport">
        <button className="cce-play" onClick={() => previewing.current ? play() : preview(draft)}>{st.playing && prepared ? '❚❚ Pause' : prepared ? '▶ Resume' : '▶ Preview sequence'}</button>
        <span className="char-time">{previewTime.toFixed(2)}s</span>
        {previewWarning && <div className="character-validation" role="alert">{previewWarning}. Original scene shown.</div>}
        <div className="top-controls"><button disabled={!past.length} onClick={() => history(-1)} title="Undo draft edit">↶ Undo</button><button disabled={!future.length} onClick={() => history(1)} title="Redo draft edit">↷ Redo</button></div>
      </div>
      <div className="char-timeline" aria-label="Character shot timeline">{draft.shots.map((item, index) => <button key={item.id} className={index === selected ? 'selected' : ''} aria-label={`Shot ${index + 1}, ${label(item.size)}`} style={{ flexGrow: item.duration }} onClick={() => { setSelected(index); preview(draft, item.at) }}><b>{index + 1}</b><span>{label(item.size)}<small>{item.duration.toFixed(1)}s</small></span></button>)}</div>
      <div className="character-sequence-settings">
        <label className="char-field actor-field"><span>Actor id</span><input aria-label="Actor id" list="character-actor-options" value={draft.actor} onFocus={() => setActors([...new Set(['aarav', ...characterActorIds()])])} onChange={e => update(next => { next.actor = e.target.value }, false)} /><datalist id="character-actor-options">{actors.map(id => <option key={id} value={id} />)}</datalist></label>
        <Check name="Enable sequence in scene" value={draft.enabled} onChange={enabled => update(next => { next.enabled = enabled })} />
        <button onClick={exportJson}>Sequence JSON</button>
        <label className="char-file">Import JSON<input type="file" accept="application/json,.json" onChange={e => void importJson(e.target.files?.[0])} /></label>
      </div>
      {shot ? <>
        <div className="character-shot-heading"><span><b>Shot {selected + 1}</b> · {label(shot.size)} · {label(shot.motion)}</span><div><button disabled={draft.shots.length >= 5} title="Max five shots per complete sequence" onClick={() => update(next => { const item = clone(shot); item.id = uniqueShotId(next, 'shot'); item.at = sequenceDuration(next); item.duration = 2; next.shots.push(item); setSelected(next.shots.length - 1) })}>＋ Shot</button><button disabled={draft.shots.length <= 1} onClick={() => update(next => { next.shots.splice(selected, 1); next.shots.forEach((item, i) => { if (i) item.at = next.shots[i - 1].at + next.shots[i - 1].duration }); setSelected(Math.max(0, selected - 1)) })}>Delete</button></div></div>
        <div className="character-fields-scroll">
          <fieldset><legend>Framing on the actor</legend><div className="character-fields-grid">
            <Choice name="Shot size" options={CHARACTER_SHOT_SIZES} value={shot.size} onChange={size => patch({ size })} />
            <Choice name="Camera anchor" options={CHARACTER_ANCHORS} value={shot.anchor} onChange={anchor => patch({ anchor: anchor as CharacterAnchor })} />
            <NumberField name="Distance (m)" value={shot.distance} min={.08} max={30} step={.05} hint="Measured from the selected actor anchor, then scaled by actor height." onChange={distance => patch({ distance })} />
            <NumberField name="Height offset (m)" value={shot.heightOffset} min={-2} max={3} step={.02} onChange={heightOffset => patch({ heightOffset })} />
            <Range name="Angle around actor" value={shot.yaw} min={-180} max={180} hint="0 = character's forward direction; 180 = behind." onChange={yaw => patch({ yaw })} />
            <Range name="Elevation" value={shot.elevation} min={-35} max={80} onChange={elevation => patch({ elevation })} />
            <Range name="Screen left / right" value={shot.screenX} min={-.45} max={.45} step={.01} onChange={screenX => patch({ screenX })} />
            <Range name="Screen up / down" value={shot.screenY} min={-.35} max={.35} step={.01} onChange={screenY => patch({ screenY })} />
          </div></fieldset>
          <fieldset><legend>Movement and lens</legend><div className="character-fields-grid">
            <Choice name="Camera movement" options={CHARACTER_MOTIONS} value={shot.motion} onChange={motion => patch({ motion })} />
            <NumberField name="Movement amount" value={shot.amount} min={-180} max={180} step={.05} hint="Dolly: metres. Orbit/pan/tilt/whip: degrees. Handheld: bounded displacement." onChange={amount => patch({ amount })} />
            <Choice name="Easing" options={CHARACTER_EASES} value={shot.ease} onChange={ease => patch({ ease })} />
            <Range name="Roll (degrees)" value={shot.roll} min={-12} max={12} onChange={roll => patch({ roll })} />
            <Range name="End roll (degrees)" value={shot.rollTo} min={-12} max={12} onChange={rollTo => patch({ rollTo })} />
            <NumberField name="Lens FOV" value={shot.fov} min={8} max={110} onChange={fov => patch({ fov })} />
            <NumberField name="Portrait FOV" value={shot.fovPortrait ?? Math.round(shot.fov * 135) / 100} min={8} max={110} onChange={fovPortrait => patch({ fovPortrait })} />
          </div></fieldset>
          <fieldset><legend>Timing and grammar</legend><div className="character-fields-grid">
            <NumberField name="Start time (s)" value={shot.at} min={0} max={Math.max(0, st.cfg.duration - .1)} onChange={at => patch({ at })} />
            <NumberField name="Duration (s)" value={shot.duration} min={.1} max={12} onChange={duration => update(next => { next.shots[selected].duration = duration; for (let i = selected + 1; i < next.shots.length; i++) next.shots[i].at = next.shots[i - 1].at + next.shots[i - 1].duration })} />
            <Choice name="Entry transition" options={CHARACTER_TRANSITIONS} value={shot.transition} onChange={transition => patch({ transition: transition as Transition })} />
            <label className="char-field"><span>Look actor</span><input aria-label="Look actor" value={shot.lookActor ?? draft.actor} onChange={e => patch({ lookActor: e.target.value })} /></label>
            <Choice name="Look / focus anchor" options={CHARACTER_ANCHORS} value={shot.lookAnchor ?? shot.anchor} onChange={lookAnchor => patch({ lookAnchor })} />
          </div></fieldset>
          {shot.anchor === 'point' && <fieldset><legend>Coordinate anchor</legend><div className="char-point-grid">{(shot.point ?? [0, 1.6, 0]).map((value, index) => <NumberField key={index} name={`Point ${['X', 'Y', 'Z'][index]}`} min={-30} max={30} value={value} onChange={number => patch({ point: (shot.point ?? [0, 1.6, 0]).map((old, i) => i === index ? number : old) as Vec3 })} />)}</div></fieldset>}
          <fieldset><legend>Focus and camera-side light</legend><div className="character-fields-grid">
            <Check name="Depth of field (explicit)" value={shot.focus} onChange={focus => patch({ focus })} />
            <NumberField name="Aperture (f-number)" value={shot.aperture} min={1} max={16} onChange={aperture => patch({ aperture })} />
            <NumberField name="Focus range (m)" value={shot.focusRange} min={.05} max={30} step={.05} onChange={focusRange => patch({ focusRange })} />
            <Check name="Override eye light" value={shot.eyeLight !== undefined} onChange={enabled => patch({ eyeLight: enabled ? 90 : undefined })} />
            {shot.eyeLight !== undefined && <NumberField name="Eye light intensity" value={shot.eyeLight} min={0} max={160} step={1} onChange={eyeLight => patch({ eyeLight })} />}
          </div></fieldset>
        </div>
      </> : <p>No shot selected. Load a complete sequence from the library.</p>}
      {errors.length > 0 && <p className="character-validation" role="alert">{errors.slice(0, 3).join(' · ')}</p>}
      <div className="character-savebar"><button className="cce-apply" disabled={saving || errors.length > 0} onClick={() => void save()}>{saving ? 'Saving…' : 'Save to scene'}</button><label className="char-field"><span>Save as new scene id</span><input aria-label="New scene id" value={newId} onChange={e => setNewId(e.target.value)} /></label><button disabled={saving || errors.length > 0} onClick={() => void saveAs()}>Save as new</button></div>
      <div className="character-status" role="status" aria-live="polite">{status || `${draft.shots.length} shots · ${total.toFixed(2)}s · Direct camera / rack focus only; actor animation unchanged.`}</div>
    </section>
  </div>
}
