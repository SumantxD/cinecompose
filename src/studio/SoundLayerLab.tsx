import { useEffect, useRef, useState } from 'react'
import { AudioManager } from '../audio/AudioManager.ts'
import type { LibraryAsset } from '../audio/library.ts'
import { MAX_LAYERS, MAX_SOUND_SECONDS, renderLayers, validateLayers, pcmToWav, type SoundLayer } from '../audio/synthesis.ts'

export type SoundRecipe = { duration: number; channels: 1 | 2; loop: boolean; space: 'dry' | 'room' | 'hall'; layers: SoundLayer[] }
const cloneRecipe = (recipe: SoundRecipe): SoundRecipe => ({ ...recipe, layers: recipe.layers.map(layer => ({ ...layer })) })
const KINDS = ['air', 'tone', 'metal', 'wood', 'noise', 'heartbeat', 'voice', 'reverse'] as const
const molecularSource = (asset: LibraryAsset): SoundRecipe => ({ duration: asset.duration, channels: asset.channels, loop: asset.loop, space: 'dry', layers: asset.layers.map(layer => ({ ...layer })) })
const makeWave = (recipe: SoundRecipe) => {
  const pcm = renderLayers(recipe.layers, recipe)
  return { pcm, wav: new Blob([pcmToWav(pcm)], { type: 'audio/wav' }) }
}
function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob), link = document.createElement('a')
  link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1500)
}
function waveform(pcm: ReturnType<typeof renderLayers> | null) {
  if (!pcm) return null
  const points = 180, block = Math.max(1, Math.floor(pcm.left.length / points))
  return Array.from({ length: points }, (_, i) => {
    let peak = 0
    for (let j = i * block; j < Math.min(pcm.left.length, (i + 1) * block); j++) peak = Math.max(peak, Math.abs(pcm.left[j]))
    return `${i / (points - 1) * 240},${32 - peak * 27}`
  }).join(' ')
}

