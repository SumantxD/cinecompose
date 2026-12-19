import { useEffect, useRef, useState, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { createCharacter } from './index.ts'
import type { CharacterController } from './controller.ts'
import type { CharacterClip } from './types.ts'
import { CROWD_CLIP_IDS, CROWD_DT, CROWD_DURATION, CROWD_MODES, interpolateCrowd, stepCrowd, simulateCrowd, type CrowdAgent, type CrowdDocument, type CrowdMode, type CrowdState } from './crowd.ts'
import { useCrowd } from './crowdStore.ts'
import type { CharacterLook } from './rig.ts'
import { applyRagdollPose } from './pose.ts'

// Muted, night-friendly variants so a crowd reads as different people.
const CROWD_LOOKS: CharacterLook[] = [
  { coat: '#343b35', trousers: '#20242c', skin: '#4e3a2e', hair: '#101213' },
  { coat: '#3d2f2a', trousers: '#262b33', skin: '#6b4a34', hair: '#241a12' },
  { coat: '#2b3442', trousers: '#1d2229', skin: '#3d2c22', hair: '#0c0e10' },
  { coat: '#4a4038', trousers: '#2a2f27', skin: '#5c3f2d', hair: '#171310' },
  { coat: '#2f3a33', trousers: '#22262e', skin: '#7a563c', hair: '#2b211a' },
  { coat: '#453b45', trousers: '#252a31', skin: '#4a3527', hair: '#131114' },
  { coat: '#3a332b', trousers: '#1f242b', skin: '#65482f', hair: '#1d1712' },
  { coat: '#283138', trousers: '#20252c', skin: '#54392a', hair: '#101418' },
]

export function CrowdScene({ controller, active, onStatus, external, studyLabel = 'Crowd' }: { controller: CharacterController; active: boolean; onStatus?: (status: string) => void; external?: { doc: CrowdDocument; snapshot: RefObject<CrowdState | null>; obstacles?: { x: number; z: number; width: number; depth: number }[] }; studyLabel?: string }) {
  const [clips, setClips] = useState<Record<string, CharacterClip> | null>(null)
  const [extras, setExtras] = useState<CharacterController[]>([])
  const storedCount = useCrowd(state => state.doc.count)
  const count = external?.doc.count ?? storedCount
  const cache = useRef<{ doc: CrowdDocument; time: number; state: CrowdState; previous?: CrowdState } | null>(null)
  const transitions = useRef(new Map<string, { clipId: string; clipTime: number; clip: CharacterClip; from?: { clip: CharacterClip; clipTime: number; start: number }; start: number }>())
  const extrasRef = useRef(extras)
  extrasRef.current = extras

  useEffect(() => {
    if (!active) return
    let cancelled = false
    setClips(null); cache.current = null
    Promise.all(CROWD_CLIP_IDS.map(async id => [id, await controller.animations.library.getClip(id)] as const)).then(entries => {
      if (!cancelled) { setClips(Object.fromEntries(entries)); onStatus?.(`${studyLabel} motions ready.`) }
    }).catch(error => { if (!cancelled) onStatus?.(`Crowd motion loading failed: ${error instanceof Error ? error.message : error}`) })
    return () => { cancelled = true }
  }, [active, controller])

  useEffect(() => {
    if (!active) return
    setExtras(previous => {
      const next = previous.slice(0, Math.max(0, count - 1))
      for (const removed of previous.slice(next.length)) removed.dispose()
      while (next.length < count - 1) next.push(createCharacter({ look: CROWD_LOOKS[next.length % CROWD_LOOKS.length] }))
      return [...next]
    })
  }, [active, count])
  useEffect(() => () => { extrasRef.current.forEach(extra => extra.dispose()) }, [])

  useFrame(({ camera }, delta) => {
    if (!clips) return
    const stored = useCrowd.getState(), doc = external?.doc ?? stored.doc
    const simulationTime = external?.snapshot.current?.t
    const time = simulationTime ?? (stored.playing ? Math.min(CROWD_DURATION, stored.time + Math.min(.05, delta)) : stored.time)
    if (stored.playing && !external) useCrowd.setState({ time, playing: time < CROWD_DURATION })
    const cached = cache.current
    if (cached && (cached.doc !== doc || time < cached.time - 1e-6 || time - cached.time > .08)) transitions.current.clear()
    let sim: CrowdState, previous = cached?.previous
    if (external) sim = external.snapshot.current ?? cached?.state ?? { t: 0, agents: [] }
    else if (!cached || cached.doc !== doc || time < cached.time - 1e-6) {
      sim = simulateCrowd(doc, time); previous = sim
    } else {
      sim = cached.state
      previous = cached.previous ?? sim
      while (sim.t + CROWD_DT <= time + 1e-6) { previous = sim; sim = stepCrowd(doc, sim) }
    }
    const renderSim = interpolateCrowd(previous ?? sim, sim, time, external?.obstacles)
    cache.current = { doc, time, state: sim, previous }
    const drive = (agent: CrowdAgent, target: CharacterController) => {
      const person = Number(agent.id.slice(1)) || 0
      const height = .92 + (Math.sin(person * 12.9898 + doc.seed * 3.7) * .5 + .5) * .16
      const falling = agent.fall > 0
      const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * t * (t * (t * 6 - 15) + 10) }
      const fallWeight = falling ? smooth(agent.fall / .4) * (1 - smooth((agent.fall - 2.35) / .85)) : 0
      target.rig.group.position.set(agent.x, agent.bodyY + fallWeight * .12, agent.z)
      target.rig.group.rotation.set(fallWeight * Math.PI * .5, agent.yaw, 0, 'YXZ')
      target.rig.group.scale.setScalar(height)
      const clip = clips[agent.clipId], seen = transitions.current.get(agent.id)
      if (!seen || seen.clipId !== agent.clipId) {
        transitions.current.set(agent.id, {
          clipId: agent.clipId, clipTime: agent.clipTime, clip, start: time,
          from: seen ? { clip: seen.clip, clipTime: seen.clipTime, start: time } : undefined,
        })
      }
      const entry = transitions.current.get(agent.id)!
      entry.clipTime = agent.clipTime
      const blend = entry.from ? Math.min(1, Math.max(0, (time - entry.start) / .22)) : 1
      if (blend >= 1) entry.from = undefined
      const eased = blend * blend * blend * (blend * (blend * 6 - 15) + 10)
      const outgoing = entry.from
      const previousClipTime = outgoing
        ? outgoing.clip.loop === false ? Math.min(outgoing.clip.duration, outgoing.clipTime + time - outgoing.start)
          : (outgoing.clipTime + time - outgoing.start) % outgoing.clip.duration
        : undefined
      if (import.meta.env.DEV) target.rig.group.userData.crowdMotion = { agentId: agent.id, clipId: agent.clipId, clipTime: agent.clipTime, state: (agent as CrowdAgent & { state?: string }).state, blend: eased }
      target.update(time, { clip, clipTime: agent.clipTime, previousClip: entry.from?.clip, previousClipTime, blend: eased, cameraPosition: camera.position, groundY: 0, paused: !stored.playing, footPlacement: falling ? undefined : { groundY: 0 } })
      if (falling) applyRagdollPose(target.rig, agent.fall)
    }
    renderSim.agents.forEach((agent, index) => {
      const target = index === 0 ? controller : extras[index - 1]
      if (target) drive(agent, target)
    })
  })
  return extras.map(extra => <primitive key={extra.rig.group.uuid} object={extra.rig.group} />)
}

