import { useEffect, useMemo, useState } from 'react'
import './voiceDirector.css'

type Beat = { id: string; sceneId: string; actor: string; modelSpeaker: string; text: string; from: string; to: string; direction: string; instruction: string; narrativeContext: string; sources: { clipId: string; sentence?: number }[] }
type Take = { beatId: string; take: number; fingerprint: string; jobId: string; url: string; sha256: string; probe?: { duration: number }; request: unknown }
type Plan = { episodeId: string; storyDirection: string; runId: string; characters: Record<string, { name: string; actor: string; speaker: string; baseline: string; provisional?: boolean }>; scenes: Record<string, { title: string; state: string; context: string }>; beats: Beat[]; omitted: string[]; takes: Take[]; progress: { beatId: string; take: number; status: string; detail?: string }[] }
type Delta = { direction?: string; feedback?: string; selected?: string }

export function VoiceDirector() {
  const [plan, setPlan] = useState<Plan | null>(null)
  const [sceneId, setSceneId] = useState('house_arrival')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('Reading the episode and its emotional map. No speech has been requested.')
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState<Record<string, Delta>>(() => { try { return JSON.parse(localStorage.getItem('cine-voice-direction-v1') || '{}') } catch { return {} } })
  const load = () => fetch('/__voice-director/').then(async response => { const body = await response.json(); if (!response.ok) throw Error(body.error); return body as Plan })
  const refresh = async () => { try { setPlan(await load()); setError('') } catch (caught) { setError(caught instanceof Error ? caught.message : String(caught)) } }
  useEffect(() => { void refresh() }, [])
  useEffect(() => { try { localStorage.setItem('cine-voice-direction-v1', JSON.stringify(drafts)) } catch {} }, [drafts])
  useEffect(() => { if (plan?.progress.some(item => ['starting', 'running'].includes(item.status))) { const timer = window.setTimeout(refresh, 1500); return () => clearTimeout(timer) } }, [plan])
  const beats = useMemo(() => plan?.beats.filter(beat => beat.sceneId === sceneId) ?? [], [plan, sceneId])
  const scene = plan?.scenes[sceneId]
  const edit = (id: string, value: Delta) => setDrafts(old => ({ ...old, [id]: { ...old[id], ...value } }))
  const generate = async (beat: Beat, takes: number) => {
    setBusy(beat.id); setError('')
    let completed = 0
    try {
      for (let take = 1; take <= takes; take++) {
        setMessage(`${beat.id}: generating take ${take} of ${takes}. The local model may need to load first.`)
        const response = await fetch('/__voice-director/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ beatId: beat.id, take, direction: drafts[beat.id]?.direction, feedback: drafts[beat.id]?.feedback }) })
        const body = await response.json()
        if (!response.ok) throw Error(body.error || 'The speech model did not produce a take.')
        completed++
        setMessage(`${beat.id}: take ${take} saved locally. Listen before choosing it.`)
      }
    } catch (caught) { setError(`${completed} of ${takes} takes saved. ${caught instanceof Error ? caught.message : String(caught)}`) }
    finally { setBusy(''); await refresh() }
  }
  const exportSelection = () => {
    if (!plan) return
    const selections = plan!.beats.flatMap(beat => {
      const id = drafts[beat.id]?.selected
      const take = plan.takes.find(candidate => candidate.fingerprint === id && candidate.beatId === beat.id)
      return take ? [{ beatId: beat.id, sceneId: beat.sceneId, actor: beat.actor, modelSpeaker: beat.modelSpeaker, sources: beat.sources, text: beat.text, duration: take.probe?.duration, jobId: take.jobId, sha256: take.sha256, requiresTimelineRetiming: true, approvedForFilm: false }] : []
    })
    const blob = new Blob([JSON.stringify({ schemaVersion: 1, episode: plan!.episodeId, runId: plan!.runId, note: 'Candidate selection for listening and timeline preparation only. No film or scene JSON has been changed.', selections }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = 'house-episode-01.voice-selection.json'; link.click(); URL.revokeObjectURL(url)
    setMessage(`Exported ${selections.length} candidate selections for timeline preparation. No film audio was replaced.`)
  }
  const choose = (beat: Beat, take: Take) => { edit(beat.id, { selected: take.fingerprint }); setMessage(`${beat.id}: take ${take.take} marked for your listening comparison, not for the film.`) }
  return <main className="voice-director">
    <header className="vd-header"><a href="/?studio&audio&scene=house_warning">← Studio</a><div><h1>Voice director</h1><p>One story. Fixed voices. Directed performances.</p></div><a href="/?voice-studio">Open Aviary</a></header>
    <div className="vd-workspace">
      <aside className="vd-sidebar">
        <h2>Emotional arc</h2>
        <p>The scene state carries into each line. Normal moments should stay normal.</p>
        {plan && Object.entries(plan.scenes).map(([id, item]) => <button key={id} className={sceneId === id ? 'selected' : ''} onClick={() => setSceneId(id)}><strong>{item.title}</strong><span>{item.state}</span></button>)}
        <h2>Speaker bank</h2>
        {plan && Object.values(plan.characters).map(character => <div className="vd-character" key={character.actor}><strong>{character.name}</strong><span>{character.actor} · fixed {character.speaker}</span><p>{character.baseline}</p>{character.provisional && <small>Provisional casting, not an approved child performance.</small>}</div>)}
      </aside>
      <section className="vd-main">
        <div className="vd-intro"><div><span className="vd-kicker">THE HOUSE THAT CHOOSES · EPISODE 1</span><h2>{scene?.title ?? 'Reading the episode'}</h2><p>{scene?.context ?? 'The direction library and the current Ink lines will appear here.'}</p></div><div className="vd-count"><strong>{plan?.beats.length ?? '…'}</strong><span>directed beats</span></div></div>
        <div className="vd-method"><span>Story context</span><b>→</b><span>Scene emotion</span><b>→</b><span>Line performance</span><b>→</b><span>Listen and choose</span></div>
        <p className="vd-notice">English · Qwen3 CustomVoice bfloat16 through MLX · no reference cloning. New takes stay separate from the film until listening and timing review.</p>
        {plan?.omitted.length ? <p className="vd-error">Needs direction: {plan.omitted.join(', ')}</p> : null}
        {error && <p className="vd-error" role="alert">{error} <button onClick={refresh}>Reload direction</button></p>}
        <p className="vd-status" role="status" aria-live="polite">{message}</p>
        {beats.map(beat => {
          const takes = plan?.takes.filter(take => take.beatId === beat.id) ?? []
          const active = plan?.progress.find(item => item.beatId === beat.id && ['starting', 'running'].includes(item.status))
          const direction = drafts[beat.id]?.direction ?? beat.direction
          return <article className="vd-beat" key={beat.id}>
            <div className="vd-beat-heading"><div><span className="vd-kicker">{beat.actor} · FIXED {beat.modelSpeaker.toUpperCase()}</span><h3>{beat.id}</h3></div><span>{beat.sources.length === 1 ? 'single performance' : `${beat.sources.length} lines · one emotional beat`}</span></div>
            <blockquote>{beat.text}</blockquote>
            <div className="vd-arc"><span>Starts {beat.from}</span><span>Finishes {beat.to}</span></div>
            <label>Performance direction<textarea value={direction} maxLength={2000} onChange={event => edit(beat.id, { direction: event.target.value })} /></label>
            <label>Revision note <span className="vd-optional">optional, added to the next take</span><textarea className="vd-feedback" value={drafts[beat.id]?.feedback ?? ''} placeholder="For example: less theatrical; make the first sentence sound conversational." maxLength={2000} onChange={event => edit(beat.id, { feedback: event.target.value })} /></label>
            <div className="vd-actions"><button className="vd-primary" disabled={!!busy} onClick={() => generate(beat, 3)}>{busy === beat.id ? 'Generating three takes…' : takes.length ? 'Generate three fresh versions' : 'Generate three takes'}</button>{direction !== beat.direction && <button disabled={!!busy} onClick={() => edit(beat.id, { direction: beat.direction })}>Restore scene direction</button>}</div>
            {active && <p className="vd-running">{active.status === 'starting' ? 'Loading the verified local speaker' : 'Generating'} · take {active.take}. Your saved takes remain intact.</p>}
            <details><summary>Story context and exact request</summary><p><strong>Context, not spoken text:</strong> {beat.narrativeContext}</p><pre>{beat.instruction}</pre></details>
            <div className="vd-takes">{takes.map(take => <div className={`vd-take ${drafts[beat.id]?.selected === take.fingerprint ? 'chosen' : ''}`} key={take.fingerprint}><div><strong>Take {take.take} {drafts[beat.id]?.selected === take.fingerprint && '· comparison selection'}</strong><span>{take.probe?.duration.toFixed(2)}s · Aviary job {take.jobId}</span></div><audio controls preload="none" src={take.url}>Listen to take {take.take}.</audio><div><button onClick={() => choose(beat, take)}>{drafts[beat.id]?.selected === take.fingerprint ? 'Comparison selected' : 'Select for comparison'}</button><a href={take.url} download={`${beat.id}-take-${take.take}.wav`}>Download WAV</a></div></div>)}</div>
            {!takes.length && <p className="vd-empty">No takes yet. Generate a small set, listen, then revise only this beat.</p>}
          </article>
        })}
        {plan && <div className="vd-export"><div><strong>Timing comes after performance approval</strong><p>Long beats can change cadence and duration. A selection is a direction for preparation, not an automatic scene rewrite.</p></div><button className="vd-primary" onClick={exportSelection}>Export candidate selection</button></div>}
      </section>
    </div>
  </main>
}
