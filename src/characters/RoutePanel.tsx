import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Html } from '@react-three/drei'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { CharacterController } from './controller.ts'
import type { CharacterClip } from './types.ts'
import { planRoute, pointDistance, ROUTE_ACTIONS, ROUTE_CLIP_IDS, routeDynamics, sampleRoute, type RouteActionKind, type RouteSample } from './route.ts'
import { useRoute } from './routeStore.ts'
import { saveData } from './export.ts'

export function RouteScene({ controller, active, onDrag, onStatus }: { controller: CharacterController; active: boolean; onDrag: (dragging: boolean) => void; onStatus?: (status: string) => void }) {
  const doc = useRoute(state => state.doc), selected = useRoute(state => state.selectedPointId)
  const [clips, setClips] = useState<Record<string, CharacterClip> | null>(null)
  const lastPose = useRef<RouteSample | null>(null), crossfade = useRef<{ clip: CharacterClip; clipTime: number; start: number } | null>(null), primed = useRef(false), lastTime = useRef<number | null>(null)
  const line = useMemo(() => {
    const points = doc.points.map(point => new THREE.Vector3(point.x, .025, point.z))
    if (doc.loop && points.length) points.push(points[0].clone())
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#67cabb' }))
  }, [doc])
  useEffect(() => () => { line.geometry.dispose(); (line.material as THREE.Material).dispose() }, [line])
  useEffect(() => {
    if (!active) return
    let cancelled = false
    setClips(null); primed.current = false; lastPose.current = null; lastTime.current = null; crossfade.current = null
    Promise.all(ROUTE_CLIP_IDS.map(async id => [id, await controller.animations.library.getClip(id)] as const)).then(entries => {
      if (!cancelled) { setClips(Object.fromEntries(entries)); onStatus?.('Route motions ready.') }
    }).catch(error => { if (!cancelled) onStatus?.(`Motion loading failed: ${error instanceof Error ? error.message : error}`) })
    return () => { cancelled = true }
  }, [active, controller])
  useFrame(({ camera }, delta) => {
    if (!clips) return
    const state = useRoute.getState(), plan = planRoute(state.doc)
    let time = state.time
    if (state.playing) {
      time = state.doc.loop ? (time + Math.min(.05, delta)) % plan.duration : Math.max(0, Math.min(plan.duration, time + Math.min(.05, delta)))
      useRoute.setState({ time, playing: state.doc.loop || time < plan.duration })
    }
    const durations = Object.fromEntries(ROUTE_CLIP_IDS.map(id => [id, clips[id].duration]))
    const sample = sampleRoute(state.doc, time, durations)
    const seeked = lastTime.current !== null && Math.abs(time - lastTime.current) > Math.max(.25, delta * 3)
    if (!state.playing || seeked) crossfade.current = null
    const previous = lastPose.current
    if (state.playing && previous && previous.clipId !== sample.clipId) crossfade.current = { clip: clips[previous.clipId], clipTime: previous.clipTime, start: time }
    const from = crossfade.current, blend = from ? Math.min(1, Math.max(0, (time - from.start) / .24)) : 1
    const eased = blend * blend * blend * (blend * (blend * 6 - 15) + 10)
    if (blend >= 1) crossfade.current = null
    // The route transform is already continuous in time; crossfading it would only make
    // the body lag behind the path. Blend the pose, not the position or heading.
    const position: [number, number, number] = sample.position
    const direction = sample.yaw
    controller.rig.group.position.set(...position)
    controller.rig.group.rotation.set(0, direction, 0)
    controller.rig.group.scale.setScalar(1)
    if (!primed.current) {
      controller.play({ movement: 'walk', speed: .5, posture: 'neutral', expression: 'neutral', gaze: 'forward', breathing: 'normal', headMovement: 'steady', groundContact: true }, time, .32)
      primed.current = true
    }
    controller.update(time, { clip: clips[sample.clipId], clipTime: sample.clipTime, previousClip: from?.clip, previousClipTime: from?.clipTime, blend: eased, cameraPosition: camera.position, groundY: 0, paused: !state.playing, transitionSeconds: .32, footPlacement: { groundY: 0 } })
    const dyn = routeDynamics(state.doc, time, durations)
    const lean = Math.max(-.07, Math.min(.07, dyn.accel * .012)), roll = Math.max(-.055, Math.min(.055, -dyn.yawRate * Math.abs(dyn.speed) * .018))
    controller.rig.bones.chest.rotateX(lean)
    controller.rig.bones.spine.rotateX(lean * .5)
    controller.rig.bones.chest.rotateZ(roll)
    controller.rig.bones.head.rotateY(-dyn.yawRate * .03)
    controller.rig.group.updateMatrixWorld(true)
    lastPose.current = sample; lastTime.current = time
  })
  if (!active) return null
  return <><primitive object={line} /><RoutePaths points={doc.points} selected={selected} onDrag={onDrag} /></>
}