export function CrowdPanel({ onStatus }: { onStatus: (status: string) => void }) {
  const state = useCrowd(), doc = state.doc
  const edit = (fn: (doc: CrowdDocument) => void) => state.change(fn)
  return <>
    <div className="char-section-heading"><h2>Crowd</h2><span>{doc.count} people · {doc.area} m</span></div>
    <p className="char-note">0.84 m personal-space collision · grounded stance-foot IK · 9.81 m/s² impact gravity and bounded ragdoll recovery. Deterministic and scrubbable.</p>
    <div className="char-actions"><button aria-label="Reset crowd" title="Reset people and behaviour" onClick={() => { state.newCrowd(); onStatus('Crowd reset.') }}>Reset crowd</button></div>
    <h3>Behaviour</h3>
    <label className="char-field"><span>Group</span><select aria-label="Crowd behaviour" value={doc.mode} onChange={event => edit(next => { next.mode = event.target.value as CrowdMode })}>{CROWD_MODES.map(mode => <option key={mode} value={mode}>{mode[0].toUpperCase() + mode.slice(1)}</option>)}</select></label>
    <label className="char-field"><span>People</span><input aria-label="Crowd size" type="range" min="2" max="12" step="1" value={doc.count} onChange={event => edit(next => { next.count = event.target.valueAsNumber })} /><output>{doc.count}</output></label>
    <label className="char-field"><span>Speed</span><input aria-label="Crowd speed" type="range" min=".3" max="3" step=".05" value={doc.speed} onChange={event => edit(next => { next.speed = event.target.valueAsNumber })} /><output>{doc.speed.toFixed(2)} m/s</output></label>
    <label className="char-field"><span>Area</span><input aria-label="Crowd area" type="range" min="6" max="16" step="1" value={doc.area} onChange={event => edit(next => { next.area = event.target.valueAsNumber })} /><output>{doc.area} m</output></label>
    <div className="char-numbers"><input aria-label="Crowd seed" type="number" step="1" value={doc.seed} onChange={event => { if (Number.isFinite(event.target.valueAsNumber)) edit(next => { next.seed = event.target.valueAsNumber }) }} /></div>
    <h3>Sequences</h3>
    <div className="char-actions">{CROWD_MODES.map(mode => <button key={mode} aria-label={`Switch to ${mode} crowd`} className={doc.mode === mode ? 'is-on' : ''} onClick={() => edit(next => { next.mode = mode })}>{mode[0].toUpperCase() + mode.slice(1)}</button>)}</div>
    <p className="char-note">Chase: one runner and the rest pursue. Flight: the group runs from one walker. Rendezvous: everyone closes on the leader and interacts.</p>
    {(!state.storageOK || state.error) && <p className="char-route-warning" role="alert">{!state.storageOK ? 'Local save unavailable.' : state.error}</p>}
  </>
}
