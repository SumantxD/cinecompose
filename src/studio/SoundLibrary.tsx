import { useMemo, useState } from 'react'
import { LIBRARY, AUDIO_CATEGORIES, AUDIO_IDENTITIES, type LibraryAsset } from '../audio/library.ts'
import { AudioManager } from '../audio/AudioManager.ts'
import { clock } from '../cinematic/clock.ts'
import { useStudio } from './studioStore.ts'

export function SoundLibrary({ ready, preview, onListen, onApplyMusic, onEditLayers }: {
  ready: boolean
  preview: string | null
  onListen: (id: string) => void
  onApplyMusic: (id: string) => void
  onEditLayers: (asset: LibraryAsset) => void
}) {
  const st = useStudio()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [identity, setIdentity] = useState<string | null>(null)
  const [limit, setLimit] = useState(24)
  const matches = useMemo(() => {
    const text = query.trim().toLowerCase()
    const profile = AUDIO_IDENTITIES.find(p => p.id === identity)
    return LIBRARY.filter(asset => (!profile || profile.filters.some(tag => asset.tags.includes(tag))) && (category === 'all' || asset.category === category) && (!text || `${asset.id} ${asset.title} ${asset.description} ${asset.tags.join(' ')}`.toLowerCase().includes(text)))
  }, [query, category, identity])
  const visible = matches.slice(0, limit)
  const identityInfo = AUDIO_IDENTITIES.find(profile => profile.id === identity)

  const addCue = (asset: LibraryAsset) => {
    if (asset.voiceStudy || st.exporting) return
    const at = st.playing ? clock.t : st.t
    st.edit(cfg => {
      if (asset.loop && asset.category !== 'music') {
        const current = cfg.audio.ambience.find(ambience => ambience.sound === asset.id)
        if (current) current.volume = .28
        else cfg.audio.ambience.push({ sound: asset.id, volume: .28 })
      } else {
        cfg.cues.push({ at, action: 'sfx', sound: asset.id, volume: .5, ...(asset.spatial && st.target ? { position: st.target.toArray() as [number, number, number] } : {}) })
      }
    })
    AudioManager.stopAudition()
  }

  return <section className="sound-library-workspace">
    <h3>Sound library <span className="sound-count">{LIBRARY.length} assets</span></h3>
    <p className="st-hint">Original procedural sources: 48 kHz / 24-bit WAV. Rich, editable synthesis, not claimed field recordings or finished character performances. Assets load only when used.</p>
    <div className="sound-profile-row">{AUDIO_IDENTITIES.map(profile => <button key={profile.id} className={identity === profile.id ? 'on' : ''} aria-label={`Filter ${profile.id}`} aria-pressed={identity === profile.id} onClick={() => { setIdentity(identity === profile.id ? null : profile.id); setCategory('all'); setQuery(''); setLimit(24) }}>{profile.label}</button>)}</div>
    {identityInfo && <div className="sound-identity"><strong>{identityInfo.signature}</strong><p>{identityInfo.detail}</p>{identityInfo.id === 'woman' && <button aria-label="Preview signal" disabled={!ready} onClick={() => onListen('signal')}>▶ Listen to her three-note signal</button>}</div>}
    <div className="sound-filters">
      <label><span>Find</span><input aria-label="Search sounds" type="search" placeholder="wood, rain, heartbeat…" value={query} onChange={event => { setQuery(event.target.value); setLimit(24) }} /></label>
      <label><span>Category</span><select aria-label="Sound category" value={category} onChange={event => { setCategory(event.target.value); setLimit(24) }}><option value="all">All 10 categories</option>{AUDIO_CATEGORIES.map(item => <option value={item.id} key={item.id}>{item.label} · {LIBRARY.filter(asset => asset.category === item.id).length}</option>)}</select></label>
    </div>
    {category !== 'all' && <p className="sound-category-purpose">{AUDIO_CATEGORIES.find(item => item.id === category)?.purpose}</p>}
    <div className="sound-result-count" role="status">{matches.length ? `${matches.length} matches · ${matches.length - visible.length ? `showing ${visible.length}` : 'complete'}` : 'No matching sources'}</div>
    <div className="sound-asset-list">
      {visible.map(asset => <article className={`sound-asset ${preview === asset.id ? 'on' : ''}`} key={asset.id}>
        <button className="sound-asset-preview" aria-label={`Preview ${asset.id}`} aria-pressed={preview === asset.id} disabled={!ready} onClick={() => onListen(asset.id)}>
          <span className="sound-asset-title">{asset.title}</span><span className="sound-asset-id">{asset.id}</span>
          <span className="sound-asset-details">{asset.description}</span>
          <span className="sound-tags"><i>{asset.channels === 1 ? 'Mono' : 'Stereo'}{asset.spatial ? ' · spatial' : ''}</i><i>{asset.duration.toFixed(1)}s{asset.loop ? ' · loop' : ''}</i>{asset.variationGroup && <i>{asset.variant! + 1} / variation</i>}</span>
          <span className="sound-asset-action">{preview === asset.id ? '■ Stop listening' : '▶ Listen'}</span>
        </button>
        {asset.voiceStudy && <p className="sound-research">Synthetic vocal study — not a suitable Meera/Woman performance or final cast substitute.</p>}
        {asset.role === 'woman' && <p className="sound-research">Reserved payal identity. Only with her authored presence; never generic ghost decoration.</p>}
        <div className="sound-asset-tools">
          <button disabled={!ready} onClick={() => onEditLayers(asset)}>Edit layers</button>
          {asset.category === 'music' && <button disabled={!ready} onClick={() => onApplyMusic(asset.id)}>Use as BGM</button>}
          {!asset.voiceStudy && (asset.loop && asset.category !== 'music'
            ? <button disabled={!ready || st.exporting} onClick={() => addCue(asset)}>Add ambience</button>
            : <button disabled={!ready || st.exporting} onClick={() => addCue(asset)}>Add cue at playhead</button>)}
        </div>
      </article>)}
    </div>
    {visible.length < matches.length && <button className="sound-more" onClick={() => setLimit(current => current + 24)}>Show {Math.min(24, matches.length - visible.length)} more</button>}
    <p className="st-hint">Cue edits are local drafts until Save. Positional one-shots use your current 3D camera target when one is available; actor footsteps retain their measured contact positions.</p>
  </section>
}