function RoutePaths({ points, selected, onDrag }: { points: ReturnType<typeof useRoute.getState>['doc']['points']; selected: string; onDrag: (dragging: boolean) => void }) {
  const drag = useRef<string | null>(null), drawing = useRef<{ id: number; points: THREE.Vector3[] } | null>(null)
  const camera = useThree(state => state.camera), gl = useThree(state => state.gl)
  const pointer = useMemo(() => new THREE.Vector2(), []), raycaster = useMemo(() => new THREE.Raycaster(), [])
  const [stroke, setStroke] = useState<THREE.Vector3[]>([])
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), [])
  const hit = useMemo(() => new THREE.Vector3(), [])
  const strokeLine = useMemo(() => stroke.length < 2 ? null : new THREE.Line(new THREE.BufferGeometry().setFromPoints(stroke), new THREE.LineBasicMaterial({ color: '#ffd184' })), [stroke])
  useEffect(() => () => { if (strokeLine) { strokeLine.geometry.dispose(); (strokeLine.material as THREE.Material).dispose() } }, [strokeLine])
  const stopDrag = () => { drag.current = null; drawing.current = null; setStroke([]); onDrag(false) }
  useEffect(() => {
    window.addEventListener('blur', stopDrag); window.addEventListener('pointercancel', stopDrag)
    return () => { window.removeEventListener('blur', stopDrag); window.removeEventListener('pointercancel', stopDrag); stopDrag() }
  }, [])
  const move = (event: ThreeEvent<PointerEvent>, id: string) => {
    if (drag.current !== id || !event.ray.intersectPlane(plane, hit)) return
    useRoute.getState().change(doc => { const point = doc.points.find(point => point.id === id); if (point) { point.x = Math.max(-5, Math.min(5, hit.x)); point.z = Math.max(-5, Math.min(5, hit.z)) } })
  }
  const down = (event: ThreeEvent<PointerEvent>, id: string) => {
    event.stopPropagation(); drag.current = id; useRoute.getState().begin(); useRoute.setState({ selectedPointId: id, playing: false }); onDrag(true)
    ;(event.target as Element | null)?.setPointerCapture(event.pointerId)
  }
  const groundPoint = (clientX: number, clientY: number) => {
    const rect = gl.domElement.getBoundingClientRect()
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    return raycaster.ray.intersectPlane(plane, hit) ? hit : null
  }
  const badgeDown = (event: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    event.stopPropagation(); drag.current = id; useRoute.getState().begin(); useRoute.setState({ selectedPointId: id, playing: false }); onDrag(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const badgeMove = (event: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (drag.current !== id) return
    const spot = groundPoint(event.clientX, event.clientY)
    if (spot) useRoute.getState().change(doc => { const point = doc.points.find(point => point.id === id); if (point) { point.x = Math.max(-5, Math.min(5, spot.x)); point.z = Math.max(-5, Math.min(5, spot.z)) } })
  }
  const badgeUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    drag.current = null; onDrag(false); event.currentTarget.releasePointerCapture(event.pointerId)
  }
  const drawStart = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    const point = new THREE.Vector3(Math.max(-5, Math.min(5, event.point.x)), .04, Math.max(-5, Math.min(5, event.point.z)))
    drawing.current = { id: event.pointerId, points: [point] }; setStroke([point]); useRoute.setState({ playing: false }); onDrag(true)
    ;(event.target as Element | null)?.setPointerCapture(event.pointerId)
  }
  const drawMove = (event: ThreeEvent<PointerEvent>) => {
    const active = drawing.current
    if (!active || active.id !== event.pointerId || !event.ray.intersectPlane(plane, hit)) return
    const last = active.points.at(-1)!, x = Math.max(-5, Math.min(5, hit.x)), z = Math.max(-5, Math.min(5, hit.z))
    if (Math.hypot(x - last.x, z - last.z) < .65) return
    active.points = [...active.points, new THREE.Vector3(x, .04, z)].slice(-16)
    setStroke(active.points)
  }
  const drawEnd = (event: ThreeEvent<PointerEvent>) => {
    if (drawing.current?.id !== event.pointerId) return
    const points = drawing.current.points.map(point => [point.x, point.z] as [number, number])
    stopDrag()
    useRoute.getState().appendPoints(points)
  }
  return <>
    <mesh rotation-x={-Math.PI / 2} position-y={.001} onPointerDown={drawStart} onPointerMove={drawMove} onPointerUp={drawEnd} onPointerCancel={stopDrag}>
      <planeGeometry args={[10, 10]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
    {strokeLine && <primitive object={strokeLine} />}
    {points.map((point, index) => <group key={point.id} position={[point.x, .09, point.z]}>
      <mesh onPointerDown={event => down(event, point.id)} onPointerMove={event => move(event, point.id)} onPointerUp={event => { drag.current = null; onDrag(false); (event.target as Element | null)?.releasePointerCapture(event.pointerId) }}>
        <octahedronGeometry args={[.11, 0]} /><meshBasicMaterial color={selected === point.id ? '#ffc273' : '#80dccc'} depthTest={false} />
      </mesh>
      <Html center position={[0, .26, 0]} zIndexRange={[20, 0]}><button className={`char-route-number ${selected === point.id ? 'is-selected' : ''}`} title={`Waypoint ${index + 1} — drag to move`} onPointerDown={event => badgeDown(event, point.id)} onPointerMove={event => badgeMove(event, point.id)} onPointerUp={badgeUp} onPointerCancel={badgeUp}>{index + 1}</button></Html>
    </group>)}
  </>
}

