import { useEffect, useState } from 'react'
import { AudioManager } from '../audio/AudioManager.ts'
import { audioReady } from '../app/Overlay.tsx'
import { LIBRARY, LIBRARY_BY_ID, type LibraryAsset } from '../audio/library.ts'
import { useStore } from '../state/store.ts'
import { useStudio } from './studioStore.ts'
import { SoundLibrary } from './SoundLibrary.tsx'
import { SoundLayerLab } from './SoundLayerLab.tsx'
import { ScoreEditor } from './ScoreEditor.tsx'
import './sound.css'

const SCORES = [
  { id: 'road_score', name: 'Road unease', detail: 'Low harmonics · distant air · 24s loop' },
  { id: 'crossing_score', name: 'Crossing tension', detail: 'Pressure swell · distant metal · 24s loop' },
  { id: 'room_score', name: 'Childhood room', detail: 'Sparse wood strings · 18s loop' },
]
const EFFECTS = [
  { id: 'wood_creak', name: 'Wood creak' },
  { id: 'iron_creak', name: 'Iron resonance' },
  { id: 'breath_tense', name: 'Stress breath' },
]
const MODES = [['library', 'Library'], ['layers', 'Layer lab'], ['score', 'Adaptive score']] as const

export function SoundPanel({ onPlay, onSeek }: { onPlay: (playing: boolean) => void; onSeek: (time: number) => void }) {
  const st = useStudio()
  const muted = useStore((s) => s.muted)
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState<string | null>(st.cfg.audio.music)
  const [selectedAsset, setSelectedAsset] = useState<LibraryAsset>(LIBRARY[0])
  const [mode, setMode] = useState<(typeof MODES)[number][0]>('library')
  const [preview, setPreview] = useState<string | null>(null)
  const [volume, setVolume] = useState(0.85)
  const [notice, setNotice] = useState('')
  const adaptive = st.cfg.audio.orchestration?.enabled

  useEffect(() => {
    let alive = true
    void audioReady.then(() => { if (alive) setReady(true) })
    const timer = window.setInterval(() => {
      const state = AudioManager.getAuditionState()
      setPreview(state?.playing ? state.id : null)
    }, 250)
    return () => { alive = false; clearInterval(timer); AudioManager.stopAudition() }
  }, [])

  useEffect(() => {
    setSelected(useStudio.getState().cfg.audio.music)
    setNotice('')
  }, [st.sceneId, st.cfg.audio.music])

  const listen = (id: string) => {
    if (st.playing) onPlay(false)
    if (preview === id) { AudioManager.stopAudition(); setPreview(null); return }
    if (LIBRARY_BY_ID.get(id)?.category === 'music' || SCORES.some(track => track.id === id)) setSelected(id)
    AudioManager.audition(id, volume)
    setNotice('')
  }
  const stopPreview = () => { AudioManager.stopAudition(); setPreview(null) }

  const apply = (music: string | null) => {
    AudioManager.stopAudition()
    st.edit(cfg => { cfg.audio.music = music })
    setNotice(music ? `${music} applied${adaptive ? ' as the static fallback; adaptive stems currently control the score' : ' to this scene'}. Save changes to keep it.` : `BGM removed${adaptive ? ' from the static fallback; adaptive stems remain active' : ' from this scene'}. Save changes to keep it.`)
  }

  const playFilm = () => {
    AudioManager.stopAudition()
    useStore.getState().set({ muted: false })
    onPlay(!st.playing)
  }

  return <div className="sound-studio">
    <section>
      <h3>Sound &amp; BGM</h3>
      {import.meta.env.DEV && <div className="audio-studio-links">
        <a className="audio-studio-link" href={`/?audio-studio&scene=${encodeURIComponent(st.sceneId)}`}>
          <strong>Open Audio Studio →</strong><span>SFX, ambience and instrument authoring.</span>
        </a>
        <a className="audio-studio-link" href={`/?voice-studio&scene=${encodeURIComponent(st.sceneId)}`}>
          <strong>Open Voice Acting Studio →</strong><span>Qwen3 CustomVoice bfloat16, English narration and six acting directions.</span>
        </a>
      </div>}
      <p className="st-hint">New generation uses the library’s editor. Listen and select its WAVs before adding them to a scene. The older synthesis studies below remain available, not as final-art approval.</p>
      <p className="sound-current">This scene: <strong>{adaptive ? `Adaptive · ${st.cfg.audio.orchestration!.family}` : st.cfg.audio.music ?? 'No BGM'}</strong></p>
      <p className="st-hint">Click <b>Listen</b> to audition immediately without unmuting the film. Pausing and scrubbing remain silent. Apply is always an undoable draft; Save stays explicit.</p>
      {!ready && <p role="status">Loading local audio…</p>}
      <label className="st-slider"><span>Scene BGM</span><select aria-label="Scene BGM" value={selected ?? ''} onChange={(e) => setSelected(e.target.value || null)} disabled={!ready}>
        <option value="">No BGM</option>
        {SCORES.map(track => <option key={track.id} value={track.id}>{track.name} · {track.id}</option>)}
        <optgroup label={`${LIBRARY.filter(asset => asset.category === 'music').length} original music sources`}>{LIBRARY.filter(asset => asset.category === 'music').map(asset => <option key={asset.id} value={asset.id}>{asset.title} · {asset.id}</option>)}</optgroup>
      </select></label>
      {adaptive && <p className="st-hint">Adaptive scoring currently owns the music; this selection is its static fallback. Disable orchestration below to use only this BGM.</p>}
      <div className="st-row"><button className="st-primary" disabled={!ready || selected === st.cfg.audio.music} onClick={() => apply(selected)}>Apply to scene</button><button disabled={!ready || st.cfg.audio.music === null} onClick={() => { setSelected(null); apply(null) }} title="Remove this scene's music; SFX and ambience remain">Remove BGM</button></div>
      <button className="st-primary sound-film-play" disabled={!ready || (!st.cfg.audio.music && !st.cfg.audio.orchestration?.enabled)} onClick={playFilm}>{st.playing ? '❚❚ Pause film' : '▶ Play film with sound'}</button>
      {notice && <p role="status" className="sound-notice">{notice}</p>}
    </section>

    <div className="sound-mode-tabs" role="tablist" aria-label="Sound workspace" onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const index = MODES.findIndex(item => item[0] === mode), offset = event.key === 'ArrowRight' ? 1 : -1
      const next = MODES[(index + offset + MODES.length) % MODES.length]
      setMode(next[0]); document.getElementById(`sound-tab-${next[0]}`)?.focus()
    }}>{MODES.map(([key, label]) => <button key={key} id={`sound-tab-${key}`} tabIndex={mode === key ? 0 : -1} aria-controls={`sound-workspace-${key}`} role="tab" aria-selected={mode === key} className={mode === key ? 'on' : ''} onClick={() => setMode(key)}>{label}{key === 'library' ? ` · ${LIBRARY.length}` : ''}</button>)}</div>
    <div id={`sound-workspace-${mode}`} role="tabpanel" aria-labelledby={`sound-tab-${mode}`}>
      {mode === 'library' && <SoundLibrary ready={ready} preview={preview} onListen={listen} onApplyMusic={id => { setSelected(id); apply(id) }} onEditLayers={asset => { setSelectedAsset(asset); setMode('layers') }} />}
      {mode === 'layers' && <SoundLayerLab key={selectedAsset.id} asset={selectedAsset} volume={volume} onNotice={setNotice} />}
      {mode === 'score' && <ScoreEditor onPlay={playFilm} onSeek={onSeek} onNotice={setNotice} />}
    </div>

    <section className="established-audio">
      <h3>Original horror score</h3>
      <div className="sound-track-list">{SCORES.map(track => <button key={track.id} className={`sound-track ${preview === track.id ? 'on' : ''}`} aria-label={`Preview ${track.id}`} aria-pressed={preview === track.id} disabled={!ready} onClick={() => listen(track.id)}><strong>{track.name}</strong><span>{track.detail}</span><b>{preview === track.id ? '■ Stop listening' : '▶ Listen'}</b></button>)}</div>
      <label className="st-slider"><span>Preview volume</span><input aria-label="Preview volume" type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => { const value = +e.target.value; setVolume(value); AudioManager.setAuditionVolume(value) }} /><output>{Math.round(volume * 100)}%</output></label>
      <div className="st-row"><button disabled={!preview} onClick={stopPreview}>■ Stop preview</button><span className="st-hint">{preview ? `Previewing only: ${preview.startsWith('custom-') ? 'last rendered recipe' : preview}` : muted ? 'Film muted. Listen plays only your chosen asset after you click.' : 'Explicit preview only. No autoplay.'}</span></div>
    </section>

    <section className="established-audio"><h3>Sound effects</h3><div className="sound-effects">{EFFECTS.map(effect => <button key={effect.id} aria-label={`Preview ${effect.id}`} disabled={!ready} onClick={() => listen(effect.id)}>▶ {effect.name}</button>)}</div><p className="st-hint">These established sounds remain available beside the larger bank. The Woman’s bell and payal identity is preserved; synthetic vocal studies are not cast performances.</p></section>
  </div>
}
