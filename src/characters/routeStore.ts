import { create } from 'zustand'
import { DEFAULT_ROUTE, planRoute, ROUTE_ACTIONS, validRoute, type CharacterRouteDocument, type RouteActionKind } from './route.ts'

export const ROUTE_STORAGE_KEY = 'kr-character-route-v1'
const clone = (value: CharacterRouteDocument) => JSON.parse(JSON.stringify(value)) as CharacterRouteDocument
const recover = () => {
  try {
    const raw = localStorage.getItem(ROUTE_STORAGE_KEY)
    if (!raw) return { doc: clone(DEFAULT_ROUTE), storageOK: true, recovery: null }
    const doc = JSON.parse(raw) as CharacterRouteDocument
    if (validRoute(doc).length) throw new Error('Invalid route')
    return { doc, storageOK: true, recovery: null }
  } catch {
    try {
      const raw = localStorage.getItem(ROUTE_STORAGE_KEY)
      if (raw && !localStorage.getItem(`${ROUTE_STORAGE_KEY}-recovery`)) localStorage.setItem(`${ROUTE_STORAGE_KEY}-recovery`, raw)
      return { doc: clone(DEFAULT_ROUTE), storageOK: true, recovery: raw }
    } catch { return { doc: clone(DEFAULT_ROUTE), storageOK: false, recovery: null } }
  }
}

interface RouteStore {
  doc: CharacterRouteDocument
  past: string[]
  future: string[]
  time: number
  playing: boolean
  selectedPointId: string
  storageOK: boolean
  recovery: string | null
  error: string | null
  begin: () => void
  change: (fn: (doc: CharacterRouteDocument) => void) => boolean
  setTime: (time: number) => void
  togglePlayback: () => void
  restart: () => void
  undo: () => void
  redo: () => void
  addPoint: (x: number, z: number) => boolean
  appendPoints: (points: [number, number][]) => boolean
  removePoint: (id: string) => void
  newRoute: () => void
  addAction: (kind: RouteActionKind) => void
}
export const useRoute = create<RouteStore>((set, get) => {
  const restored = recover()
  return {
    ...restored, past: [], future: [], time: 0, playing: false, selectedPointId: restored.doc.points[0].id, error: null,
    begin: () => set({ past: [...get().past.slice(-59), JSON.stringify(get().doc)], future: [] }),
    change: (fn) => {
      const doc = clone(get().doc); fn(doc)
      const errors = validRoute(doc)
      if (errors.length) { set({ error: errors[0] }); return false }
      doc.points.forEach(point => { point.x = Math.round(point.x * 100) / 100; point.z = Math.round(point.z * 100) / 100 })
      set({ doc, error: null, time: Math.min(get().time, planRoute(doc).duration), playing: false })
      return true
    },
    setTime: (time) => set({ time: Number.isFinite(time) ? Math.max(0, Math.min(time, planRoute(get().doc).duration)) : 0, playing: false }),
    togglePlayback: () => set(state => ({ playing: !state.playing })),
    restart: () => set({ time: 0, playing: true }),
    undo: () => {
      const past = get().past
      if (!past.length) return
      const doc = JSON.parse(past.at(-1)!) as CharacterRouteDocument, selectedPointId = doc.points.some(point => point.id === get().selectedPointId) ? get().selectedPointId : doc.points[0].id
      set({ doc, past: past.slice(0, -1), future: [JSON.stringify(get().doc), ...get().future], selectedPointId, error: null, time: Math.min(get().time, planRoute(doc).duration) })
    },
    redo: () => {
      const future = get().future
      if (!future.length) return
      const doc = JSON.parse(future[0]) as CharacterRouteDocument, selectedPointId = doc.points.some(point => point.id === get().selectedPointId) ? get().selectedPointId : doc.points[0].id
      set({ doc, future: future.slice(1), past: [...get().past, JSON.stringify(get().doc)], selectedPointId, error: null, time: Math.min(get().time, planRoute(doc).duration) })
    },
    addPoint: (x, z) => {
      const previous = get().doc.points.at(-1)!
      if (Math.hypot(previous.x - x, previous.z - z) < .15) { set({ error: 'Choose another spot at least 0.15 m away.' }); return false }
      let number = get().doc.points.length + 1
      while (get().doc.points.some(point => point.id === `wp${number}`)) number++
      const id = `wp${number}`
      get().begin()
      const changed = get().change(doc => { doc.points.push({ id, x, z }) })
      if (changed) set({ selectedPointId: id })
      return changed
    },
    appendPoints: (points) => {
      const doc = get().doc
      if (doc.points.length >= 16) { set({ error: 'The route is limited to 16 waypoints.' }); return false }
      let serial = doc.points.length + 1, previous = doc.points.at(-1)!
      const added: CharacterRouteDocument['points'] = []
      for (const [x, z] of points) {
        if (!Number.isFinite(x) || !Number.isFinite(z) || Math.hypot(previous.x - x, previous.z - z) < .15 || doc.points.length + added.length >= 16) continue
        while (doc.points.some(point => point.id === `wp${serial}`) || added.some(point => point.id === `wp${serial}`)) serial++
        added.push({ id: `wp${serial++}`, x, z })
        previous = { id: '', x, z }
      }
      if (!added.length) { set({ error: 'Choose another spot at least 0.15 m away.' }); return false }
      get().begin()
      const changed = get().change(next => { next.points.push(...added) })
      if (changed) set({ selectedPointId: added.at(-1)!.id })
      return changed
    },
    newRoute: () => {
      get().begin()
      const points = [{ id: 'wp1', x: -1.5, z: 1.5 }, { id: 'wp2', x: 1.5, z: -1.5 }]
      set({ doc: { version: 1, points, actions: [], gait: 'walk', speed: 1.15, loop: false }, time: 0, playing: false, selectedPointId: 'wp1', error: null })
    },
    removePoint: (id) => {
      if (get().doc.points.length <= 2) { set({ error: 'A route needs at least two waypoints.' }); return }
      get().begin()
      get().change(doc => {
        const index = doc.points.findIndex(point => point.id === id)
        if (index < 0) return
        doc.points.splice(index, 1)
        doc.actions = doc.actions.filter(action => action.pointId !== id)
      })
      if (get().doc.points.every(point => point.id !== get().selectedPointId)) set({ selectedPointId: get().doc.points[0].id })
    },
    addAction: (kind) => {
      let number = get().doc.actions.length + 1
      while (get().doc.actions.some(action => action.id === `action${number}`)) number++
      get().begin()
      get().change(doc => { doc.actions.push({ id: `action${number}`, pointId: get().selectedPointId, kind, duration: ROUTE_ACTIONS[kind].duration }) })
    },
  }
})

useRoute.subscribe((state, previous) => {
  if (state.doc === previous.doc) return
  let storageOK = true
  try { localStorage.setItem(ROUTE_STORAGE_KEY, JSON.stringify(state.doc)) } catch { storageOK = false }
  if (state.storageOK !== storageOK) useRoute.setState({ storageOK })
})
