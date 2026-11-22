import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { CROWD_DT, CROWD_DURATION, type CrowdDocument, type CrowdState } from './crowd.ts'
import { CrowdScene } from './CrowdPanel.tsx'
import { AI_CONDITIONS, AI_STATES, simulateHorrorAI, stepHorrorAI, playerAt, type HorrorAgent, type HorrorCondition, type HorrorState } from './horrorAI.ts'
import { useHorrorAI } from './horrorAIStore.ts'
import { saveData } from './export.ts'
import type { CharacterController } from './controller.ts'

const PRESETS = [['stalker', 'The Stalker'], ['possessed', 'Possessed Villager'], ['silent-crowd', 'The Silent Crowd']] as const
const STATE_COLOURS: Record<HorrorState, string> = { wander: '#829487', idle: '#829487', suspect: '#caa66d', stare: '#e4c066', chase: '#d67768', search: '#9b9dd3', freeze: '#8ba6ba' }

function AIPath({ index, snapshot }: { index: number; snapshot: RefObject<CrowdState | null> }) {
  const line = useMemo(() => {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 3), 3))
    return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#b6a87b', transparent: true, opacity: .24, depthWrite: false }))
  }, [])
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose() }, [line])
  useFrame(() => {
    const agent = snapshot.current?.agents[index] as HorrorAgent | undefined
    if (!agent) return
    const points = [{ x: agent.x, z: agent.z }, ...agent.path].slice(0, 64)
    const positions = line.geometry.getAttribute('position') as THREE.BufferAttribute
    points.forEach((point, i) => positions.setXYZ(i, point.x, .018, point.z))
    positions.needsUpdate = true
    line.geometry.setDrawRange(0, points.length)
  })
  return <primitive object={line} />
}

