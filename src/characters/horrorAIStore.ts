import { create } from 'zustand'
import { CROWD_DURATION } from './crowd.ts'
import { DEFAULT_HORROR_AI, HORROR_PRESETS, validHorrorAI, type AIPreset, type HorrorAIDocument } from './horrorAI.ts'

export const HORROR_AI_STORAGE_KEY = 'kr-character-horror-ai-v1'
const clone = (doc: HorrorAIDocument) => JSON.parse(JSON.stringify(doc)) as HorrorAIDocument
const recover = () => {
  try {
    const raw = localStorage.getItem(HORROR_AI_STORAGE_KEY)
    if (!raw) return { doc: clone(DEFAULT_HORROR_AI), storageOK: true, recovery: null }
    const doc = JSON.parse(raw) as HorrorAIDocument
    if (validHorrorAI(doc).length) throw new Error('Invalid AI document')
    return { doc, storageOK: true, recovery: null }
  } catch {
    try {
      const raw = localStorage.getItem(HORROR_AI_STORAGE_KEY)
      if (raw && !localStorage.getItem(`${HORROR_AI_STORAGE_KEY}-recovery`)) localStorage.setItem(`${HORROR_AI_STORAGE_KEY}-recovery`, raw)
      return { doc: clone(DEFAULT_HORROR_AI), storageOK: true, recovery: localStorage.getItem(HORROR_AI_STORAGE_KEY) }
    } catch { return { doc: clone(DEFAULT_HORROR_AI), storageOK: false, recovery: null } }
  }
}
interface HorrorAIStore {
  doc: HorrorAIDocument
  time: number
  playing: boolean
  storageOK: boolean
  recovery: string | null
  error: string | null
  change: (fn: (doc: HorrorAIDocument) => void) => boolean
  preset: (preset: AIPreset) => void
  setTime: (time: number) => void
  togglePlayback: () => void
  restart: () => void
  reset: () => void
}
export const useHorrorAI = create<HorrorAIStore>((set, get) => ({
  ...recover(), time: 0, playing: false, error: null,
  change: fn => {
    const doc = clone(get().doc); fn(doc)
    const errors = validHorrorAI(doc)
    if (errors.length) { set({ error: errors[0] }); return false }
    set({ doc, error: null, time: Math.min(get().time, CROWD_DURATION), playing: false })
    return true
  },
  preset: preset => set({ doc: clone({ ...DEFAULT_HORROR_AI, ...HORROR_PRESETS[preset], preset }), time: 0, playing: false, error: null }),
  setTime: time => set({ time: Number.isFinite(time) ? Math.max(0, Math.min(time, CROWD_DURATION)) : 0, playing: false }),
  togglePlayback: () => set(state => ({ playing: !state.playing })),
  restart: () => set({ time: 0, playing: true }),
  reset: () => set({ doc: clone(DEFAULT_HORROR_AI), time: 0, playing: false, error: null }),
}))
useHorrorAI.subscribe((state, previous) => {
  if (state.doc === previous.doc) return
  let storageOK = true
  try { localStorage.setItem(HORROR_AI_STORAGE_KEY, JSON.stringify(state.doc)) } catch { storageOK = false }
  if (state.storageOK !== storageOK) useHorrorAI.setState({ storageOK })
})
