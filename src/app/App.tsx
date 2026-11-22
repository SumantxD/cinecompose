import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { EPISODE } from '../story/catalog'
import { Stage } from './Stage'
import { Overlay } from './Overlay'
import { studio } from './player'

const Studio = lazy(() => import('../studio/Studio').then((m) => ({ default: m.Studio })))
const CharacterLab = lazy<ComponentType>(() => import.meta.env.DEV ? import('../characters/CharacterLab').then((m) => ({ default: m.CharacterLab })) : Promise.resolve({ default: () => null }))
const AudioStudioEmbedded = lazy<ComponentType>(() => import.meta.env.DEV ? import('../studio/AudioStudioEmbedded').then((m) => ({ default: m.AudioStudioEmbedded })) : Promise.resolve({ default: () => null }))
const VoiceStudioEmbedded = lazy<ComponentType>(() => import.meta.env.DEV ? import('../studio/VoiceStudioEmbedded').then((m) => ({ default: m.VoiceStudioEmbedded })) : Promise.resolve({ default: () => null }))
const characterStudio = import.meta.env.DEV && new URLSearchParams(window.location.search).has('characters')
const audioStudio = import.meta.env.DEV && new URLSearchParams(window.location.search).has('audio-studio')
const VoiceDirector = lazy<ComponentType>(() => import.meta.env.DEV ? import('../voice/VoiceDirector').then((m) => ({ default: m.VoiceDirector })) : Promise.resolve({ default: () => null }))
const voiceStudio = import.meta.env.DEV && new URLSearchParams(window.location.search).has('voice-studio')
const voiceDirector = import.meta.env.DEV && new URLSearchParams(window.location.search).has('voice-director')

export function App() {
  useEffect(() => {
    if (EPISODE.id === 'house-in-rain') document.title = `${EPISODE.title} — ${EPISODE.subtitle}`
  }, [])
  if (characterStudio) return <Suspense fallback={<div className="char-loading">Loading character lab…</div>}><CharacterLab /></Suspense>
  if (audioStudio) return <Suspense fallback={<div className="char-loading">Loading Audio Studio…</div>}><AudioStudioEmbedded /></Suspense>
  if (voiceStudio) return <Suspense fallback={<div className="char-loading">Loading Voice Acting Studio…</div>}><VoiceStudioEmbedded /></Suspense>
  if (voiceDirector) return <Suspense fallback={<div className="char-loading">Loading voice director…</div>}><VoiceDirector /></Suspense>
  if (studio) return <Suspense><Studio /></Suspense>
  return (
    <main className="app">
      <Stage />
      <Overlay />
    </main>
  )
}