export function RoutePanel({ onStatus }: { onStatus: (status: string) => void }) {
  const state = useRoute(), plan = planRoute(state.doc)
  const [kind, setKind] = useState<RouteActionKind>('jump')
  const selectedIndex = state.doc.points.findIndex(point => point.id === state.selectedPointId), selectedNumber = selectedIndex + 1
  const existing = state.doc.actions.filter(action => action.pointId === state.selectedPointId)
  const edit = (fn: Parameters<typeof state.change>[0]) => { state.begin(); return state.change(fn) }
  return <>
    <div className="char-section-heading"><h2>Land route</h2><span>{plan.length.toFixed(1)} m · {plan.duration.toFixed(1)} s</span></div>
    <p className="char-note">Drag on land to draw. Drag a number or a diamond to move its point.</p>
    <div className="char-actions"><button aria-label="Start a new route" title="Clear the drawing and start a fresh route" onClick={() => { state.newRoute(); onStatus('New route. Drag on land to draw.') }}>New route</button><button disabled={state.doc.points.length <= 2} aria-label="Delete selected waypoint" onClick={() => state.removePoint(state.selectedPointId)}>Delete point</button><button aria-label="Download route JSON" onClick={() => { saveData(JSON.stringify(state.doc, null, 2), 'character-land-route.json', 'application/json'); onStatus('Downloaded editable route JSON.') }}>Route JSON</button></div>
    <div className="char-route-point"><b>Waypoint {selectedNumber} / {state.doc.points.length}</b><span>{pointDistance(state.doc, state.selectedPointId).toFixed(1)} m</span></div>
    <div className="char-numbers"><input aria-label="Waypoint X" type="number" min="-5" max="5" step=".1" value={state.doc.points[selectedIndex].x} onChange={event => edit(doc => { const point = doc.points[selectedIndex]; if (Number.isFinite(event.target.valueAsNumber)) point.x = event.target.valueAsNumber })} /><input aria-label="Waypoint Z" type="number" min="-5" max="5" step=".1" value={state.doc.points[selectedIndex].z} onChange={event => edit(doc => { const point = doc.points[selectedIndex]; if (Number.isFinite(event.target.valueAsNumber)) point.z = event.target.valueAsNumber })} /></div>
    <h3>Action at this waypoint</h3>
    <select className="char-route-action" aria-label="New waypoint action" value={kind} onChange={event => setKind(event.target.value as RouteActionKind)}>{Object.entries(ROUTE_ACTIONS).map(([id, action]) => <option key={id} value={id}>{action.label}</option>)}</select>
    <button className="char-wide" aria-label="Add action at selected waypoint" onClick={() => state.addAction(kind)}>＋ {ROUTE_ACTIONS[kind].label} here</button>
    <label className="char-field"><span>Gait</span><select aria-label="Route gait" value={state.doc.gait} onChange={event => edit(doc => { doc.gait = event.target.value as 'walk' | 'run' })}><option value="walk">Walk</option><option value="run">Run</option></select></label>
    <label className="char-field"><span>Travel speed</span><input aria-label="Route speed" type="range" min=".3" max="3" step=".05" value={state.doc.speed} onChange={event => edit(doc => { if (Number.isFinite(event.target.valueAsNumber)) doc.speed = event.target.valueAsNumber })} /><output>{state.doc.speed.toFixed(2)} m/s</output></label>
    <label className="char-check"><input aria-label="Loop land route" type="checkbox" checked={state.doc.loop} onChange={event => edit(doc => { doc.loop = event.target.checked })} /> Loop back to the start</label>

    {existing.map(action => {
      const stop = plan.entries.find(entry => entry.type === 'action' && entry.action.id === action.id)!
      return <div className="char-route-stop" key={action.id}>
        <button className="char-route-preview" aria-label={`Preview ${ROUTE_ACTIONS[action.kind].label} action at waypoint ${selectedNumber}`} onClick={() => state.setTime(stop.start)}>{ROUTE_ACTIONS[action.kind].label}<small>{stop.start.toFixed(2)}s</small></button>
        <input aria-label={`${ROUTE_ACTIONS[action.kind].label} duration`} type="number" min=".1" max="12" step=".1" value={action.duration} onChange={event => edit(doc => { const item = doc.actions.find(item => item.id === action.id)!; if (Number.isFinite(event.target.valueAsNumber)) item.duration = event.target.valueAsNumber })} />
        <button aria-label={`Remove ${ROUTE_ACTIONS[action.kind].label} action`} onClick={() => edit(doc => { doc.actions = doc.actions.filter(item => item.id !== action.id) })}>×</button>
      </div>
    })}
    <p className="char-note">Travel uses real walk/run clips. Jump pauses travel, lifts 0.45 m and continues. Scrub to any time; motion is deterministic.</p>
    {(!state.storageOK || state.recovery || state.error) && <p className="char-route-warning" role="alert">{!state.storageOK ? 'Local save unavailable. Download Route JSON.' : state.error ?? 'Unreadable route kept for recovery.'}</p>}
  </>
}