export function HorrorAIWorld({ controller, snapshot, active, onStatus }: { controller: CharacterController; snapshot: RefObject<CrowdState | null>; active: boolean; onStatus?: (status: string) => void }) {
  const doc = useHorrorAI(state => state.doc)
  const cache = useRef<{ doc: typeof doc; time: number } | null>(null)
  const labels = useRef<Record<string, HTMLDivElement | null>>({})
  const markers = useRef<Record<string, THREE.Group | null>>({})
  const target = useRef<THREE.Group>(null)
  const viewDoc: CrowdDocument = useMemo(() => ({ version: 1, mode: 'wander', count: doc.count, seed: doc.seed, speed: doc.speed, area: doc.area }), [doc])
  useFrame((_, delta) => {
    if (!active) return
    const store = useHorrorAI.getState(), current = store.doc
    const time = store.playing ? Math.min(CROWD_DURATION, store.time + Math.min(.05, delta)) : store.time
    if (store.playing) useHorrorAI.setState({ time, playing: time < CROWD_DURATION })
    if (!snapshot.current || !cache.current || cache.current.doc !== current || time < cache.current.time - 1e-6) snapshot.current = simulateHorrorAI(current, time)
    else while (snapshot.current.t + CROWD_DT <= time + 1e-6) snapshot.current = stepHorrorAI(current, snapshot.current)
    cache.current = { doc: current, time }
    const player = playerAt(current, time)
    target.current?.position.set(player.x, 0, player.z)
    for (const agent of snapshot.current.agents as HorrorAgent[]) {
      markers.current[agent.id]?.position.set(agent.x, 0, agent.z)
      const label = labels.current[agent.id]
      if (label) {
        label.textContent = `${agent.id} · ${agent.state}${agent.seen ? ' · sees' : agent.heard ? ' · hears' : ''}`
        label.style.backgroundColor = STATE_COLOURS[agent.state]
      }
    }
  })
  if (!active) return null
  return <>
    <CrowdScene controller={controller} active external={{ doc: viewDoc, snapshot, obstacles: doc.obstacles }} onStatus={onStatus} studyLabel="Horror AI" />
    {doc.obstacles.map((box, index) => <group key={index} position={[box.x, .55, box.z]}>
      <mesh><boxGeometry args={[box.width, 1.1, box.depth]} /><meshStandardMaterial color="#42423d" roughness={.98} /></mesh>
      <mesh scale={[1.003, 1.003, 1.003]}><boxGeometry args={[box.width, 1.1, box.depth]} /><meshBasicMaterial color="#a69874" wireframe transparent opacity={.34} /></mesh>
    </group>)}
    <group ref={target}>
      <mesh position={[0, .025, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[.19, .3, 32]} /><meshBasicMaterial color="#c9b678" depthWrite={false} /></mesh>
      <Html position={[0, .28, 0]} center className="char-ai-player">PLAYER TARGET</Html>
    </group>
    {Array.from({ length: doc.count }, (_, index) => { const id = `p${index + 1}`; return <group key={id} ref={group => { markers.current[id] = group }}>
      <AIPath index={index} snapshot={snapshot} />
      <Html position={[0, 2.02, 0]} center className="char-ai-state" ref={element => { labels.current[id] = element }}>{id}</Html>
    </group> })}
  </>
}

export function HorrorAIInstructions() {
  const doc = useHorrorAI(state => state.doc)
  return <>
    <div className="char-section-heading"><h2>Horror AI</h2><span>Perception + memory</span></div>
    <ol className="char-route-steps">
      <li>Choose a preset. Each NPC sees, hears, remembers and decides independently.</li>
      <li>Move the player target. Walls block vision; navigation routes around obstacles.</li>
      <li>Edit the right-hand transition graph. State colours and paths update in the viewport.</li>
      <li>Play, pause or scrub. The same seed and document reproduce the same study.</li>
    </ol>
    <div className="char-actions">{PRESETS.map(([id, name]) => <button key={id} className={doc.preset === id ? 'is-on' : ''} aria-label={`AI preset ${name}`} onClick={() => useHorrorAI.getState().preset(id)}>{name}</button>)}</div>
    <p className="char-note">Independent architecture study: bounded grid navigation and FSM transitions, not NavMesh/Recast, a full behaviour-tree system or a canonical episode scene.</p>
  </>
}

export function HorrorAIPanel({ onStatus }: { onStatus: (status: string) => void }) {
  const doc = useHorrorAI(state => state.doc), [selected, setSelected] = useState<HorrorState>('wander')
  const change = (fn: (next: typeof doc) => void) => { useHorrorAI.getState().change(fn) }
  const number = (label: string, key: 'visionRange' | 'visionAngle' | 'hearingRange' | 'memoryDuration', min: number, max: number, step = 1) => <label className="char-field"><span>{label}</span><input aria-label={label} type="number" min={min} max={max} step={step} value={doc[key]} onChange={event => { if (Number.isFinite(event.target.valueAsNumber)) change(next => { next[key] = event.target.valueAsNumber }) }} /></label>
  return <>
    <div className="char-section-heading"><h2>Horror AI</h2><span>{PRESETS.find(([id]) => id === doc.preset)?.[1]}</span></div>
    <p className="char-note">Config-driven perception and decisions. No global omniscient chase target: a wall can hide the player, memory stores only the last sensed position.</p>
    {PRESETS.map(([id, name]) => <button key={id} className={`char-ai-preset ${doc.preset === id ? 'is-on' : ''}`} onClick={() => useHorrorAI.getState().preset(id)}>{name}</button>)}
    <h3>Perception</h3>
    <div className="char-ai-grid">{number('Vision range (m)', 'visionRange', 1, 25, .5)}{number('Vision angle (°)', 'visionAngle', 30, 360, 10)}{number('Hearing range (m)', 'hearingRange', 0, 25, .5)}{number('Memory (s)', 'memoryDuration', .5, 30, .5)}</div>
    <label className="char-check"><input type="checkbox" checked={doc.noise} onChange={event => change(next => { next.noise = event.target.checked })} /> Footstep / movement sound events</label>
    <h3>Player target</h3>
    <div className="char-numbers">{(['x', 'z'] as const).map(axis => <input key={axis} aria-label={`Player target ${axis.toUpperCase()}`} type="number" step={.5} value={doc.target[axis]} onChange={event => { if (Number.isFinite(event.target.valueAsNumber)) change(next => { next.targetMoving = false; next.target[axis] = event.target.valueAsNumber }) }} />)}</div>
    <label className="char-check"><input type="checkbox" checked={doc.targetMoving} onChange={event => change(next => { next.targetMoving = event.target.checked })} /> Move player target on a seeded path</label>
    <label className="char-check"><input type="checkbox" checked={doc.targetRunning} onChange={event => change(next => { next.targetRunning = event.target.checked })} /> Running target (faster / audible)</label>
    <h3>World & agents</h3>
    <label className="char-field"><span>People</span><input aria-label="AI people" type="range" min="1" max="6" step="1" value={doc.count} onChange={event => change(next => { next.count = event.target.valueAsNumber })} /><output>{doc.count}</output></label>
    <label className="char-field"><span>Speed</span><input aria-label="AI speed" type="range" min=".3" max="3" step=".05" value={doc.speed} onChange={event => change(next => { next.speed = event.target.valueAsNumber })} /><output>{doc.speed.toFixed(2)} m/s</output></label>
    <h3>Behaviour graph</h3>
    <div className="char-ai-nodes" aria-label="Behaviour states">{AI_STATES.map(state => <button key={state} className={selected === state ? 'is-on' : ''} style={{ '--ai-state': STATE_COLOURS[state] } as CSSProperties} onClick={() => setSelected(state)}>{state}</button>)}</div>
    <div className="char-ai-transitions">{doc.transitions[selected].map((edge, index) => <div key={index} className="char-ai-transition">
      <select aria-label={`${selected} condition ${index + 1}`} value={edge.when} onChange={event => change(next => { next.transitions[selected][index].when = event.target.value as HorrorCondition })}>{AI_CONDITIONS.map(condition => <option key={condition}>{condition}</option>)}</select>
      <span>→</span>
      <select aria-label={`${selected} outcome ${index + 1}`} value={edge.to} onChange={event => change(next => { next.transitions[selected][index].to = event.target.value as HorrorState })}>{AI_STATES.map(state => <option key={state}>{state}</option>)}</select>
      <button aria-label={`Remove ${selected} transition ${index + 1}`} title="Remove transition" onClick={() => change(next => { next.transitions[selected].splice(index, 1) })}>×</button>
    </div>)}</div>
    <div className="char-actions"><button onClick={() => change(next => { next.transitions[selected].push({ when: 'default', to: selected }) })}>＋ Transition</button><button aria-label="Export AI JSON" onClick={() => { saveData(JSON.stringify(doc, null, 2), `horror-ai-${doc.preset}.json`, 'application/json'); onStatus('Downloaded the editable AI configuration.') }}>AI JSON</button><button aria-label="Reset AI" onClick={() => { useHorrorAI.getState().reset(); onStatus('AI preset and target reset.') }}>Reset</button></div>
    <p className="char-note">First edge that matches wins. `default` waits through the suspicion beat; `lost` removes omniscient pursuit. `elapsed` leaves stare/search/freeze after a bounded dwell.</p>
    {(!useHorrorAI(state => state.storageOK) || useHorrorAI(state => state.error)) && <p className="char-route-warning" role="alert">{useHorrorAI(state => state.error) ?? 'Local AI save unavailable. Export AI JSON.'}</p>}
  </>
}
