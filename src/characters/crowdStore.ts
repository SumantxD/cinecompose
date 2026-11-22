import { create } from 'zustand'
import { CROWD_DURATION, CROWD_MODES, DEFAULT_CROWD, simulateCrowd, validCrowd, type CrowdDocument, type CrowdMode } from './crowd.ts'

export const CROWD_STORAGE_KEY = 'kr-character-crowd-v1'
const clone = (value: CrowdDocument) => JSON.parse(JSON.stringify(value)) as CrowdDocument
const recover = () => {
  try {
    const raw = localStorage.getItem(CROWD_STORAGE_KEY)
    if (!raw) return { doc: clone(DEFAULT_CROWD), storageOK: true, recovery: null }
    const doc = JSON.parse(raw) as CrowdDocument
    if (validCrowd(doc).length) throw new Error('Invalid crowd')
    return { doc, storageOK: true, recovery: null }
  } catch {
    try {
      const raw = localStorage.getItem(CROWD_STORAGE_KEY)
      if (raw && !localStorage.getItem(`${CROWD_STORAGE_KEY}-recovery`)) localStorage.setItem(`${CROWD_STORAGE_KEY}-recovery`, raw)
      return { doc: clone(DEFAULT_CROWD), storageOK: true, recovery: raw }
    } catch { return { doc: clone(DEFAULT_CROWD), storageOK: false, recovery: null } }
  }
}

interface CrowdStore {
  doc: CrowdDocument
  time: number
  playing: boolean
  storageOK: boolean
  recovery: string | null
  error: string | null
  change: (fn: (doc: CrowdDocument) => void) => boolean
  setTime: (time: number) => void
  togglePlayback: () => void
  restart: () => void
  newCrowd: (mode?: CrowdMode) => void
}
export const useCrowd = create<CrowdStore>((set, get) => ({
  ...recover(), time: 0, playing: false, error: null,
  change: (fn) => {
    const doc = clone(get().doc); fn(doc)
    const errors = validCrowd(doc)
    if (errors.length) { set({ error: errors[0] }); return false }
    set({ doc, error: null, time: Math.min(get().time, CROWD_DURATION), playing: false })
    return true
  },
  setTime: (time) => set({ time: Number.isFinite(time) ? Math.max(0, Math.min(time, CROWD_DURATION)) : 0, playing: false }),
  togglePlayback: () => set(state => ({ playing: !state.playing })),
  restart: () => set({ time: 0, playing: true }),
  newCrowd: (mode) => set({ doc: { ...clone(DEFAULT_CROWD), mode: mode && CROWD_MODES.includes(mode) ? mode : DEFAULT_CROWD.mode }, time: 0, playing: false, error: null }),
}))

useCrowd.subscribe((state, previous) => {
  if (state.doc === previous.doc) return
  let storageOK = true
  try { localStorage.setItem(CROWD_STORAGE_KEY, JSON.stringify(state.doc)) } catch { storageOK = false }
  if (state.storageOK !== storageOK) useCrowd.setState({ storageOK })
})

export const sampleCrowd = (doc: CrowdDocument, time: number) => simulateCrowd(doc, Math.min(Math.max(0, time), CROWD_DURATION))
