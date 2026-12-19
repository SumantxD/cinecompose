import { useEffect, useRef, useState } from 'react'
import { QWEN_SPEAKER, VOICE_PRESETS } from './voicePresets.ts'
import './voiceStudio.css'

function touchLayout(doc: Document) {
  if (doc.getElementById('kr-voice-touch')) return
  const style = doc.createElement('style')
  style.id = 'kr-voice-touch'
  style.textContent = '@media (max-width: 700px) { button:not([type="checkbox"]):not([type="radio"]) { min-width: 56px; min-height: 56px !important; font-size: 16px !important; } .btn, .chip, .voice-opt, .seg-opt { min-height: 56px; font-size: 16px; } input:not([type="checkbox"]):not([type="radio"]), textarea, select { min-height: 56px; font-size: 16px !important; } .input, textarea.input { height: auto; } .chip, .seg-opt, .voice-opt { box-sizing: border-box; } }'
  doc.head.appendChild(style)
}

export function VoiceStudioEmbedded() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState('normal')
  const [language, setLanguage] = useState('English')
  const [message, setMessage] = useState('Loading the full Aviary editor. The speech model starts only when you request it.')
  const [presetsOpen, setPresetsOpen] = useState(false)
  const [reload, setReload] = useState(0)
  const scene = new URLSearchParams(location.search).get('scene') ?? 'p1_road'

  useEffect(() => () => {
    frame.current?.contentWindow?.document.querySelectorAll('audio').forEach(audio => audio.pause())
  }, [])

  const apply = (id: string, lineLanguage = language) => {
    const preset = VOICE_PRESETS.find(item => item.id === id)!
    const doc = frame.current?.contentDocument
    if (!doc?.querySelector('[data-aviary-script]')) { setMessage('Aviary is unavailable. Start its local hub, then reload.'); return }
    try {
      doc.querySelector<HTMLButtonElement>('[data-aviary-engine-id="qwen3_tts"]')?.click()
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const direction = doc.querySelector<HTMLTextAreaElement>('[data-aviary-direction]')
          if (!direction) { setMessage('Select Qwen3 CustomVoice in the editor, then choose the acting direction again.'); return }
          direction.value = `Language for this line: ${lineLanguage}. ${preset.direction}`
          direction.dispatchEvent(new (doc.defaultView?.Event ?? Event)('input', { bubbles: true }))
          setSelected(id)
          setMessage(`${preset.label}: direction filled. Keep the Model speaker set to ${QWEN_SPEAKER}, enter English paragraphs and press Generate in Aviary.`)
          setPresetsOpen(false)
          direction.focus({ preventScroll: true })
        })
      })
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Acting direction could not be filled.')
    }
  }

  return <main className="voice-embed">
    <header className="voice-embed-header">
      <a href={`/?studio&audio&scene=${encodeURIComponent(scene)}`}>← Studio</a>
      <div><strong>Voice Acting Studio</strong><span>Aviary · Qwen3 CustomVoice bfloat16 · English study</span></div>
      <span className={`voice-connection ${ready ? 'on' : ''}`}>{ready ? 'Local editor' : 'Connecting'}</span>
      <a href="/?voice-director">Voice director</a>
      <button onClick={() => { setReady(false); setReload(n => n + 1) }}>Reload editor</button>
      <button className="voice-preset-toggle" aria-expanded={presetsOpen} onClick={() => setPresetsOpen(open => !open)}>Acting presets</button>
    </header>
    <div className="voice-embed-body">
      <aside className={`voice-presets ${presetsOpen ? 'open' : ''}`}>
        <h2>Acting presets</h2>
        <p>Keep the Ryan speaker; change only the performance. Every paragraph reuses the same speaker and direction. Generation stays manual.</p>
        <label className="voice-language">Line language
          <select value={language} onChange={event => { setLanguage(event.target.value); apply(selected, event.target.value) }}>
            <option>English</option><option disabled>Hindi is not declared by this checkpoint</option>
          </select>
        </label>
        {VOICE_PRESETS.map(preset => <button key={preset.id} className={selected === preset.id ? 'on' : ''} onClick={() => apply(preset.id)}>
          <strong>{preset.label}</strong><span>{preset.note}</span><small>Ryan + acting direction</small>
        </button>)}
        <section className="voice-boundary">
          <h3>Identity boundary</h3>
          <p>CustomVoice uses fixed model speakers, not a reference recording. Ryan is the first English male narrator being tested; Aiden is the alternative.</p>
          <p><strong>Meera is locked:</strong> no child voice in this study, and no adult performer reshaped into Meera.</p>
          <p>Hindi is not declared for this checkpoint. English narration still needs listening approval before any film assignment.</p>
        </section>
      </aside>
      <section className="voice-frame-wrap" aria-label="Voice Acting Studio workspace">
        <p className="voice-embed-message" role="status">{message}</p>
        <iframe key={reload} ref={frame} src="/__voice-studio/#studio" title="Aviary voice acting studio — identities, acting, generation, comparison and history"
          sandbox="allow-same-origin allow-scripts allow-forms allow-downloads allow-popups allow-modals"
          onLoad={event => {
            const element = event.currentTarget
            let poll = 0
            const timer = window.setInterval(() => {
              const doc = element.contentDocument
              if (doc?.querySelector('#app .shell')) {
                window.clearInterval(timer); touchLayout(doc); setReady(true)
                setMessage('Choose an acting preset, type your line in Aviary, then Generate. No film audio is changed here.')
              } else if (++poll === 100 || !element.isConnected) {
                window.clearInterval(timer); setReady(false)
                setMessage('Aviary is not reachable. Start the local hub on port 5050, then reload this editor.')
              }
            }, 100)
          }} />
      </section>
    </div>
  </main>
}
