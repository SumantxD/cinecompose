import { memo, useEffect, useRef, useState } from 'react'
import { useCharacter } from './store.ts'
import type { FaceSettings } from './facial.ts'
import { FaceSettingsEditor } from './FaceSettingsEditor.tsx'
import { fromRhubarbJSON, validTimeline, type LipSyncTimeline, type TalkingMode } from './lipsync.ts'
import { saveData } from './export.ts'
import type { CharacterController } from './controller.ts'

interface Props { controller: CharacterController; onStatus: (message: string) => void; onFocus: () => void }

export const FacePanel = memo(function FacePanel({ controller, onStatus, onFocus }: Props) {
  const doc = useCharacter(state => state.doc)
  const clip = doc.clips.find(item => item.id === doc.activeId)!, face = clip.faceAnimation
  const [busy, setBusy] = useState(false)
  const [audioVersion, setAudioVersion] = useState(0)
  const [transcript, setTranscript] = useState('')
  const audioInput = useRef<HTMLInputElement>(null), cueInput = useRef<HTMLInputElement>(null)
  const speech = face?.speech, mode = speech?.mode ?? 'viseme', talkingIntensity = speech?.intensity ?? 1
  const bodyPlaying = useCharacter(state => state.playing)
  const loaded = controller.dialogue.loaded && speech?.fileName === controller.dialogue.fileName && audioVersion >= 0

  useEffect(() => {
    const ended = () => { useCharacter.setState({ playing: false }); onStatus('Dialogue finished. Replay to hear it again.') }
    controller.dialogue.onEnded = ended
    return () => { if (controller.dialogue.onEnded === ended) controller.dialogue.onEnded = undefined }
  }, [controller, onStatus])

  function edit(fn: (settings: FaceSettings) => void) {
    useCharacter.getState().begin()
    useCharacter.getState().change(next => {
      const settings: FaceSettings = { ...next.faceAnimation }
      fn(settings)
      next.faceAnimation = settings
    })
  }
  const patchSpeech = (patch: Partial<NonNullable<FaceSettings['speech']>>) => edit(settings => { settings.speech = { mode: 'viseme', intensity: 1, ...settings.speech, ...patch } })

  async function selectAudio(file?: File) {
    if (!file || busy) return
    setBusy(true)
    try {
      await controller.dialogue.load(file, mode, transcript, speech?.timeline)
      patchSpeech({ fileName: file.name, timeline: controller.dialogue.timeline, mode })
      onStatus(mode === 'viseme' ? 'Dialogue analysed once. Cues saved with this clip.' : 'Audio ready for real-time analysis. Press Play to hear it.')
    } catch (error) { onStatus(error instanceof Error ? error.message : 'Dialogue failed to load.') }
    finally { setBusy(false); setAudioVersion(value => value + 1) }
  }

  async function play(replay = false) {
    setBusy(true)
    try {
      if (replay) await controller.dialogue.replay()
      else await controller.dialogue.play()
      useCharacter.setState({ playing: true, time: replay ? 0 : Math.min(useCharacter.getState().time, clip.duration) })
      onStatus('Dialogue playing. Emotion and blinks stay active.')
    } catch (error) {
      useCharacter.setState({ playing: false }); controller.dialogue.pause()
      onStatus(error instanceof Error ? error.message : 'Playback failed. Choose another file.')
    } finally { setBusy(false); setAudioVersion(value => value + 1) }
  }

  function pause() {
    controller.dialogue.pause()
    useCharacter.setState({ playing: false })
    onStatus('Dialogue paused. Its position is retained.')
  }

  async function selectCues(file?: File) {
    if (!file) return
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Lip-sync JSON must be under 2 MB.')
      const data: unknown = JSON.parse(await file.text())
      const timeline: LipSyncTimeline = validTimeline(data) ? data : fromRhubarbJSON(data)
      patchSpeech({ timeline, mode: 'viseme' })
      onStatus(`Imported ${timeline.cues.length} saved mouth cues. Select the matching audio to preview.`)
    } catch (error) { onStatus(error instanceof Error ? error.message : 'Invalid lip-sync JSON. Existing cues kept.') }
  }

  async function demo() {
    if (busy) return
    setBusy(true)
    try {
      const [audio, cueData] = await Promise.all([
        fetch('/audio/vo/part1_opening_hi.wav').then(response => response.ok ? response.blob() : Promise.reject(new Error('Demo audio was not found.'))),
        fetch('/face-demo/opening.json').then(response => response.ok ? response.json() : Promise.reject(new Error('Demo viseme data was not found.'))),
      ])
      const timeline = validTimeline(cueData) ? cueData : fromRhubarbJSON(cueData)
      await controller.dialogue.load(new File([audio], 'part1_opening_hi.wav', { type: 'audio/wav' }), 'viseme', '', timeline)
      patchSpeech({ fileName: 'part1_opening_hi.wav', timeline, mode: 'viseme' })
      onStatus('Opening WAV and offline Rhubarb cues are ready. Press Play in Talking.')
    } catch (error) { onStatus(error instanceof Error ? error.message : 'The speech demo could not load.') }
    finally { setBusy(false); setAudioVersion(value => value + 1) }
  }

  async function disconnectMicrophone() {
    try {
      const stream = await navigator.mediaDevices?.getUserMedia({ audio: true })
      if (!stream) throw new Error('Microphone input is unavailable in this browser.')
      await controller.dialogue.connectStream(stream)
      controller.facial.idle = face?.idle !== false
      patchSpeech({ mode: 'reactive', fileName: 'Live microphone', timeline: undefined })
      onStatus('Live microphone connected. Nothing is recorded or saved.')
    } catch (error) { onStatus(error instanceof Error ? error.message : 'Microphone access was denied.') }
    finally { setAudioVersion(value => value + 1) }
  }

  return <div className="char-face-panel">
    <div className="char-section-heading"><h2>Cartoon face</h2><span>{controller.facial.adapter.kind}</span></div>
    <p className="char-note">Expressive, not overwhelming. Facial animation stays separate from body keys and older facial clips.</p>
    <FaceSettingsEditor value={face ?? {}} time={useCharacter.getState().time} duration={clip.duration} onFocus={onFocus} onChange={next => edit(settings => { Object.assign(settings, next) })} onBlink={() => {
      const state = useCharacter.getState()
      if (!state.playing) { onStatus('Press Play to preview blinking on the scene clock.'); return }
      controller.facial.blink(state.time)
    }} />


    <div className="char-section-heading"><h2>Talking</h2><span>{loaded ? bodyPlaying && controller.dialogue.playing ? 'Talking' : 'Audio ready' : 'Preview'}</span></div>
    <label className="char-field"><span>Mode</span><select aria-label="Lip-sync mode" value={mode} onChange={event => patchSpeech({ mode: event.target.value as TalkingMode })}>
      <option value="viseme">Offline visemes (preferred)</option><option value="reactive">Audio-reactive (approximate)</option>
    </select></label>
    <button className="char-wide" disabled={busy} onClick={() => {
      if (controller.dialogue.isStream) { controller.dialogue.stopStream(); patchSpeech({ fileName: undefined }); onStatus('Microphone stopped and released.') }
      else void disconnectMicrophone()
    }}>{controller.dialogue.isStream ? 'Stop microphone' : 'Use live microphone (not saved)'}</button>
    <button className="char-wide" disabled={busy} onClick={() => audioInput.current?.click()}>{busy ? 'Analyzing audio…' : 'Choose dialogue audio…'}</button>
    <button className="char-wide" disabled={busy} onClick={() => void demo()}>Load opening WAV + offline cues</button>
    <input ref={audioInput} hidden type="file" accept="audio/*" aria-label="Dialogue audio file" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void selectAudio(file) }} />
    {mode === 'viseme' && !speech?.timeline && <label className="char-face-transcript"><span>Transcript (optional, script-guided)</span><textarea value={transcript} onChange={event => setTranscript(event.target.value)} placeholder="Text of the dialogue for viseme alignment" /></label>}
    <div className="char-face-transport"><button disabled={!loaded || busy || mode === 'viseme' && !speech?.timeline} onClick={() => controller.dialogue.playing ? pause() : void play()}>{controller.dialogue.playing ? 'Pause' : 'Play'}</button><button disabled={!loaded || busy || mode === 'viseme' && !speech?.timeline} onClick={() => void play(true)}>Replay</button></div>
    <label className="char-field"><span>Speech intensity</span><input aria-label="Speech intensity" type="range" min="0" max="1" step="0.05" value={talkingIntensity} onChange={event => patchSpeech({ intensity: event.target.valueAsNumber })} /><output>{Math.round(talkingIntensity * 100)}%</output></label>
    <div className="char-face-transport"><button disabled={!speech?.timeline} onClick={() => saveData(JSON.stringify(speech?.timeline, null, 2), `${clip.id}-lip-sync.json`, 'application/json')}>Download cues</button><button disabled={busy} onClick={() => cueInput.current?.click()}>Import Rhubarb / JSON</button></div>
    <input ref={cueInput} hidden type="file" accept=".json,application/json" aria-label="Lip-sync JSON file" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void selectCues(file) }} />
    <p className="char-note">{loaded ? `${controller.dialogue.fileName} · ${controller.dialogue.duration.toFixed(2)}s` : speech?.timeline ? 'Cues are saved. Select the matching audio file to preview them.' : speech?.fileName ? `Choose ${speech.fileName} again. Clip JSON saves settings, not audio.` : 'No dialogue selected. File playback starts only when you press Play.'}</p>
    {speech?.timeline && <button className="char-wide" onClick={() => { controller.dialogue.pause(); patchSpeech({ timeline: undefined }); onStatus('Saved cues removed. Your audio file and clip remain available.') }}>Remove saved cues</button>}
    <p className="char-note">Scripts guide Latin-script viseme estimation. The demo uses offline Rhubarb analysis of the existing provisional Hindi WAV. No dialogue is generated here.</p>
  </div>
})
