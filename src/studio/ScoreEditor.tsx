import { useEffect, useState } from 'react'
import { MUSIC_STEMS, type SoundPhase, type MusicStem } from '../audio/library.ts'
import { addScorePhase, createScorePlan, DEFAULT_MIX, pulseBpm, validateScorePlan, type AdaptiveScorePlan, type MusicBeat } from '../audio/orchestration.ts'
import { useStudio } from './studioStore.ts'
import type { SceneConfig } from '../cinematic/types.ts'

const STATES: SoundPhase[] = ['normal', 'suspicion', 'investigation', 'fear', 'chase', 'silence', 'jumpscare', 'aftermath']
const SHAPES = ['unease', 'nearness', 'aftermath'] as const
const clamp01 = (value: number, fallback: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback
const clonePlan = (plan: AdaptiveScorePlan): AdaptiveScorePlan => ({ ...plan, master: plan.master ?? .65, beats: plan.beats.map(beat => ({ ...beat, position: beat.position?.slice() as [number, number, number] | undefined, stems: { ...beat.stems } })) })

function numberField(label: string, value: number, min: number, max: number, step: number, onChange: (value: number) => void, disabled = false) {
  return <label><span>{label}</span><input aria-label={label} type="number" min={min} max={max} step={step} value={value} disabled={disabled} onChange={event => Number.isFinite(event.target.valueAsNumber) && onChange(event.target.valueAsNumber)} /></label>
}

export function ScoreEditor({ onPlay, onSeek, onNotice }: { onPlay: () => void; onSeek: (time: number) => void; onNotice: (text: string) => void }) {
  const st = useStudio()
  const scene = st.cfg as SceneConfig
  const [draft, setDraft] = useState<AdaptiveScorePlan>(() => scene.audio.orchestration ? clonePlan(scene.audio.orchestration) : createScorePlan('dread', scene.duration))
  const [shape, setShape] = useState<(typeof SHAPES)[number]>('unease')
  const [selected, setSelected] = useState(draft.beats[0]?.id ?? '')
  useEffect(() => {
    const next = scene.audio.orchestration ? clonePlan(scene.audio.orchestration) : createScorePlan('dread', scene.duration)
    setDraft(next); setSelected(next.beats[0]?.id ?? '')
  }, [st.sceneId, scene.audio.orchestration])
  const errors = validateScorePlan(draft, scene.duration)
  const beat = draft.beats.find(item => item.id === selected) ?? draft.beats[0]
  const updateBeat = (id: string, patch: Partial<MusicBeat>) => {
    const beats = draft.beats.map(item => item.id === id ? { ...item, ...patch, ...(patch.state ? { impact: undefined, impactDuration: undefined, muffle: patch.state === 'silence' || undefined, stems: undefined } : {}), ...(patch.state === 'jumpscare' ? { impact: 'variation:shock:composite', impactDuration: .85 } : {}) } : item).sort((a, b) => a.at - b.at)
    setDraft({ ...draft, beats })
  }
  const addPhase = () => {
    if (!beat || draft.beats.length >= 24 || errors.length) return
    try {
      const at = Math.min(scene.duration, Math.max(0, beat.at + 2))
      const next = addScorePhase(draft, at)
      setDraft(next)
      setSelected(next.beats.filter(candidate => !draft.beats.some(existing => existing.id === candidate.id))[0]?.id ?? beat.id)
    } catch (error) { onNotice((error as Error).message) }
  }
  const apply = () => {
    if (errors.length || st.exporting) return
    const copy = clonePlan({ ...draft, enabled: true })
    st.edit((cfg: SceneConfig) => { cfg.audio.orchestration = copy }); onNotice('Adaptive score applied to this local scene draft. Save explicitly to keep it.')
  }
  const setEnabled = (enabled: boolean) => {
    if (errors.length || st.exporting) return
    st.edit((cfg: SceneConfig) => { cfg.audio.orchestration = clonePlan({ ...draft, enabled }) })
  }

  return <section className="score-editor">
    <h3>Adaptive scene score</h3><p className="st-hint">Music reacts to authored story phases—not guessed emotions or automatic scene analysis. Only the pulse changes tempo; tonal stems remain registered.</p>
    <div className="score-transport"><strong>{st.sceneId} · {scene.duration.toFixed(2)}s</strong><button disabled={!draft.enabled} onClick={onPlay}>{st.playing ? '❚❚ Pause film' : '▶ Play score with film'}</button></div>
    <div className="score-presets">
      <label><span>Music family</span><select aria-label="Score family" value={draft.family} disabled={st.exporting} onChange={event => setDraft({ ...draft, family: event.target.value as AdaptiveScorePlan['family'] })}><option value="dread">Dread · dark ambient</option><option value="folk">Folk-horror study</option><option value="orchestral">Orchestral horror</option><option value="psychological">Psychological tension</option></select></label>
      <label><span>Starting shape</span><select aria-label="Score shape" value={shape} onChange={event => setShape(event.target.value as (typeof SHAPES)[number])}>{SHAPES.map(key => <option key={key} value={key}>{key}</option>)}</select></label>
      <button disabled={st.exporting} onClick={() => { const next = createScorePlan(draft.family, scene.duration, shape, draft.master ?? .65, draft.seed); setDraft({ ...next, enabled: draft.enabled }); setSelected(next.beats[0].id) }}>Load starting shape</button>
    </div>
    <div className="score-master">{numberField('Seed', draft.seed, 0, 1000000, 1, value => setDraft({ ...draft, seed: Math.round(value) }), st.exporting)}{numberField('Adaptive master', draft.master ?? .65, 0, 1, .05, value => setDraft({ ...draft, master: clamp01(value, draft.master ?? .65) }), st.exporting)}</div>
    <fieldset className={draft.enabled ? 'score-enabled' : ''}><legend>Scene behavior</legend><label className="layer-loop"><input aria-label="Enable orchestration" type="checkbox" checked={draft.enabled} disabled={!!errors.length || st.exporting} onChange={event => setEnabled(event.target.checked)} /><span>{draft.enabled ? 'Adaptive scoring enabled. Static BGM is held as fallback.' : 'Enable this authored score plan to use the stems and phase controls.'}</span></label></fieldset>
    <div className="score-lane" aria-label="Audio phase timeline">{draft.beats.map((item, index) => {
      const end = draft.beats[index + 1]?.at ?? scene.duration
      const labelStyle = item.state === 'silence' ? 'silence' : ['fear', 'chase', 'jumpscare'].includes(item.state) ? 'danger' : ''
      return <button key={item.id} className={`${item.id === beat?.id ? 'on ' : ''}${labelStyle}`} style={{ flex: `${Math.max(.01, end - item.at)} 0 110px` }} disabled={st.exporting} onClick={() => setSelected(item.id)} aria-label={`Select audio phase ${item.id} ${item.state}`}><strong>{item.state}</strong><span>{item.at.toFixed(2)}s · {Math.max(0, end - item.at).toFixed(2)}s</span><small>{item.state === 'jumpscare' ? 'bounded impact' : item.state === 'silence' || item.muffle ? 'temporary quiet' : `${pulseBpm(draft.family, item).toFixed(0)} BPM · pulse`}</small></button>
    })}</div>
    <div className="score-timeline-actions"><button disabled={!beat || !!errors.length || draft.beats.length >= 24 || st.exporting} onClick={addPhase}>＋ Add phase</button><button disabled={!beat || st.exporting} onClick={() => beat && onSeek(Math.min(scene.duration, Math.max(0, beat.at)))}>Go to phase</button><button disabled={!beat || draft.beats.length <= 1 || st.exporting} onClick={() => { if (!beat) return; const beats = draft.beats.filter(item => item.id !== beat.id); setDraft({ ...draft, beats }); setSelected(beats[0].id) }}>Delete phase</button></div>
    {beat && <div className="score-beat-editor">
      <h4>Edit {beat.id} <span>at {beat.at.toFixed(2)}s</span></h4>
      <div className="score-beat-fields">
        <label><span>Phase / emotion</span><select aria-label="Phase state" value={beat.state} disabled={st.exporting} onChange={event => updateBeat(beat.id, { state: event.target.value as SoundPhase })}>{STATES.map(state => <option key={state} value={state}>{state}</option>)}</select></label>
        {numberField('Phase at (s)', beat.at, 0, scene.duration, .01, value => updateBeat(beat.id, { at: value }))}
        {numberField('Fade to phase (s)', beat.transition, 0, 8, .1, value => updateBeat(beat.id, { transition: value }), st.exporting)}
        <div className="score-tempo">
          <label><span>Pulse timing</span><select aria-label="Tempo mode" value={beat.bpm ? 'custom' : 'state'} disabled={st.exporting} onChange={event => updateBeat(beat.id, event.target.value === 'custom' ? { bpm: Math.round(pulseBpm(draft.family, beat)), tempo: undefined } : { bpm: undefined })}><option value="state">State-based gradual curve</option><option value="custom">Explicit pulse BPM</option></select></label>
          {numberField('Pulse BPM', pulseBpm(draft.family, beat), 40, 180, 1, value => updateBeat(beat.id, { bpm: Math.round(value), tempo: undefined }), !beat.bpm || st.exporting)}
        </div>
        {numberField('Ambience multiplier', beat.ambience ?? sampleAmbience(beat.state), 0, 1, .05, value => updateBeat(beat.id, { ambience: clamp01(value, 0) }), st.exporting)}
      </div>
      <div className="stem-controls"><h5>Stem layers <span>{beat.state === 'silence' ? 'silent, by design' : 'relative levels'}</span></h5>{MUSIC_STEMS.map((stem: MusicStem) => <label key={stem}><span>{stem}</span><input aria-label={`${stem} stem level`} type="range" min="0" max="1" step=".01" disabled={beat.state === 'silence' || st.exporting} value={clamp01(beat.stems?.[stem] ?? DEFAULT_MIX[beat.state][stem], 0)} onChange={event => updateBeat(beat.id, { stems: { ...beat.stems, [stem]: clamp01(event.target.valueAsNumber, 0) } })} /><output>{Math.round(clamp01(beat.stems?.[stem] ?? DEFAULT_MIX[beat.state][stem], 0) * 100)}%</output></label>)}<label className="layer-loop"><input type="checkbox" aria-label="Hold sound effects" disabled={st.exporting} checked={!!beat.muffle} onChange={event => updateBeat(beat.id, { muffle: event.target.checked })} /><span>Temporary quiet · stop active SFX</span></label></div>
      {beat.state === 'silence' && <p className="sound-identity">Music fades out; ambient beds use the displayed multiplier, with complete environmental silence as the default. SFX are held during this phase and are not automatically replayed after a scrub.</p>}
      {beat.state === 'jumpscare' && <div className="score-impact-fields"><label><span>Impact</span><select aria-label="Impact sound" value={beat.impact ?? 'variation:shock:composite'} disabled={st.exporting} onChange={event => updateBeat(beat.id, { impact: event.target.value })}><option value="variation:shock:composite">Layered shock · four takes</option><option value="film_impact_01">Cinematic impact · take 1</option><option value="film_impact_02">Cinematic impact · take 2</option><option value="film_impact_03">Cinematic impact · take 3</option><option value="film_impact_04">Cinematic impact · take 4</option></select></label>{numberField('Impact duration (s)', beat.impactDuration ?? .85, .05, 3.8, .05, value => updateBeat(beat.id, { impactDuration: value }))}<span className="st-hint">Static world placement; follow an actor symbolically by authoring updated events, not by imagined tracking.</span><button disabled={!st.target || st.exporting} onClick={() => st.target && updateBeat(beat.id, { position: st.target.toArray() as [number, number, number] })}>{beat.position ? `Use 3D target · ${beat.position.map(v => v.toFixed(1)).join(', ')}` : 'Use current 3D target'}</button>{beat.position && <button disabled={st.exporting} onClick={() => updateBeat(beat.id, { position: undefined })}>Clear position</button>}<p className="sound-research">One bounded impact, no automatic jumps on load or scrubbing. Leave at least 0.6s before the next phase and at least 0.05s after the first frame.</p></div>}
    </div>}
    {errors.length > 0 && <div className="layer-error" role="alert"><strong>Resolve the score before applying it:</strong>{errors.map(error => <p key={error}>{error}</p>)}</div>}
    <div className="score-apply-bar"><button className="st-sound-apply" disabled={!!errors.length || st.exporting} onClick={apply}>Apply score to scene</button><button disabled={!scene.audio.orchestration || st.exporting} onClick={() => { st.edit((cfg: SceneConfig) => { delete cfg.audio.orchestration }); onNotice('Adaptive plan removed. Static BGM and camera timing are unchanged.') }}>Remove plan</button></div>
    <p className="st-hint">Apply and Undo affect this draft only. Use Save explicitly to persist a scene file; audio experiments never rewrite Ink, cameras or choices.</p>
  </section>
}
function sampleAmbience(state: SoundPhase) { return DEFAULT_MIX[state].ambience }