export function SoundLayerLab({ asset, volume, onNotice }: { asset: LibraryAsset; volume: number; onNotice: (text: string) => void }) {
  const [recipe, setRecipe] = useState(() => molecularSource(asset))
  const [history, setHistory] = useState<SoundRecipe[]>([])
  const [future, setFuture] = useState<SoundRecipe[]>([])
  const [pcm, setPcm] = useState<ReturnType<typeof renderLayers> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const url = useRef<string | null>(null)
  const cancelled = useRef(false)
  const importRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    cancelled.current = false
    return () => {
      cancelled.current = true
      if (AudioManager.getAuditionState()?.id === `custom-${asset.id}`) AudioManager.stopAudition()
      if (url.current) URL.revokeObjectURL(url.current)
    }
  }, [asset.id])
  const replace = (next: SoundRecipe) => {
    setHistory(old => [...old.slice(-49), cloneRecipe(recipe)])
    setFuture([]); setRecipe(next); setPcm(null); setError(null)
  }
  const updateLayer = (index: number, patch: Partial<SoundLayer>) => {
    const layers = recipe.layers.map(layer => ({ ...layer }))
    layers[index] = { ...layers[index], ...patch }
    replace({ ...recipe, layers })
  }
  const numeric = (index: number, key: 'at' | 'duration' | 'frequency' | 'frequencyTo' | 'gain' | 'pan' | 'seed', value: number, low: number, high: number) => {
    if (Number.isFinite(value)) updateLayer(index, { [key]: Math.max(low, Math.min(high, value)) })
  }
  const errorFor = (draft: SoundRecipe) => {
    try { validateLayers(draft.layers, draft.duration); return null }
    catch (e) { return (e as Error).message }
  }
  const invalid = errorFor(recipe)
  const render = async (audition = true) => {
    if (invalid || busy) return null
    if (pcm && url.current) {
      AudioManager.audition(`custom-${asset.id}`, volume, { url: url.current, loop: recipe.loop })
      onNotice('Playing the last rendered recipe. Edit a layer, then render again to hear the changes.')
      return { pcm }
    }
    setBusy(true); setError(null)
    await new Promise(resolve => setTimeout(resolve, 20))
    if (cancelled.current) return null
    try {
      const rendered = makeWave(recipe)
      setPcm(rendered.pcm)
      if (audition) {
        AudioManager.audition(`custom-${asset.id}`, volume, { url: URL.createObjectURL(rendered.wav), loop: recipe.loop })
        if (url.current) URL.revokeObjectURL(url.current)
        url.current = AudioManager.getAuditionState()?.src || null
      }
      onNotice(`Rendered ${rendered.pcm.duration.toFixed(2)}s locally · ${rendered.pcm.sampleRate / 1000} kHz / 24-bit PCM. The source bank is unchanged.`)
      return rendered
    } catch (e) { setError((e as Error).message); return null }
    finally { setBusy(false) }
  }
  const downloadWav = () => {
    const rendered = makeWave(recipe)
    saveBlob(rendered.wav, `${asset.id}-original.wav`)
    setPcm(rendered.pcm); onNotice('Original WAV downloaded. It was not added to the catalog or canonical scene automatically.')
  }
  const downloadRecipe = () => saveBlob(new Blob([JSON.stringify({ version: 1, source: asset.id, ...recipe }, null, 2)], { type: 'application/json' }), `${asset.id}-recipe.json`)
  const importRecipe = async (file: File | undefined) => {
    if (!file) return
    try {
      if (file.size > 1048576) throw new Error('Recipe exceeds 1 MiB.')
      const document = JSON.parse(await file.text())
      if (document?.version !== 1 || !Array.isArray(document.layers)) throw new Error('Invalid sound recipe.')
      if (!Number.isFinite(document.duration) || document.duration < .05 || document.duration > MAX_SOUND_SECONDS || ![1, 2].includes(document.channels) || typeof document.loop !== 'boolean') throw new Error('Invalid sound duration or format.')
      if (document.space && !['dry', 'room', 'hall'].includes(document.space)) throw new Error('Unsupported acoustic space.')
      validateLayers(document.layers, document.duration)
      replace({ duration: document.duration, channels: document.channels, loop: document.loop, space: document.space || 'dry', layers: document.layers })
      onNotice('Recipe loaded locally. Original library assets and scene JSON were not changed.')
    } catch (e) { setError(`Recipe read failed. Layers kept. ${(e as Error).message}`) }
    if (importRef.current) importRef.current.value = ''
  }
  const undo = () => {
    if (!history.length) return
    setFuture(old => [cloneRecipe(recipe), ...old]); setRecipe(history.at(-1)!); setHistory(old => old.slice(0, -1)); setPcm(null); setError(null)
  }
  const redo = () => {
    if (!future.length) return
    setHistory(old => [...old, cloneRecipe(recipe)]); setRecipe(future[0]); setFuture(old => old.slice(1)); setPcm(null); setError(null)
  }

  return <section className="layer-lab">
    <div className="layer-heading"><div><h3>Original layer lab</h3><p>{asset.title} · <code>{asset.id}</code></p></div><div className="layer-actions"><button disabled={!history.length} onClick={undo}>↶ Undo</button><button disabled={!future.length} onClick={redo}>↷ Redo</button></div></div>
    <p className="st-hint">These are editable synthesis layers, not recovered recording stems. Every change is local; downloading does not register a new asset or write scene JSON.</p>
    {asset.voiceStudy && <p className="sound-research">Study only. This source is not a permissible finished performance for Meera or the Woman.</p>}
    {asset.role === 'woman' && <p className="sound-research">Payal identity preserved. Do not substitute a generic growl or create her sound without an authored reason for her presence.</p>}
    <div className="layer-format"><div><strong>{recipe.channels === 2 ? 'Stereo' : 'Mono'} PCM</strong><span>48,000 Hz · 24-bit</span></div><div><strong>{recipe.layers.length} / {MAX_LAYERS} layers</strong><span>Original generation, no model inference</span></div></div>
    <div className="layer-basic-controls">
      <label><span>Sound duration (s)</span><input aria-label="Recipe duration" type="number" min=".05" max="30" step=".05" value={recipe.duration} onChange={event => Number.isFinite(event.target.valueAsNumber) && replace({ ...recipe, duration: Math.max(.05, Math.min(30, event.target.valueAsNumber)) })} /></label>
      <label><span>Channels</span><select aria-label="Recipe channels" value={recipe.channels} onChange={event => replace({ ...recipe, channels: +event.target.value as 1 | 2 })}><option value={2}>Stereo · spatial</option><option value={1}>Mono · point source</option></select></label>
      <label><span>Acoustic space</span><select aria-label="Acoustic space" value={recipe.space} onChange={event => replace({ ...recipe, space: event.target.value as SoundRecipe['space'] })}><option value="dry">Dry layers</option><option value="room">Room reflections · +0.7s one-shot</option><option value="hall">Hall reflections · +1.4s one-shot</option></select></label>
      <label className="layer-loop"><input type="checkbox" checked={recipe.loop} onChange={event => replace({ ...recipe, loop: event.target.checked })} /><span>Loop with a short crossfade</span></label>
    </div>
    <div className="layer-stack">{recipe.layers.map((layer, index) => <fieldset key={index} className="layer-card">
      <legend>Layer {index + 1} · {layer.label || layer.kind}</legend>
      <button className="layer-remove" aria-label={`Remove layer ${index + 1}`} disabled={recipe.layers.length <= 1} onClick={() => replace({ ...recipe, layers: recipe.layers.filter((_, i) => i !== index) })}>Remove</button>
      <label><span>Material / gesture</span><select aria-label={`Layer ${index + 1} kind`} value={layer.kind} onChange={event => updateLayer(index, { kind: event.target.value as SoundLayer['kind'] })}>{KINDS.map(kind => <option key={kind} value={kind}>{kind}</option>)}</select></label>
      <label><span>Start (s)</span><input aria-label={`Layer ${index + 1} start`} type="number" min="0" max="30" step=".01" value={layer.at ?? 0} onChange={event => numeric(index, 'at', event.target.valueAsNumber, 0, 30)} /></label>
      <label><span>Length (s)</span><input aria-label={`Layer ${index + 1} length`} type="number" min=".02" max="30" step=".01" value={layer.duration} onChange={event => numeric(index, 'duration', event.target.valueAsNumber, .02, 30)} /></label>
      <label><span>Level</span><input aria-label={`Layer ${index + 1} level`} type="range" min=".01" max="1" step=".01" value={layer.gain} onChange={event => numeric(index, 'gain', event.target.valueAsNumber, .01, 1)} /><output>{Math.round(layer.gain * 100)}%</output></label>
      <label><span>Frequency (Hz)</span><input aria-label={`Layer ${index + 1} frequency`} type="number" min="15" max="10000" step="1" value={layer.frequency} onChange={event => numeric(index, 'frequency', event.target.valueAsNumber, 15, 10000)} /></label>
      <label><span>Frequency shape (Hz)</span><input aria-label={`Layer ${index + 1} frequency shape`} type="number" min="15" max="10000" step="1" value={layer.frequencyTo ?? layer.frequency} onChange={event => numeric(index, 'frequencyTo', event.target.valueAsNumber, 15, 10000)} /></label>
      <label><span>Pan</span><input aria-label={`Layer ${index + 1} pan`} type="range" min="-1" max="1" step=".05" value={layer.pan ?? 0} onChange={event => numeric(index, 'pan', event.target.valueAsNumber, -1, 1)} /><output>{(layer.pan ?? 0).toFixed(2)}</output></label>
      <label><span>Envelope</span><select aria-label={`Layer ${index + 1} envelope`} value={layer.envelope ?? 'decay'} onChange={event => updateLayer(index, { envelope: event.target.value as SoundLayer['envelope'] })}><option value="decay">Impact / decay</option><option value="sustain">Continuous</option><option value="rise">Rising sweep</option><option value="breath">Breath / swell</option></select></label>
      <label><span>Repetition (Hz)</span><input aria-label={`Layer ${index + 1} rate`} type="number" min=".2" max="20" step=".1" value={layer.rate ?? 1} onChange={event => Number.isFinite(event.target.valueAsNumber) && updateLayer(index, { rate: Math.max(.2, Math.min(20, event.target.valueAsNumber)) })} /></label>
    </fieldset>)}</div>
    <button className="add-layer" disabled={recipe.layers.length >= MAX_LAYERS} onClick={() => replace({ ...recipe, layers: [...recipe.layers, { kind: 'air', at: 0, duration: Math.min(1, recipe.duration), frequency: 1600, frequencyTo: 600, gain: .15, envelope: 'sustain', seed: 101 + recipe.layers.length * 77 }] })}>＋ Add layer</button>
    {invalid && <p className="layer-error" role="alert">{invalid}</p>}{error && <p className="layer-error" role="alert">{error}</p>}
    <div className="waveform" aria-label={pcm ? 'Actual rendered waveform' : 'Waveform appears after rendering'}>{pcm ? <svg viewBox="0 0 240 64" role="img" aria-label="Rendered audio amplitude"><path d="M0 32 H240" className="wave-center" /><polyline points={waveform(pcm) ?? ''} /></svg> : <span>Render to inspect the waveform. Editing a layer clears the previous preview.</span>}</div>
    <div className="layer-render-controls"><button className="st-primary" disabled={!!invalid || busy} onClick={() => void render()} aria-label="Render layer preview">{busy ? 'Rendering…' : pcm ? '▶ Listen to render' : '▶ Render & listen'}</button><button disabled={AudioManager.getAuditionState()?.id !== `custom-${asset.id}`} aria-label="Stop custom preview" onClick={() => AudioManager.stopAudition()}>■ Stop audition</button><button disabled={!!invalid || busy} onClick={() => { setError(null); try { downloadWav() } catch (e) { setError((e as Error).message) } }}>Download original WAV</button></div>
    <div className="layer-export-second"><button disabled={!!invalid} onClick={downloadRecipe}>Download recipe JSON</button><button disabled={busy} onClick={() => importRef.current?.click()}>Load recipe JSON</button><input ref={importRef} hidden type="file" accept=".json,application/json" onChange={event => void importRecipe(event.target.files?.[0])} /></div>
    <div className="layer-render-info">{pcm ? `Measured: ${pcm.duration.toFixed(3)}s · ${(pcm.left.length * pcm.channels * 3 + 44).toLocaleString()} bytes · peak ${Math.round(pcm.peak * 100)}% before PCM quantization.` : 'No rendering has been requested in this editor.'}</div>
  </section>
}
