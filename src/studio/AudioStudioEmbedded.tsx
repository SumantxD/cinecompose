import { useEffect, useRef, useState } from 'react'
import { AUDIO_PRESETS, type AudioPreset } from './audioPresets.ts'
import './audioStudio.css'

type ReadyState = 'connecting' | 'ready' | 'offline'

function touchLayout(doc: Document) {
  if (doc.getElementById('kr-audio-touch')) return
  const style = doc.createElement('style')
  style.id = 'kr-audio-touch'
  style.textContent = `
    #gen-form.form { position: static; }
    @media (max-width: 700px) {
      button, .btn, .item-actions > a, .mini-wave .play-btn { min-width: 56px; min-height: 56px; font-size: 16px; }
      input:not([type='radio']):not([type='checkbox']), textarea, select, #lang.select-sm { font-size: 16px; }
      #lang.select-sm { min-height: 56px; }
      .segmented label, .preset, .checks .check, .toggle { min-height: 56px; display: flex; align-items: center; }
      .item-actions { flex-wrap: wrap; }
      .mini-wave { min-height: 56px; }
      .mini-wave .play-btn { width: 56px; height: 56px; }
      .tabs, .chips, .preset-grid, .segmented, .submit-row, .actions { flex-wrap: wrap; }
    }
  `
  doc.head.appendChild(style)
}

export function fillAudioPreset(doc: Document, preset: AudioPreset) {
  const form = doc.querySelector<HTMLFormElement>('#gen-form')
  if (!form) throw new Error('The MCP generator form is not available. Reload the editor.')
  form.querySelector<HTMLButtonElement>('#gen-reset')?.click()
  const type = form.querySelector<HTMLInputElement>(`input[name="audio_type"][value="${preset.fields.audio_type}"]`)
  if (!type) throw new Error('This MCP editor does not support the selected sound type.')
  const event = (name: string) => new (doc.defaultView?.Event ?? Event)(name, { bubbles: true })
  type.checked = true
  type.dispatchEvent(event('change'))
  for (const [name, value] of Object.entries(preset.fields)) {
    if (name === 'audio_type') continue
    const input = form.elements.namedItem(name)
    if (!(input instanceof doc.defaultView!.HTMLElement) || !('value' in input)) throw new Error(`The MCP field “${name}” is unavailable.`)
    ;(input as HTMLInputElement).value = value
    input.dispatchEvent(event('input'))
  }
  ;(doc.querySelector('#advanced') as HTMLDetailsElement | null)!.open = false
  ;(doc.querySelector('#sfx-fields') as HTMLDetailsElement | null)!.open = true
  doc.defaultView?.scrollTo({ top: 0, behavior: 'auto' })
}

export function AudioStudioEmbedded() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [selected, setSelected] = useState(AUDIO_PRESETS[0].id)
  const [ready, setReady] = useState('connecting' as ReadyState)
  const [backend, setBackend] = useState('')
  const [message, setMessage] = useState('Loading the supplied editor…')
  const [reload, setReload] = useState(0)
  const [recipesOpen, setRecipesOpen] = useState(false)
  const scene = new URLSearchParams(location.search).get('scene') ?? 'p1_road'
  const studioHref = `/?studio&audio&scene=${encodeURIComponent(scene)}`

  useEffect(() => {
    let live = true
    const check = async () => {
      try {
        const response = await fetch('/api/status', { cache: 'no-store' })
        if (!response.ok) throw new Error(`MCP HTTP ${response.status}`)
        const status = await response.json()
        if (live) setBackend(`${status.model}${status.jobs.running ? ' · working' : ''}`)
      } catch {
        if (live) setBackend('')
      }
    }
    void check()
    const timer = window.setInterval(check, 5000)
    return () => { live = false; window.clearInterval(timer) }
  }, [reload])

  const loaded = async (element: HTMLIFrameElement) => {
    const doc = element.contentDocument
    if (doc?.querySelector('#gen-form')) {
      try {
        touchLayout(doc)
        fillAudioPreset(doc, AUDIO_PRESETS.find(preset => preset.id === selected)!)
        setReady('ready')
        setMessage('Recipe filled. Expand Advanced for filename/negative prompt, then Generate.')
      } catch (error) {
        setReady('offline')
        setMessage(error instanceof Error ? error.message : 'The editor could not be filled.')
      }
      return
    }
    setReady('offline')
    setMessage('Audio Studio MCP is not reachable. Start the local server on port 8765, then reload this editor.')
  }

  const apply = (preset: AudioPreset) => {
    setSelected(preset.id)
    setMessage('')
    const doc = frame.current?.contentDocument
    if (!doc?.querySelector('#gen-form')) {
      setMessage('Start the local MCP server before using a recipe.')
      return
    }
    try {
      doc.querySelector<HTMLButtonElement>('#tab-generate')?.click()
      fillAudioPreset(doc, preset)
      setMessage(`${preset.label} filled. Expand Advanced for filename/negative prompt, or Generate now.`)
      setRecipesOpen(false)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Recipe could not be applied.')
    }
  }

  return <main className="audio-embed">
    <header className="audio-embed-header">
      <a className="audio-back" href={studioHref}>← Studio</a>
      <div className="audio-embed-title"><strong>Audio Studio MCP</strong><span>Full native editor · KAALI RAAT</span></div>
      <span className={`audio-connection ${backend && ready === 'ready' ? 'on' : ''}`}>{backend && ready === 'ready' ? backend : ready === 'connecting' ? 'Connecting' : 'Local server offline'}</span>
      <button onClick={() => { setReady('connecting'); setMessage('Reloading the editor…'); setReload(n => n + 1) }}>Reload editor</button>
      <button className="audio-recipe-toggle" aria-expanded={recipesOpen} onClick={() => setRecipesOpen(value => !value)}>Horror recipes</button>
    </header>
    <div className="audio-embed-body">
      <aside className={`audio-recipes ${recipesOpen ? 'open' : ''}`}>
        <h2>Horror recipes</h2>
        <p>Prefill the editor, then generate or edit as usual.</p>
        {AUDIO_PRESETS.map(preset => <button key={preset.id} className={selected === preset.id ? 'on' : ''} onClick={() => apply(preset)}>
          <strong>{preset.label}</strong><span>{preset.note}</span><small>{preset.seconds}s · starting recipe, not a scene assignment</small>
        </button>)}
        <p className="audio-recipe-foot">No automatic generation, film playback or scene writes. Review and export a WAV before importing it separately.</p>
      </aside>
      <section className="audio-frame-wrap" aria-label="Audio Studio MCP workspace">
        {message && <p className={`audio-embed-message ${ready === 'offline' ? 'error' : ''}`} role="status">{message}</p>}
        {ready === 'offline' && <pre className="audio-start-command">uv run --python cpython-3.11-macos-aarch64 audio-studio-mcp --web 8765 --no-browser</pre>}
        <iframe key={reload} ref={frame} className="audio-native-frame" src="/__audio-studio/#generate" title="Audio Studio MCP — generation, library, waveform editing and export" sandbox="allow-same-origin allow-scripts allow-forms allow-downloads allow-modals allow-popups" onLoad={event => void loaded(event.currentTarget)} />
      </section>
    </div>
  </main>
}
