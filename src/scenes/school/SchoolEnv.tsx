import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from '../../state/store'
import { clock } from '../../cinematic/clock'
import type { EnvironmentProps } from '../registry'
import type { Vec3 } from '../../cinematic/types'
import { FogSystem } from '../../components/FogSystem'
import { FlickeringLight } from '../../components/FlickeringLight'
import { Actor, type Look } from '../../components/Actor'
import { WoodBox, periodMaterial } from '../../components/DomesticProps'
import { ModelInstances, type ModelPlacement } from '../../components/ModelInstances'
import { loadSurfacePack } from '../../components/SurfaceTextures'
import { rng } from '../../utils/random'
import { useGlide } from '../../components/useGlide'
import { RoundedBox } from '@react-three/drei'

// Light ids: school_daylight (on = afternoon, off = night), corridor_tube_1..3, class_tube, class_tube_2, gate_sodium, staff_lamp.
// Entities: ep_you, ep_you94 (you in a 1994 uniform), ep_crush, ep_teacher, ep_peon, ep_s1..ep_s29 (the 1994 class; SEATS),
// ep_phone, ep_chat, ep_period9 / ep_period10 (timetable rows), ep_handbell, ep_fans (visible = spinning),
// ep_door9b (front door; rotationY opens), ep_backdoor (back-door leaf; rotationY opens), ep_bell (anim ring),
// board: ep_columns (PRESENT | STAYS + 22 old numbers ending 41), ep_chalk2, ep_chalk23, ep_wipe, ep_circle41;
// teacher's desk: ep_duster, ep_register (open), ep_register_shut; held props (position/rotationY from the cue):
// ep_duster_hand, ep_register_hand, ep_id41, ep_register_shut_hand; ep_dust (frozen motes), ep_dust_door (chalk dust under the back door),
// ep_photo_you (your face fills the blank in the 1994 photo), ep_gate (visible = shut), ep_1994 (the 1994 corridor:
// no windows, every door 9B, endless, fresh paint, new bell, calendar, untorn rules, lit staff room).
// Finale: ep_chalk4, ep_stays41, ep_board_final (board); ep_office_over, ep_note_open, ep_mic_on, ep_chalk_hand (office); ep_photo_two, ep_photo_2026;
// ep_doors_bloom, ep_gate_door, ep_sky_ceiling (assembly); ep_street, ep_window_room, ep_note_stack, ep_desk_notes, ep_clock300.
// Stairwell: ep_stairdoor (rotationY opens), ep_scratch (the warning), ep_ground (GROUND FLOOR sign). Held: ep_bell_hand, ep_note_you,
// ep_note_crush, ep_hand (your hand over her mouth). Assembly ground (ep_assembly; behind the school, y -3.4, z 14..62): crowd
// ep_a1..ep_a62 (ASSEMBLY_SLOTS) / ep_notes / ep_crowd anim notes_out, ep_main_gate (visible = shut), sodium_1..6,
// road_lamp; principal's office behind the stage: ep_ink41, office_lamp.
// Corridor: x -1.8..1.8, z 6..-24 (stairwell down beyond z 6), floor y 0. Class 9B: x 1.92..9.8, z -8.4..0, board on the
// z -8.4 wall, front door z -7 (by the board), back door z -1, windows on the x 9.86 wall; desks face -z. Yard at y -3.4.

export const YOU_LOOK: Look = { jacket: '#d6d3c8', trousers: '#2b3346', skin: '#8f6a4e', hair: '#1a1714' }
export const CRUSH_LOOK: Look = { jacket: '#dad5ca', trousers: '#5a606b', skin: '#9a7254', hair: '#161310' }
export const TEACHER_LOOK: Look = { jacket: '#87867f', trousers: '#75746c', skin: '#86684f', hair: '#121212' }
export const PEON_LOOK: Look = { jacket: '#8a7a55', trousers: '#5c5240', skin: '#6b4b36', hair: '#262019' }
const OLD_LOOK: Look = { jacket: '#b3aa8b', trousers: '#3c4033', skin: '#8a6e58', hair: '#1c1915' }

const WALL = '#d3cdb9', DADO = '#41705a', FLOOR = '#9a948a'
const YARD_Y = -3.4

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}
function paperGrain(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, seed: number) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h)
  const r = rng(seed)
  for (let i = 0; i < w * h / 60; i++) { ctx.fillStyle = `rgba(90,70,40,${r() * .08})`; ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1) }
}
function Card({ position, rotation, size, draw, w = 512, h = 512, visible = true, glow = false, transparent = false }: { position: [number, number, number]; rotation?: [number, number, number]; size: [number, number]; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void; w?: number; h?: number; visible?: boolean; glow?: boolean; transparent?: boolean }) {
  const map = useMemo(() => canvasTex(w, h, c => draw(c, w, h)), [])  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => map.dispose(), [map])
  return <mesh position={position} rotation={rotation} visible={visible}>
    <planeGeometry args={size} />
    {glow ? <meshBasicMaterial map={map} toneMapped={false} transparent={transparent} /> : <meshStandardMaterial map={map} roughness={.92} transparent={transparent} depthWrite={!transparent} />}
  </mesh>
}
/** Box with world-scale UVs (one texture tile per `tile` metres), so long walls don't stretch their maps. */
function Slab({ position, size, material, tile = 1.6 }: { position: [number, number, number]; size: [number, number, number]; material: THREE.Material; tile?: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.BoxGeometry(...size), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + position[0], y = p.getY(i) + position[1], z = p.getZ(i) + position[2]
      const [u, v] = Math.abs(n.getX(i)) > .5 ? [z, y] : Math.abs(n.getY(i)) > .5 ? [x, z] : [x, y]
      uv.setXY(i, u / tile, v / tile)
    }
    return g
  }, [...position, ...size, tile])  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh position={position} geometry={geometry} material={material} castShadow receiveShadow />
}
/** A painted wall: dado paint below `dadoTop`, plaster above; flush, so nothing overlaps. */
function Wall({ position, size, wall, dado, dadoTop = 1.1 }: { position: [number, number, number]; size: [number, number, number]; wall: THREE.Material; dado: THREE.Material; dadoTop?: number }) {
  const [x, y, z] = position, [w, h, d] = size, bottom = y - h / 2
  return <>
    <Slab position={[x, bottom + dadoTop / 2, z]} size={[w, dadoTop, d]} material={dado} />
    <Slab position={[x, bottom + dadoTop + (h - dadoTop) / 2, z]} size={[w, h - dadoTop, d]} material={wall} />
  </>
}
function Model({ id, ...p }: { id: Parameters<typeof ModelInstances>[0]['id'] } & ModelPlacement) {
  const placements = useMemo(() => [p], [p.x, p.y, p.z, p.height, p.rotation])  // eslint-disable-line react-hooks/exhaustive-deps
  return <ModelInstances id={id} placements={placements} />
}
function schoolMaterials() {
  const dado = periodMaterial('dado_paint', DADO); dado.roughness = .5
  return { wall: periodMaterial('wall_paint', WALL), dado, floor: periodMaterial('terrazzo', FLOOR), wood: periodMaterial('wood', '#5b4636') }
}
const visibleOf = (id: string, fallback = true) => (s: ReturnType<typeof useStore.getState>) => s.entities[id]?.visible ?? fallback

function Corridor({ day }: { day: boolean }) {
  const { wall, dado, floor, wood } = schoolMaterials()
  const y94 = useStore(visibleOf('ep_1994', false))
  const windows = [2, -2, -6, -10, -14, -18]
  return <group>
    <Slab position={[0, -.06, -9]} size={[3.6, .12, 30]} material={floor} tile={1.2} />
    <Slab position={[0, 3.16, -9]} size={[3.84, .12, 30]} material={wall} tile={2.4} />
    {/* right wall with three door openings (z -1, -7, -13) */}
    {[[3.6, 4], [-4, 4.8], [-10, 4.8], [-18.5, 11]].map(([z, len]) => <Wall key={z} position={[1.86, 1.6, z]} size={[.12, 3.2, len]} wall={wall} dado={dado} />)}
    {[-1, -7, -13].map(z => <group key={z}>
      <Slab position={[1.86, 2.67, z]} size={[.12, 1.06, 1.2]} material={wall} />
      {[-.62, .62].map(d => <WoodBox key={d} position={[1.8, 1.07, z + d]} size={[.16, 2.14, .1]} material={wood} />)}
      <WoodBox position={[1.8, 2.16, z]} size={[.16, .1, 1.34]} material={wood} />
    </group>)}
    {!y94 && ([[-1, 'CLASS 9A'], [-13, 'CLASS 9C']] as const).map(([z, t]) => <Card key={z} position={[1.78, 2.38, z]} rotation={[0, -Math.PI / 2, 0]} size={[.7, .18]} w={420} h={108} draw={sign(t)} />)}
    {/* left wall: windows over the yard */}
    <Slab position={[-1.86, .5, -9]} size={[.12, 1, 30]} material={dado} />
    <Slab position={[-1.86, 2.86, -9]} size={[.12, .6, 30]} material={wall} />
    {[...windows.map(z => z + 2), -22].map(z => <Slab key={z} position={[-1.86, 1.78, z]} size={[.12, 1.56, 2.2]} material={wall} />)}
    {windows.map(z => <group key={z}>
      <mesh position={[-1.86, 1.77, z]} rotation-y={Math.PI / 2}><planeGeometry args={[1.8, 1.5]} /><meshStandardMaterial color="#9fb0b4" transparent opacity={day ? .05 : .16} roughness={.1} metalness={.2} /></mesh>
      {[-.6, 0, .6].map(dz => <WoodBox key={dz} position={[-1.82, 1.77, z + dz]} size={[.05, 1.5, .04]} material={wood} />)}
      <WoodBox position={[-1.82, 1.77, z]} size={[.05, .04, 1.8]} material={wood} />
      <WoodBox position={[-1.72, 1.0, z]} size={[.2, .05, 1.9]} material={wood} />
    </group>)}
    {!y94 && <Wall position={[0, 1.6, -24.06]} size={[3.6, 3.2, .12]} wall={wall} dado={dado} />}
    {[-1, 1].map(s => <Wall key={s} position={[s * 1.38, 1.6, 6.06]} size={[.84, 3.2, .12]} wall={wall} dado={dado} />)}
    <Slab position={[0, 2.86, 6.06]} size={[1.92, .6, .12]} material={wall} />
    <Card position={[0, 2.6, 5.99]} rotation={[0, Math.PI, 0]} size={[1.0, .22]} w={440} h={96} draw={(c, w, h) => { c.fillStyle = '#2f4a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe6c9'; c.font = 'bold 52px Georgia'; c.textAlign = 'center'; c.fillText('STAIRS  ↓', w / 2, 66) }} />
    <Card visible={!y94} position={[0, 2.5, -23.99]} size={[1.2, .26]} w={512} h={112} draw={(c, w, h) => { c.fillStyle = '#2f4a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#efe6c9'; c.font = 'bold 60px Georgia'; c.textAlign = 'center'; c.fillText('STAIRS  ↓', w / 2, 76) }} />
  </group>
}

function NoticeBoard() {
  const y94 = useStore(visibleOf('ep_1994', false))
  return <group position={[1.79, 1.55, -4.1]} rotation-y={-Math.PI / 2}>
    <WoodBox position={[0, 0, -.02]} size={[1.5, 1.05, .04]} material={periodMaterial('wood', '#6b4f36')} />
    <mesh position={[0, 0, .002]}><planeGeometry args={[1.4, .95]} /><meshStandardMaterial color="#8c6f4c" roughness={1} /></mesh>
    <Card position={[-.33, .18, .01]} size={[.58, .42]} w={580} h={420} draw={(c, w, h) => {
      paperGrain(c, w, h, '#f1ece0', 3); c.fillStyle = '#7b1f1f'; c.fillRect(0, 0, w, 54)
      c.fillStyle = '#fff7e6'; c.font = 'bold 34px Georgia'; c.textAlign = 'center'; c.fillText('NOTICE', w / 2, 39)
      c.fillStyle = '#26201a'; c.font = 'bold 44px Georgia'; c.fillText('SUMMER VACATION', w / 2, 150)
      c.font = '30px Georgia'; c.fillText('School closes at', w / 2, 230); c.font = 'bold 54px Georgia'; c.fillText('3 PM SHARP', w / 2, 300)
      c.font = 'italic 22px Georgia'; c.fillText('— Principal', w / 2, 380)
    }} />
    <Card visible={y94} position={[.36, -.1, .013]} rotation={[0, 0, -.02]} size={[.5, .7]} w={500} h={700} draw={(c, w, h) => {
      paperGrain(c, w, h, '#efe3b6', 9)
      c.strokeStyle = '#a8966a'; for (let y = 120; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
      c.fillStyle = '#2a2117'; c.textAlign = 'left'; c.font = 'bold 26px Georgia'; c.fillText('ATTENDANCE AFTER', 28, 60); c.fillText('THE NINTH BELL', 28, 96)
      c.font = '20px Georgia'
      ;['1. NEVER ANSWER WHEN YOUR', '    ROLL NUMBER IS CALLED.', '2. NEVER ERASE THE BOARD', '    WHILE SHE IS WRITING.', '    SHE WILL NEVER FORGET', '    YOUR FACE.', '3. IF A STUDENT IS MISSING', '    AT ROLL CALL, SHE GOES', '    LOOKING.'].forEach((t, i) => c.fillText(t, 28, 156 + i * 40))
    }} />
    <Card visible={!y94} position={[.36, -.13, .012]} rotation={[0, 0, -.04]} size={[.5, .6]} w={500} h={600} draw={(c, w, h) => {
      paperGrain(c, w, h, '#d9c48c', 9)
      c.strokeStyle = '#9c8a5c'; for (let y = 120; y < h; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
      c.fillStyle = '#2a2117'; c.textAlign = 'left'; c.font = 'bold 26px Georgia'; c.fillText('ATTENDANCE AFTER', 28, 60); c.fillText('THE NINTH BELL', 28, 96)
      c.font = '21px Georgia'
      ;['1. NEVER ANSWER WHEN YOUR', '    ROLL NUMBER IS CALLED.', '2. NEVER ERASE THE BOARD', '    WHILE SHE IS WRI'].forEach((t, i) => c.fillText(t, 28, 160 + i * 44))
      // torn right under the cut-off line: a ragged edge with pale paper fibres, the board shows through below
      const r = rng(4), edge: [number, number][] = []; for (let x = 0; x <= w; x += 9) edge.push([x, 300 + r() * 22 + (x > w * .55 ? 6 : 0)])
      c.strokeStyle = 'rgba(250,244,226,.95)'; c.lineWidth = 5; c.beginPath(); edge.forEach(([x, y], i) => (i ? c.lineTo(x, y - 2) : c.moveTo(x, y - 2))); c.stroke()
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(0, h); edge.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(w, h); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'
    }} transparent />
    {[[-.58, .36], [-.08, .36], [.15, .14], [.57, .14]].map(([x, y]) => <mesh key={`${x}${y}`} position={[x, y, .02]}><sphereGeometry args={[.012, 8, 6]} /><meshStandardMaterial color="#b3302a" /></mesh>)}
  </group>
}

function Door9B() {
  const ref = useRef<THREE.Group>(null!)
  const open = useStore(s => s.entities.ep_door9b?.rotationY ?? 0)
  const period9 = useStore(visibleOf('ep_period9', false)), period10 = useStore(visibleOf('ep_period10', false))
  useFrame(() => { ref.current.rotation.y += (-open - ref.current.rotation.y) * .12 })
  const wood = periodMaterial('wood', '#54402f')
  return <group position={[1.8, 0, -7.55]}>
    <group ref={ref}>
      {/* leaf built around a real glass opening (z .30..80, y 1.32..1.78) so cameras can look through it */}
      <WoodBox position={[0, .66, .55]} size={[.05, 1.32, 1.08]} material={wood} />
      <WoodBox position={[0, 1.94, .55]} size={[.05, .32, 1.08]} material={wood} />
      <WoodBox position={[0, 1.55, .155]} size={[.05, .46, .29]} material={wood} />
      <WoodBox position={[0, 1.55, .945]} size={[.05, .46, .29]} material={wood} />
      <mesh position={[0, 1.55, .55]} rotation-y={Math.PI / 2}><planeGeometry args={[.5, .46]} /><meshStandardMaterial color="#a9b7b7" transparent opacity={.12} roughness={.05} depthWrite={false} /></mesh>
      <Card position={[-.03, .98, .55]} rotation={[0, -Math.PI / 2, 0]} size={[.34, .44]} w={340} h={440} draw={(c, w, h) => {
        paperGrain(c, w, h, '#f3efe4', 21); c.fillStyle = '#1f2a3a'; c.font = 'bold 28px Georgia'; c.textAlign = 'center'; c.fillText('TIMETABLE · 9B', w / 2, 40)
        c.textAlign = 'left'; c.font = '20px Georgia'
        ;['1  English', '2  Maths', '3  Hindi', '4  Science', '5  Social', '6  Maths', '7  Drawing', '8  Games'].forEach((t, i) => c.fillText('PERIOD ' + t, 30, 86 + i * 38))
      }} />
      <Card position={[-.034, .7, .55]} rotation={[0, -Math.PI / 2, 0]} size={[.34, .05]} w={340} h={50} visible={period9} draw={(c, w, h) => {
        c.fillStyle = '#f3efe4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f2a3a'; c.font = 'bold 22px Georgia'; c.fillText('PERIOD 9   STAY', 30, 34)
      }} />
      <Card position={[-.035, .7, .55]} rotation={[0, -Math.PI / 2, 0]} size={[.34, .05]} w={340} h={50} visible={period10} draw={(c, w, h) => {
        c.fillStyle = '#f3efe4'; c.fillRect(0, 0, w, h); c.fillStyle = '#7b1f1f'; c.font = 'bold 22px Georgia'; c.fillText('PERIOD 10   STAY', 30, 34)
      }} />
      <mesh position={[-.05, 1.0, .98]}><sphereGeometry args={[.035, 10, 8]} /><meshStandardMaterial color="#8a7550" metalness={.7} roughness={.35} /></mesh>
    </group>
  </group>
}

let grilleTex: THREE.Texture | undefined
/** A 90s dynamic mic: ball grille (mesh texture), black body, chrome collar, stand clip. Origin = the clip; the head points +y. */
function MicHead() {
  const grille = grilleTex ??= canvasTex(64, 64, c => { c.fillStyle = '#5c5f63'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#2b2d30'; c.lineWidth = 2; for (let i = 0; i < 64; i += 5) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.moveTo(0, i); c.lineTo(64, i); c.stroke() } })
  return <group>
    <mesh position={[0, -.01, 0]}><boxGeometry args={[.03, .03, .03]} /><meshStandardMaterial color="#1a1a1c" roughness={.5} /></mesh>
    <mesh position={[0, .055, 0]}><cylinderGeometry args={[.017, .012, .1, 16]} /><meshStandardMaterial color="#141416" metalness={.3} roughness={.45} /></mesh>
    <mesh position={[0, .108, 0]}><cylinderGeometry args={[.02, .018, .012, 16]} /><meshStandardMaterial color="#b9bcc0" metalness={.95} roughness={.2} /></mesh>
    <mesh position={[0, .14, 0]}><sphereGeometry args={[.026, 18, 14]} /><meshStandardMaterial map={grille} metalness={.8} roughness={.35} /></mesh>
  </group>
}

/** A school handbell in one piece: knob, wooden handle, brass collar and dome, clapper. Origin = the grip (mid-handle); the dome hangs along −y. */
function HandBell({ brass = '#a8823f', shine = .3 }: { brass?: string; shine?: number }) {
  const wood = <meshStandardMaterial color="#3a2a1c" roughness={.7} />, metal = <meshStandardMaterial color={brass} metalness={.9} roughness={shine} side={THREE.DoubleSide} />
  return <group>
    <mesh position={[0, .07, 0]}>{<sphereGeometry args={[.028, 12, 10]} />}{wood}</mesh>
    <mesh><cylinderGeometry args={[.016, .02, .13, 12]} />{wood}</mesh>
    <mesh position={[0, -.075, 0]}><cylinderGeometry args={[.015, .015, .022, 12]} />{metal}</mesh>
    <mesh position={[0, -.084, 0]} rotation-x={Math.PI}><latheGeometry args={[[[.014, 0], [.022, .02], [.034, .045], [.05, .07], [.064, .09], [.069, .1]].map(([r, y]) => new THREE.Vector2(r, y)), 20]} />{metal}</mesh>
    <mesh position={[0, -.168, 0]}><sphereGeometry args={[.015, 8, 6]} /><meshStandardMaterial color="#6b5a3a" metalness={.6} roughness={.4} /></mesh>
  </group>
}

function Bells() {
  const hook = useStore(visibleOf('ep_handbell'))
  const y94 = useStore(visibleOf('ep_1994', false))
  const ring = useStore(s => s.entities.ep_bell?.anim === 'ring')
  const dome = useRef<THREE.Mesh>(null!)
  useFrame(() => { dome.current.position.y = 2.62 + (ring ? Math.sin(clock.t * 90) * .003 : 0) })
  return <group>
    <mesh ref={dome} position={[1.74, 2.62, -7]} rotation-z={Math.PI / 2}><sphereGeometry args={[.11, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#8d2a22" metalness={.4} roughness={.4} /></mesh>
    <Card position={[1.78, 2.38, -7]} rotation={[0, -Math.PI / 2, 0]} size={[.7, .18]} w={420} h={108} draw={(c, w, h) => { c.fillStyle = '#25402f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f1e8c8'; c.font = 'bold 64px Georgia'; c.textAlign = 'center'; c.fillText('CLASS 9B', w / 2, 78) }} />
    <WoodBox position={[1.78, 1.86, -6.2]} size={[.06, .05, .05]} material={periodMaterial('metal', '#5a5448')} />
    <group position={[1.7, 1.765, -6.2]} visible={hook}><HandBell brass={y94 ? '#d8aa48' : '#a8823f'} shine={y94 ? .12 : .3} /></group>
  </group>
}

function Fans() {
  const spinning = useStore(visibleOf('ep_fans'))
  const a = useRef<THREE.Group>(null!), b = useRef<THREE.Group>(null!), c = useRef<THREE.Group>(null!), d = useRef<THREE.Group>(null!), speed = useRef(1)
  useFrame((_, dt) => {
    speed.current += ((spinning ? 1 : 0) - speed.current) * Math.min(1, dt * .8)
    for (const r of [a, b, c, d]) r.current.rotation.y += dt * 9 * speed.current
  })
  return <>{[[0, -3.5, a], [0, -10.5, b], [4.6, -5.6, c], [7.4, -2.6, d]].map(([x, z, ref]) => <group key={z as number} ref={ref as React.RefObject<THREE.Group>} position={[x as number, 3.1, z as number]}>
    <Model id="ceiling_fan" x={0} y={-.5} z={0} height={.5} rotation={0} />
  </group>)}</>
}

const phoneScale = new THREE.Vector3()
/** The phone in a hand (screen toward the holder's face) or at a cue position. */
function PhoneMount({ hold, visible, position, rotationY, children }: { id: string; hold?: string; visible: boolean; position?: Vec3; rotationY?: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null!), scene = useThree(s => s.scene)
  useFrame(() => {
    const node = hold ? scene.getObjectByName(`${hold}:anchor:left-hand`) : undefined
    ref.current.visible = visible && (!node || shown(node))
    if (node) {
      node.updateWorldMatrix(true, false); node.matrixWorld.decompose(ref.current.position, ref.current.quaternion, phoneScale)
      ref.current.translateY(-.06); ref.current.translateZ(.022); ref.current.rotateZ(Math.PI)  // hand +z faces the holder when the forearm is up (anim 'phone')
    } else { ref.current.position.set(...(position ?? [-.62, 1.22, -5.35])); ref.current.rotation.set(-.25, rotationY ?? .5, .03) }
  })
  return <group ref={ref}>{children}</group>
}

/** Your phone. ep_phone anim picks the screen ('252' default, '252pm', '259', 'call' = 1% calling ❤, 'dead' = 0%); ep_chat shows the chat.
 * A cue position/rotationY moves it (default: in your hand in the corridor). ep_phone_desk: her phone ringing on her desk. */
function Phone() {
  const st = useStore(s => s.entities.ep_phone), showChat = useStore(visibleOf('ep_chat', false)), desk = useStore(visibleOf('ep_phone_desk', false))
  const screen = (draw: (c: CanvasRenderingContext2D) => void) => canvasTex(300, 600, c => { c.fillStyle = '#0f1820'; c.fillRect(0, 0, 300, 600); c.fillStyle = '#e8ecef'; c.textAlign = 'center'; draw(c) })
  const tex = useMemo(() => ({
    252: screen(c => { c.font = '200 96px system-ui'; c.fillText('2:52', 150, 220); c.font = '24px system-ui'; c.fillText('Last day 🎉', 150, 270); c.fillStyle = '#d6463c'; c.font = 'bold 30px system-ui'; c.fillText('2%  Battery low', 150, 520) }),
    '252pm': screen(c => { c.font = '200 84px system-ui'; c.fillText('2:52', 150, 220); c.font = '30px system-ui'; c.fillText('PM', 150, 262); c.font = '22px system-ui'; c.fillText('Last day 🎉', 150, 300) }),
    259: screen(c => { c.font = '200 84px system-ui'; c.fillText('2:59', 150, 220); c.font = '30px system-ui'; c.fillText('PM', 150, 262) }),
    call: screen(c => { c.font = '80px system-ui'; c.fillText('❤', 150, 220); c.font = '26px system-ui'; c.fillText('calling…', 150, 290); c.fillStyle = '#d6463c'; c.font = 'bold 34px system-ui'; c.fillText('1%', 150, 520); c.fillStyle = '#3cb35a'; c.beginPath(); c.arc(150, 420, 30, 0, Math.PI * 2); c.fill() }),
    dead: screen(c => { c.fillStyle = '#d6463c'; c.font = 'bold 60px system-ui'; c.fillText('0%', 150, 300); c.strokeStyle = '#d6463c'; c.lineWidth = 6; c.strokeRect(95, 340, 110, 50) }),
    chat: canvasTex(300, 600, c => {
      c.fillStyle = '#ece5dd'; c.fillRect(0, 0, 300, 600); c.fillStyle = '#075e54'; c.fillRect(0, 0, 300, 70)
      c.fillStyle = '#fff'; c.font = 'bold 22px system-ui'; c.fillText('9B boys', 20, 44)
      c.fillStyle = '#fff'; c.fillRect(18, 300, 230, 96); c.fillStyle = '#111'; c.font = '26px system-ui'; c.fillText('we left 😂', 34, 340); c.fillText('good luck bro', 34, 378)
    }),
    ring: screen(c => { c.font = '80px system-ui'; c.fillText('📞', 150, 240); c.font = '26px system-ui'; c.fillText('incoming', 150, 300) }),
  }), [])  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(tex).forEach(t => t.dispose()), [tex])
  const show = !!st?.visible || showChat
  const map = showChat ? tex.chat : tex[(st?.anim ?? '252') as keyof typeof tex] ?? tex[252]
  // ponytail: procedural handset (Poly Haven has no phone) — swap for a CC0 GLB if one turns up
  const body = (m: THREE.Texture) => <>
    <RoundedBox args={[.072, .152, .0085]} radius={.0042} smoothness={4} castShadow><meshStandardMaterial color="#1d1f23" metalness={.75} roughness={.28} /></RoundedBox>
    <mesh position={[0, 0, .0044]}><planeGeometry args={[.066, .144]} /><meshBasicMaterial map={m} toneMapped={false} /></mesh>
    <mesh position={[-.02, .056, -.0048]}><boxGeometry args={[.022, .03, .002]} /><meshStandardMaterial color="#2b2d31" metalness={.6} roughness={.35} /></mesh>
  </>
  // no cue position: it's in your hand (`hold` defaults to ep_you); a position puts it on a desk or in mid-shot
  const held = st?.hold ?? (st?.position ? undefined : 'ep_you')
  return <>
    <PhoneMount id="ep_phone" hold={held} visible={show} position={st?.position} rotationY={st?.rotationY}>{body(map)}</PhoneMount>
    <group position={[CRUSH_SEAT[0] - .18, .746, CRUSH_SEAT[1] - .05]} rotation={[-Math.PI / 2, 0, .4]} visible={desk}>{body(tex.ring)}</group>
  </>
}

function Yard({ day }: { day: boolean }) {
  const shut = useStore(visibleOf('ep_gate'))
  const sky = useMemo(() => new THREE.MeshBasicMaterial({ color: '#d7dde0', toneMapped: false, side: THREE.BackSide, fog: false }), [])  // fog would paint the dome flat
  const dayGradient = useMemo(() => canvasTex(4, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5f86b0'); g.addColorStop(.42, '#93b2cc'); g.addColorStop(.5, '#cfd3cc'); g.addColorStop(1, '#b9b2a0'); c.fillStyle = g; c.fillRect(0, 0, 4, 256) }), [])
  useEffect(() => { sky.color.set(day ? '#ffffff' : '#080d16'); sky.map = day ? dayGradient : null; sky.needsUpdate = true }, [day, sky, dayGradient])
  return <group>
    <mesh material={sky}><sphereGeometry args={[160, 24, 16]} /></mesh>
    <Slab position={[-14.1, YARD_Y - .05, -9]} size={[24, .1, 40]} material={periodMaterial('dirt', '#a39272')} tile={2.5} />
    <Slab position={[-2.07, YARD_Y / 2 - .06, -9]} size={[.3, -YARD_Y - .12, 30]} material={periodMaterial('brick', '#c4b8a2')} tile={1.6} />
    <group position={[-16, YARD_Y, -8]}>
      {[-1, 1].map(s => <Slab key={s} position={[0, 1.6, s * 1.76]} size={[.5, 3.2, .5]} material={periodMaterial('brick', '#b8ab96')} tile={1} />)}
      <group visible={shut}><Model id="iron_gate" x={0} y={0} z={0} height={2.9} rotation={Math.PI / 2} /></group>
      {shut && Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[.14, 1.0 + Math.sin(i * .7) * .08, -.25 + i * .055]} rotation-x={i % 2 ? .6 : 0}><torusGeometry args={[.03, .008, 6, 12]} /><meshStandardMaterial color="#6e6857" metalness={.8} roughness={.4} /></mesh>)}
      <WoodBox position={[0, 3.4, 0]} size={[.06, .78, 4.8]} material={periodMaterial('metal', '#2c3a2e')} />
      {[-1, 1].map(k => <mesh key={k} position={[0, 3.3, k * 1.76]}><cylinderGeometry args={[.035, .035, .4, 8]} /><meshStandardMaterial color="#2a2a28" metalness={.7} roughness={.45} /></mesh>)}
      <Card position={[.035, 3.4, 0]} rotation={[0, Math.PI / 2, 0]} size={[4.7, .7]} w={1880} h={280} draw={gateSign} />
      <Card position={[-.035, 3.4, 0]} rotation={[0, -Math.PI / 2, 0]} size={[4.7, .7]} w={1880} h={280} draw={gateSign} />
    </group>
    <FlickeringLight id="gate_sodium" kind="point" color="#ffae5c" intensity={day ? 0 : 44} position={[-14.5, YARD_Y + 4.4, -5.6]} distance={18} bulb="tube" glow={.8} seed={41} />
  </group>
}

/** 30 seats, 5 columns × 6 rows, desks facing the board (-z). Your crush's is row 3 by the window; the rest seat ep_s1..29. */
export const CRUSH_SEAT: [number, number] = [8.5, -4.7]
export const SEATS: [number, number][] = [3.3, 4.6, 5.9, 7.2, 8.5].flatMap(x => [-6.9, -5.8, -4.7, -3.6, -2.5, -1.4].map((z): [number, number] => [x, z]))
  .filter(([x, z]) => x !== CRUSH_SEAT[0] || z !== CRUSH_SEAT[1])
/** Where a seated actor goes for desk (x, z): on the chair behind it, facing the board. */
export const seated = ([x, z]: [number, number]): [number, number, number] => [x, 0, z + .5]

const BOARD = { x: 5.6, y: 1.65, z: -8.335, w: 3.6, h: 1.3 }
const OLD_STAYS = [3, 7, 9, 12, 14, 15, 18, 19, 22, 24, 26, 27, 29, 30, 31, 33, 34, 36, 37, 38, 40, 41]
const chalk = (c: CanvasRenderingContext2D, size: number, color = 'rgba(238,238,228,.92)') => { c.fillStyle = color; c.font = `${size}px "Comic Sans MS", "Chalkboard SE", cursive`; c.textAlign = 'center'; c.textBaseline = 'middle' }
const STAYS_U = [.6, .7], NEW_U = .86, ROW = (i: number) => 150 + i * 30

function Board() {
  const [columns, two, twentyThree, wipe, circle, four, stays41, final] = ['ep_columns', 'ep_chalk2', 'ep_chalk23', 'ep_wipe', 'ep_circle41', 'ep_chalk4', 'ep_stays41', 'ep_board_final'].map(id => useStore(visibleOf(id, false)))  // eslint-disable-line react-hooks/rules-of-hooks
  const W = 1440, H = 520, layer = (z: number) => BOARD.z + .001 + z * .001
  return <group>
    <WoodBox position={[BOARD.x, BOARD.y, -8.37]} size={[BOARD.w + .1, BOARD.h + .1, .06]} material={periodMaterial('wood', '#4b3828')} />
    <Card position={[BOARD.x, BOARD.y, layer(0)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => {
      c.fillStyle = '#1f3a30'; c.fillRect(0, 0, W, H); const r = rng(31)
      for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(230,240,230,${r() * .05})`; c.fillRect(r() * W, r() * H, 2 + r() * 30, 1 + r() * 2) }
      chalk(c, 40); c.textAlign = 'left'; c.fillText('31 · 3 · last day', 40, 50)
    }} />
    <Card visible={columns} position={[BOARD.x, BOARD.y, layer(1)]} size={[BOARD.w, BOARD.h]} w={W} h={H} glow={false} draw={c => {
      chalk(c, 52); c.fillText('PRESENT', W * .3, 90); c.fillText('STAYS', W * .72, 90)
      c.fillRect(W * .5, 60, 4, H - 90); c.fillRect(W * .16, 118, W * .78, 3)
      chalk(c, 30, 'rgba(214,196,120,.82)')  // old chalk, yellow with age
      OLD_STAYS.forEach((n, i) => c.fillText(String(n), W * STAYS_U[Math.floor(i / 11)], ROW(i % 11 + 1)))
    }} transparent />
    <Card visible={two && !twentyThree} position={[BOARD.x, BOARD.y, layer(2)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => { chalk(c, 62); c.fillText('2', W * NEW_U - 16, ROW(1) + 6) }} transparent />
    <Card visible={twentyThree} position={[BOARD.x, BOARD.y, layer(2)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => { chalk(c, 62); c.fillText('23', W * NEW_U, ROW(1) + 6) }} transparent />
    <Card visible={wipe} position={[BOARD.x, BOARD.y, layer(3)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => {
      const x0 = W * .76, x1 = W * .99, y0 = 150, y1 = 470, r = rng(7)
      c.fillStyle = '#21402f'; c.fillRect(x0, y0, x1 - x0, y1 - y0)  // one hard swipe: board scrubbed darker, dust left in streaks
      for (let i = 0; i < 900; i++) { const y = y0 + r() * (y1 - y0); c.fillStyle = `rgba(225,232,222,${.05 + r() * .12})`; c.fillRect(x0 + r() * 30, y, (x1 - x0) * (.4 + r() * .6), 1 + r() * 3) }
      chalk(c, 34, 'rgba(226,222,200,.85)')  // older writing that was underneath
      ;['PERIOD 9', 'ENDS WHEN', 'THE REGISTER', 'IS CLOSED.'].forEach((t, i) => c.fillText(t, (x0 + x1) / 2, 236 + i * 52))
    }} transparent />
    <Card visible={circle} position={[BOARD.x, BOARD.y, layer(4)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => {
      c.strokeStyle = 'rgba(244,244,236,.95)'; c.lineWidth = 7; c.beginPath(); c.ellipse(W * STAYS_U[1], ROW(11), 50, 30, -.1, 0, Math.PI * 2.1); c.stroke()
    }} transparent />
    <Card visible={four || stays41} position={[BOARD.x, BOARD.y, layer(5)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => { chalk(c, 62); c.fillText(stays41 ? '41' : '4', W * NEW_U + (stays41 ? 0 : -16), ROW(2) + 6) }} transparent />
    <Card visible={final} position={[BOARD.x, BOARD.y, layer(6)]} size={[BOARD.w, BOARD.h]} w={W} h={H} draw={c => {
      chalk(c, 52); c.fillText('PRESENT', W * .5, 90); c.fillRect(W * .38, 118, W * .24, 3)
      chalk(c, 64, 'rgba(250,250,244,.97)'); c.fillText('41', W * .5, ROW(2) + 6)
    }} transparent />
    <WoodBox position={[BOARD.x, BOARD.y - .7, -8.3]} size={[BOARD.w, .03, .08]} material={periodMaterial('wood', '#4b3828')} />
  </group>
}

/** A cue-movable prop: position / rotationY / visible from its entity id (same glide rules as actors). */
const handScale = new THREE.Vector3()
const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent))
/** A cue-movable prop: position / rotationY / visible from its entity id (same glide rules as actors).
 * `hold: '<actor>'` puts it in that actor's acting hand (the +x arm that gestures): `grip` / `gripRot` place it in the palm. */
function Held({ id, children, grip = [0, -.03, .02], gripRot = [0, 0, 0] }: { id: string; children: React.ReactNode; grip?: [number, number, number]; gripRot?: [number, number, number] }) {
  const { state, root, update } = useGlide(id, [0, -10, 0])
  const scene = useThree(s => s.scene)
  const swing = useRef<THREE.Group>(null!), hand = useRef<{ name: string; node?: THREE.Object3D }>({ name: '' })
  useFrame(() => {
    const name = state?.hold ? `${state.hold}:anchor:left-hand` : ''
    if (hand.current.name !== name) hand.current = { name, node: name ? scene.getObjectByName(name) : undefined }
    const node = hand.current.node
    root.current.visible = !!state?.visible && (!node || shown(node))  // a hidden holder hides what it holds
    if (node) {
      node.updateWorldMatrix(true, false); node.matrixWorld.decompose(root.current.position, root.current.quaternion, handScale)
      swing.current.position.set(...grip); swing.current.rotation.set(...gripRot)
    } else { root.current.rotation.x = root.current.rotation.z = 0; update(); swing.current.position.set(0, 0, 0); swing.current.rotation.set(0, 0, state?.anim === 'ring' ? Math.sin(clock.t * 13) * .7 : 0) }
  })
  return <group ref={root}><group ref={swing}>{children}</group></group>
}
const dusterParts = (wood: THREE.Material) => <>
  <WoodBox position={[0, .02, 0]} size={[.14, .035, .055]} material={wood} />
  <mesh position={[0, -.004, 0]}><boxGeometry args={[.135, .018, .05]} /><meshStandardMaterial color="#d9d4c4" roughness={1} /></mesh>
</>
function Register({ open }: { open: boolean }) {
  return open ? <group>
    {[-1, 1].map(s => <mesh key={s} position={[s * .115, 0, 0]} rotation={[-Math.PI / 2, 0, s * .03]}><planeGeometry args={[.22, .3]} /><meshStandardMaterial color="#e6dcc0" roughness={.95} side={THREE.DoubleSide} /></mesh>)}
    <Card position={[.115, .002, 0]} rotation={[-Math.PI / 2, 0, 0]} size={[.2, .28]} w={200} h={280} draw={c => {
      paperGrain(c, 200, 280, '#e8dfc4', 77); c.strokeStyle = '#8c7a58'; for (let y = 40; y < 280; y += 12) { c.beginPath(); c.moveTo(6, y); c.lineTo(194, y); c.stroke() }
      c.fillStyle = '#3b3024'; c.font = '9px Georgia'; for (let i = 0; i < 19; i++) c.fillText(`${i + 15}.  ${'—'.repeat(3)}   P   P   A`, 10, 50 + i * 12)
      c.fillStyle = '#8a2a20'; c.fillRect(6, 50 + 8 * 12 - 9, 188, 11); c.fillStyle = '#fff'; c.fillText('23.', 10, 50 + 8 * 12)
    }} />
    <mesh position={[0, -.012, 0]}><boxGeometry args={[.46, .02, .31]} /><meshStandardMaterial color="#5a2b22" roughness={.8} /></mesh>
  </group> : <mesh><boxGeometry args={[.23, .045, .31]} /><meshStandardMaterial color="#5a2b22" roughness={.8} /></mesh>
}

let mote: THREE.Texture | undefined
/** A soft round mote; without it points render as hard squares. */
const moteTexture = () => mote ??= canvasTex(32, 32, c => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32) })
function Dust({ id, center, size, count, drift = 0, point = .012 }: { id: string; center: [number, number, number]; size: [number, number, number]; count: number; drift?: number; point?: number }) {
  const shown = useStore(visibleOf(id, false))
  const ref = useRef<THREE.Points>(null!)
  const geometry = useMemo(() => {
    const r = rng(count), p = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) { p[i * 3] = (r() - .5) * size[0]; p[i * 3 + 1] = (r() - .5) * size[1]; p[i * 3 + 2] = (r() - .5) * size[2] }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3))
  }, [count, ...size])  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(() => { if (drift) ref.current.position.set(center[0] + (clock.t * drift) % .6, center[1], center[2]) })
  return <points ref={ref} geometry={geometry} position={center} visible={shown}><pointsMaterial color="#e9e4d2" size={point * .6} map={moteTexture()} alphaTest={.05} transparent opacity={.75} depthWrite={false} /></points>
}

function ClassPhoto() {
  const [you, two, now] = ['ep_photo_you', 'ep_photo_two', 'ep_photo_2026'].map(id => useStore(visibleOf(id, false)))  // eslint-disable-line react-hooks/rules-of-hooks
  const draw = (fill: boolean, pair = false) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#c9b791'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a3c2c'; c.font = 'bold 36px Georgia'; c.textAlign = 'center'; c.fillText('CLASS 9B  ·  1994', w / 2, 52)
    if (pair) for (const x of [370, 450]) { c.fillStyle = '#8a6a4e'; c.beginPath(); c.ellipse(x, 390, 22, 28, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#1e1813'; c.beginPath(); c.ellipse(x, 374, 23, 14, 0, Math.PI, 0); c.fill(); c.fillStyle = '#e9e2cf'; c.fillRect(x - 30, 420, 60, 50) }
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
      const x = 90 + i * 80 + (row % 2) * 20, y = 150 + row * 120, blank = row === 1 && i === 4 && !fill
      c.fillStyle = blank ? '#d8cbaa' : row === 1 && i === 4 ? '#7d6248' : '#6d5a43'; c.beginPath(); c.ellipse(x, y, 22, 28, 0, 0, Math.PI * 2); c.fill()
      if (!blank) { c.fillStyle = '#2c241b'; c.beginPath(); c.ellipse(x, y - 16, 23, 14, 0, Math.PI, 0); c.fill() }
      c.fillStyle = '#7c6a51'; c.fillRect(x - 30, y + 30, 60, 50)
    }
  }
  return <group position={[1.92, 2.0, -5.4]} rotation-y={Math.PI / 2}>
    <group rotation-z={Math.PI / 2} scale={1.04}><Model id="picture_frame" x={0} y={-.42} z={0} height={.84} rotation={0} /></group>
    <Card position={[0, 0, .018]} size={[.82, .54]} w={820} h={540} visible={!you} draw={draw(false)} />
    <Card position={[0, 0, .019]} size={[.82, .54]} w={820} h={540} visible={you && !two && !now} draw={draw(true)} />
    <Card position={[0, 0, .02]} size={[.82, .54]} w={820} h={540} visible={two && !now} draw={draw(false, true)} />
    <Card position={[0, 0, .021]} size={[.82, .54]} w={820} h={540} visible={now} draw={(c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb8c9'); g.addColorStop(1, '#d9d2bf'); c.fillStyle = g; c.fillRect(0, 0, w, h)
      c.fillStyle = '#1f2f44'; c.font = 'bold 36px system-ui'; c.textAlign = 'center'; c.fillText('CLASS 9B  ·  2026', w / 2, 52); const r = rng(26)
      for (let row = 0; row < 2; row++) for (let i = 0; i < 8; i++) {
        const x = 110 + i * 82 + row * 30, y = 210 + row * 140
        c.fillStyle = ['#b08562', '#8d6648', '#c49a74', '#7a5640'][Math.floor(r() * 4)]; c.beginPath(); c.ellipse(x, y, 22, 28, 0, 0, Math.PI * 2); c.fill()
        c.fillStyle = '#17120e'; c.beginPath(); c.ellipse(x, y - 16, 23, 14, 0, Math.PI, 0); c.fill()
        c.fillStyle = row ? '#f1f1ee' : '#2f4f86'; c.fillRect(x - 30, y + 30, 60, 60)
      }
      c.fillStyle = 'rgba(120,124,122,.32)'; c.beginPath(); c.ellipse(w - 34, 230, 18, 24, 0, 0, Math.PI * 2); c.fill(); c.fillRect(w - 56, 258, 44, 200)  // grey sari, half out of frame
    }} />
  </group>
}

function Classroom() {
  const { wall, dado, floor, wood } = schoolMaterials()
  const [duster, register, shut] = ['ep_duster', 'ep_register', 'ep_register_shut'].map((id, i) => useStore(visibleOf(id, i < 2)))  // eslint-disable-line react-hooks/rules-of-hooks
  const all = useMemo(() => [...SEATS, CRUSH_SEAT], [])
  const deskModels = useMemo(() => all.map(([x, z]): ModelPlacement => ({ x, y: 0, z: z - .04, height: .74, rotation: Math.PI })), [all])
  const chairModels = useMemo(() => all.map(([x, z]): ModelPlacement => ({ x, y: 0, z: z + .5, height: .84, rotation: Math.PI })), [all])
  const windows = [-6.6, -4.2, -1.8]
  return <group>
    <Slab position={[5.86, -.06, -4.2]} size={[7.88, .12, 8.4]} material={floor} tile={1.2} />
    <Slab position={[5.86, 3.16, -4.2]} size={[7.88, .12, 8.4]} material={wall} tile={2.4} />
    <Wall position={[5.86, 1.6, -8.46]} size={[7.88, 3.2, .12]} wall={wall} dado={dado} />
    <Wall position={[5.86, 1.6, .06]} size={[7.88, 3.2, .12]} wall={wall} dado={dado} />
    {/* window wall (x 9.86): dado below the sills, piers between three windows, a band above */}
    <Slab position={[9.86, .5, -4.2]} size={[.12, 1, 8.64]} material={dado} />
    <Slab position={[9.86, 2.86, -4.2]} size={[.12, .68, 8.64]} material={wall} />
    {[-7.95, -5.4, -3.0, -.6].map((z, i) => <Slab key={z} position={[9.86, 1.76, z]} size={[.12, 1.52, i === 0 ? .9 : i === 3 ? .9 : .8]} material={wall} />)}
    {windows.map(z => <group key={z}>
      <mesh position={[9.86, 1.76, z]} rotation-y={-Math.PI / 2}><planeGeometry args={[1.6, 1.5]} /><meshStandardMaterial color="#9fb0b4" transparent opacity={.14} roughness={.1} metalness={.2} depthWrite={false} /></mesh>
      {[-.53, 0, .53].map(dz => <WoodBox key={dz} position={[9.82, 1.76, z + dz]} size={[.05, 1.5, .04]} material={wood} />)}
      <WoodBox position={[9.82, 1.76, z]} size={[.05, .04, 1.6]} material={wood} />
      <WoodBox position={[9.72, 1.0, z]} size={[.2, .05, 1.7]} material={wood} />
    </group>)}
    <Board />
    <Model id="school_desk" x={3.0} y={0} z={-7.95} height={.76} rotation={0} />
    <group position={[2.78, .772, -7.82]} rotation-y={.3} visible={duster}>{dusterParts(wood)}</group>
    <group position={[3.12, .772, -7.98]} visible={register && !shut}><Register open /></group>
    <group position={[3.12, .784, -7.98]} visible={shut}><Register open={false} /></group>
    <ModelInstances id="school_desk" placements={deskModels} />
    <ModelInstances id="school_chair" placements={chairModels} />
    <Model id="drawer_cabinet" x={9.3} y={0} z={-.34} height={1.8} rotation={Math.PI} />
    <Card position={[CRUSH_SEAT[0] + .05, .742, CRUSH_SEAT[1] - .1]} rotation={[-Math.PI / 2, 0, .2]} size={[.14, .09]} w={280} h={180} draw={(c, w, h) => {
      c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d3f6e'; c.fillRect(0, 0, w, 38); c.fillStyle = '#fff'; c.font = 'bold 22px system-ui'; c.fillText('GOVT. HIGH SCHOOL', 14, 27)
      c.fillStyle = '#7a8a99'; c.fillRect(14, 54, 70, 90); c.fillStyle = '#222'; c.font = 'bold 30px system-ui'; c.fillText('ROLL NO. 23', 100, 112)
    }} />
    <ClassPhoto />
    <Dust id="ep_dust" center={[5.2, 2.0, -5.0]} size={[1.0, 1.9, 1.0]} count={420} />
    <Held id="ep_bell_hand"><HandBell /></Held>
    <Held id="ep_note_you"><mesh><boxGeometry args={[.07, .05, .006]} /><meshStandardMaterial color="#ece6d4" roughness={.9} /></mesh></Held>
    <Held id="ep_note_crush"><mesh><boxGeometry args={[.07, .05, .006]} /><meshStandardMaterial color="#ece6d4" roughness={.9} /></mesh></Held>
    <Held id="ep_hand"><mesh scale={[1, .55, .38]}><sphereGeometry args={[.06, 16, 12]} /><meshStandardMaterial color="#8f6a4e" roughness={.6} /></mesh></Held>
    <Held id="ep_duster_hand">{dusterParts(wood)}</Held>
    <Held id="ep_chalk_hand"><mesh rotation-z={Math.PI / 2}><cylinderGeometry args={[.006, .006, .07, 8]} /><meshStandardMaterial color="#f2efe6" roughness={1} /></mesh></Held>
    <Held id="ep_register_hand"><Register open /></Held>
    <Held id="ep_register_shut_hand"><Register open={false} /></Held>
    <Dust id="ep_dust_door" center={[1.6, .07, -1.0]} size={[.36, .12, 1.0]} count={420} drift={.05} point={.02} />
    <mesh position={[1.8, .012, -1.0]} rotation-x={-Math.PI / 2} visible={useStore(visibleOf('ep_dust_door', false))}><planeGeometry args={[.08, 1.02]} /><meshBasicMaterial color="#f4ecd6" toneMapped={false} /></mesh>
    <Held id="ep_id41">
      <mesh position={[0, .16, -.012]}><torusGeometry args={[.09, .004, 4, 24, Math.PI]} /><meshStandardMaterial color="#1d3f6e" /></mesh>
      <Card position={[0, 0, 0]} size={[.09, .13]} w={180} h={260} draw={(c, w, h) => {
        c.fillStyle = '#efe9dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d3f6e'; c.fillRect(0, 0, w, 40); c.fillStyle = '#fff'; c.font = 'bold 15px system-ui'; c.textAlign = 'center'; c.fillText('GOVT. HIGH SCHOOL', w / 2, 26)
        c.fillStyle = '#8b98a5'; c.fillRect(45, 56, 90, 100); c.filter = 'blur(6px)'; c.fillStyle = '#333'; c.fillRect(30, 172, 120, 18); c.filter = 'none'
        c.fillStyle = '#111'; c.font = 'bold 26px system-ui'; c.fillText('ROLL NO. 41', w / 2, 232)
      }} />
    </Held>
  </group>
}

function OldClass() {
  return <>{SEATS.map((seat, i) => <Actor key={i} id={`ep_s${i + 1}`} tears={false} role={i % 2 ? 'girl' : 'boy'} look={OLD_LOOK} height={1.45} position={seated(seat)} rotationY={Math.PI} steps="footstep" />)}</>
}

/** The gate board: painted iron, a cream border, bolts, a little rust. */
const gateSign = (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = '#284034'; c.fillRect(0, 0, w, h); const r = rng(62)
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${120 + r() * 60},${60 + r() * 30},30,${r() * .18})`; c.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 6) }
  c.strokeStyle = '#e6dcc0'; c.lineWidth = 8; c.strokeRect(22, 22, w - 44, h - 44)
  c.fillStyle = '#8a8a84'; for (const [x, y] of [[44, 44], [w - 44, 44], [44, h - 44], [w - 44, h - 44]]) { c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill() }
  c.fillStyle = '#f0e6c8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 128px Georgia'; c.fillText('GOVT. HIGH SCHOOL', w / 2, h / 2 + 6)
}
const sign = (text: string, bg = '#25402f') => (c: CanvasRenderingContext2D, w: number, h: number) => {
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#f1e8c8'; c.textAlign = 'center'; c.textBaseline = 'middle'
  let size = Math.round(h * .62); do { c.font = `bold ${size}px Georgia`; size -= 2 } while (c.measureText(text).width > w * .9 && size > 8)  // long text shrinks, never crops
  c.fillText(text, w / 2, h / 2 + 2)
}

/** The back door's leaf (hinged at z -1.55, like the front door); rotationY opens it into the corridor. */
function BackDoor() {
  const ref = useRef<THREE.Group>(null!)
  const state = useStore(s => s.entities.ep_backdoor)
  useFrame(() => { ref.current.rotation.y += (-(state?.rotationY ?? 0) - ref.current.rotation.y) * .12 })
  const wood = periodMaterial('wood', '#54402f')
  return <group position={[1.8, 0, -1.55]} visible={!!state?.visible}>
    <group ref={ref}>
      <WoodBox position={[0, 1.07, .55]} size={[.05, 2.14, 1.08]} material={wood} />
      <mesh position={[-.05, 1.0, .98]}><sphereGeometry args={[.035, 10, 8]} /><meshStandardMaterial color="#8a7550" metalness={.7} roughness={.35} /></mesh>
    </group>
  </group>
}

/** Stairs down beyond the corridor's +z end; every landing sign says 1ST FLOOR. */
/** Feet on the stair treads (two straight flights of 10 × 16 cm, 28 cm going); elsewhere the cue's height stands. */
export function stairFloor(x: number, z: number) {
  if (Math.abs(x) > .9 || z < 6.0 || z > 13.75) return undefined
  const flight = (z0: number, y0: number) => y0 - Math.min(10, Math.floor((z - z0) / .28) + 1) * .16
  return z < 6.12 ? 0 : z < 8.92 ? flight(6.12, 0) : z < 9.92 ? -1.6 : z < 12.72 ? flight(9.92, -1.6) : -3.2
}

function Stairwell() {
  const { wall, dado, floor, wood } = schoolMaterials()
  const ground = useStore(visibleOf('ep_ground', false)), scratch = useStore(visibleOf('ep_scratch', false))
  const door = useStore(s => s.entities.ep_stairdoor?.rotationY ?? 0), leaf = useRef<THREE.Group>(null!)
  useFrame(() => { leaf.current.rotation.y += (door - leaf.current.rotation.y) * .15 })
  const steps = (z0: number, y0: number, n: number) => Array.from({ length: n }, (_, i) => <Slab key={`${z0}${i}`} position={[0, y0 - (i + 1) * .16 + .08 - .06, z0 + i * .28 + .14]} size={[1.8, .16 + .12, .28]} material={floor} tile={1.2} />)
  return <group>
    {steps(6.12, 0, 10)}
    <Slab position={[0, -1.66, 9.42]} size={[1.8, .12, 1.0]} material={floor} tile={1.2} />
    {steps(9.92, -1.6, 10)}
    <Slab position={[0, -3.26, 13.22]} size={[1.8, .12, 1.0]} material={floor} tile={1.2} />
    {[-1, 1].map(s => <Wall key={s} position={[s * .96, -.4, 9.9]} size={[.12, 6.4, 7.6]} wall={wall} dado={dado} dadoTop={.01} />)}
    {/* the bottom: a door out to the assembly ground (x -.55..55, up to y -1.1) */}
    {[-1, 1].map(s => <Slab key={s} position={[s * .725, -.4, 13.78]} size={[.35, 6.4, .12]} material={wall} />)}
    <Slab position={[0, .85, 13.78]} size={[1.1, 3.9, .12]} material={wall} />
    <group ref={leaf} position={[-.55, -3.2, 13.8]}><WoodBox position={[.55, 1.05, 0]} size={[1.08, 2.1, .05]} material={wood} /><mesh position={[.98, 1.0, -.05]}><sphereGeometry args={[.035, 10, 8]} /><meshStandardMaterial color="#8a7550" metalness={.7} roughness={.35} /></mesh></group>
    <Card visible={scratch} position={[-.895, -.4, 9.42]} rotation={[0, Math.PI / 2, 0]} size={[.7, .42]} w={700} h={420} transparent draw={(c, w) => {
      c.strokeStyle = 'rgba(245,240,226,.82)'; c.fillStyle = 'rgba(245,240,226,.82)'; c.font = '44px "Chalkboard SE", "Comic Sans MS", cursive'; c.textAlign = 'center'
      ;['COUNT THE LANDINGS', 'OUT LOUD.', 'LOSE COUNT AND', 'YOU START AT 9B.'].forEach((t, i) => { c.save(); c.translate(w / 2, 80 + i * 92); c.rotate((i % 2 ? .02 : -.025)); c.fillText(t, 0, 0); c.restore() })
    }} />
    <Slab position={[0, 3.16, 9.9]} size={[1.92, .12, 7.6]} material={wall} tile={2.4} />
    <Card position={[0, 2.2, 9.42]} rotation={[0, Math.PI, 0]} size={[1.1, .26]} w={440} h={104} draw={sign('1ST FLOOR')} />
    <Card visible={!ground} position={[0, .6, 13.22]} rotation={[0, Math.PI, 0]} size={[1.1, .26]} w={440} h={104} draw={sign('1ST FLOOR')} />
    <Card visible={ground} position={[0, .6, 13.21]} rotation={[0, Math.PI, 0]} size={[1.3, .26]} w={520} h={104} draw={sign('GROUND FLOOR')} />
    <FlickeringLight id="stair_tube" kind="point" color="#dfe9e6" intensity={11} position={[0, 1.6, 10.6]} distance={7} bulb="tube" glow={.6} seed={13} />
    <FlickeringLight id="stair_tube_2" kind="point" color="#dfe9e6" intensity={10} position={[0, -.6, 12.6]} distance={6} bulb="tube" glow={.5} seed={15} />
  </group>
}

/** The 1994 corridor: no windows, every door 9B, a corridor that keeps going; the lit staff room at z -13. */
function Corridor1994() {
  const on = useStore(visibleOf('ep_1994', false))
  const { wall, floor, wood } = schoolMaterials()
  const fresh = useMemo(() => { const m = periodMaterial('dado_paint', '#2d7d57').clone(); m.roughness = .3; return m }, [])
  if (!on) return null
  const doors = [-19, -25, -31, -37, -43, -49]
  return <group>
    {/* paint over the windows, fresh dado */}
    <Slab position={[-1.79, 1.78, -9]} size={[.02, 1.56, 30]} material={wall} />
    <Slab position={[-1.79, .5, -9]} size={[.02, 1, 30]} material={fresh} />
    <Slab position={[1.79, .55, -3.75]} size={[.02, 1.1, 1.3]} material={fresh} />
    {[-1, -7, -13, ...doors].map(z => <Card key={z} position={[1.78, 2.38, z]} rotation={[0, -Math.PI / 2, 0]} size={[.7, .18]} w={420} h={108} draw={sign('CLASS 9B')} />)}
    {/* the corridor beyond its old end wall: same bays, repeating into the fog */}
    <Slab position={[0, -.06, -39]} size={[3.6, .12, 30]} material={floor} tile={1.2} />
    <Slab position={[0, 3.16, -39]} size={[3.84, .12, 30]} material={wall} tile={2.4} />
    <Wall position={[-1.86, 1.6, -39]} size={[.12, 3.2, 30]} wall={wall} dado={fresh} />
    {doors.map((z, i) => <group key={z}>
      <Wall position={[1.86, 1.6, z + 3]} size={[.12, 3.2, 4.8]} wall={wall} dado={fresh} />
      <Slab position={[1.86, 2.67, z]} size={[.12, 1.06, 1.2]} material={wall} />
      <WoodBox position={[1.82, 1.07, z]} size={[.05, 2.14, 1.08]} material={wood} />
      {i % 2 === 0 && <Model id="tube_fixture" x={0} y={3.065} z={z} height={.035} rotation={Math.PI / 2} />}
    </group>)}
    <Slab position={[1.86, 1.6, -51.5]} size={[.12, 3.2, 5]} material={wall} />
    {[-22, -34, -46].map(z => <mesh key={z} position={[0, 3.03, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[.02, .02, .62, 8]} /><meshBasicMaterial color="#e4ece9" toneMapped={false} /></mesh>)}
    {/* March 1994 calendar between the back door and the notice board */}
    <Card position={[1.79, 1.72, -2.5]} rotation={[0, -Math.PI / 2, 0]} size={[.34, .5]} w={340} h={500} draw={(c, w, h) => {
      paperGrain(c, w, h, '#f4efe2', 94); c.fillStyle = '#9b2a1f'; c.fillRect(0, 0, w, 120); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 44px Georgia'; c.fillText('MARCH', w / 2, 58); c.font = 'bold 34px Georgia'; c.fillText('1994', w / 2, 102)
      c.fillStyle = '#2a2420'; c.font = '20px Georgia'; for (let d = 1; d <= 31; d++) { const k = d + 1, x = 30 + (k % 7) * 44, y = 170 + Math.floor(k / 7) * 54; c.fillStyle = d === 31 ? '#9b2a1f' : '#2a2420'; c.fillText(String(d), x + 10, y) }
    }} />
    <StaffRoom />
  </group>
}

/** BEST TEACHER · 1993: a kind face in a grey sari (the staff-room photo; the office copy is smudged). */
function bestTeacher(c: CanvasRenderingContext2D, w: number, h: number) {
        c.fillStyle = '#b7ad97'; c.fillRect(0, 0, w, h)
        c.fillStyle = '#8f8f8c'; c.beginPath(); c.moveTo(60, h); c.quadraticCurveTo(w / 2, 250, w - 60, h); c.fill()  // grey sari
        c.fillStyle = '#7c7c79'; c.beginPath(); c.moveTo(w - 150, 300); c.lineTo(w - 70, h); c.lineTo(w - 120, h); c.closePath(); c.fill()
        c.fillStyle = '#9a7558'; c.beginPath(); c.ellipse(w / 2, 220, 70, 88, 0, 0, Math.PI * 2); c.fill()
        c.fillStyle = '#1d1712'; c.beginPath(); c.ellipse(w / 2, 168, 76, 48, 0, Math.PI, 0); c.fill(); c.beginPath(); c.arc(w / 2, 120, 26, 0, Math.PI * 2); c.fill()
        c.fillStyle = '#2a2018'; [-26, 26].forEach(d => { c.beginPath(); c.ellipse(w / 2 + d, 214, 9, 6, 0, 0, Math.PI * 2); c.fill() })
        c.strokeStyle = '#5d3a2c'; c.lineWidth = 4; c.beginPath(); c.arc(w / 2, 248, 26, .2, Math.PI - .2); c.stroke()
        c.fillStyle = '#9b2a1f'; c.beginPath(); c.arc(w / 2, 182, 5, 0, Math.PI * 2); c.fill()
        c.fillStyle = '#efe6cf'; c.fillRect(0, h - 70, w, 70); c.fillStyle = '#2f2820'; c.font = 'bold 30px Georgia'; c.textAlign = 'center'; c.fillText('BEST TEACHER · 1993', w / 2, h - 26)
      }
/** One duster stroke of chalk dust across a face. */
function smudge(c: CanvasRenderingContext2D, cx: number, cy: number, scale = 1) {
  const r = rng(77)
  c.save(); c.translate(cx, cy); c.rotate(-.32); c.scale(scale, scale)
  for (let i = 0; i < 900; i++) { const y = (r() - .5) * 70; c.fillStyle = `rgba(226,224,214,${.06 + r() * .22})`; c.fillRect(-130 + r() * 30, y, 120 + r() * 160, 1 + r() * 3) }
  c.restore()
}

function StaffRoom() {
  const { wall, dado, floor, wood } = schoolMaterials()
  return <group>
    <Slab position={[4.4, -.06, -13]} size={[4.96, .12, 5]} material={floor} tile={1.2} />
    <Slab position={[4.4, 3.16, -13]} size={[4.96, .12, 5]} material={wall} tile={2.4} />
    <Wall position={[6.94, 1.6, -13]} size={[.12, 3.2, 5]} wall={wall} dado={dado} />
    {[-15.56, -10.44].map(z => <Wall key={z} position={[4.4, 1.6, z]} size={[4.96, 3.2, .12]} wall={wall} dado={dado} />)}
    <group position={[1.8, 0, -13.55]} rotation-y={-.9}><WoodBox position={[0, 1.07, .55]} size={[.05, 2.14, 1.08]} material={wood} /></group>
    <Model id="school_desk" x={4.6} y={0} z={-13.6} height={.76} rotation={0} />
    <WoodBox position={[6.7, 1.45, -12.2]} size={[.3, .04, 1.2]} material={wood} />
    <Model id="radio" x={6.66} y={1.47} z={-12.3} height={.2} rotation={-Math.PI / 2} />
    <Model id="bookshelf" x={6.6} y={0} z={-14.8} height={1.9} rotation={-Math.PI / 2} />
    {/* BEST TEACHER · 1993: a kind face, grey sari */}
    <group position={[6.87, 2.0, -13.4]} rotation-y={-Math.PI / 2}>
      <Model id="picture_frame" x={0} y={-.34} z={0} height={.68} rotation={0} />
      <Card position={[0, .02, .018]} size={[.42, .56]} w={420} h={560} draw={bestTeacher} />
    </group>
    <FlickeringLight id="staff_lamp" kind="point" color="#ffc98a" intensity={14} position={[4.6, 2.6, -13]} distance={7} seed={17} />
  </group>
}

const AY = -3.4  // assembly ground level (the yard)
/** Assembly lines: 6 lines (z 17..22) × 10 places (x -8..1), all facing the stage (-x). Line 3 (z 19) has a gap two places wide at x -3, -2. */
export const ASSEMBLY_SLOTS: { x: number; z: number; kind: 'line' | 'filler' | 'path' }[] = [
  ...[0, 1, 2, 3, 4, 5].flatMap(k => Array.from({ length: 10 }, (_, i) => ({ x: -8 + i, z: 17 + k, kind: (k === 2 && i <= 4 ? 'path' : 'line') as 'line' | 'path' })))
    .filter(s => !(s.z === 19 && (s.x === -3 || s.x === -2))),
  ...[-6, -4, 0, 1].map(x => ({ x, z: 17.5, kind: 'filler' as const })),  // the rows closing behind you
]

/** The 1994 assembly: the same rigged students as 9B, ids ep_a1.. in ASSEMBLY_SLOTS order (cue-driven: visible, headYaw,
 * expression). Folded notes: ep_notes (visible), ep_crowd anim 'notes_out' raises them toward the path. */
function AssemblyCrowd() {
  const notes = useStore(visibleOf('ep_notes', false)), out = useStore(s => s.entities.ep_crowd?.anim === 'notes_out')
  const vis = useStore(s => ASSEMBLY_SLOTS.map((_, i) => !!s.entities[`ep_a${i + 1}`]?.visible).join(''))
  const ref = useRef<THREE.InstancedMesh>(null!)
  const geometry = useMemo(() => new THREE.BoxGeometry(.075, .055, .006), []), material = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ece6d4', roughness: .9 }), [])
  useEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1)
    let n = 0
    ASSEMBLY_SLOTS.forEach((s, i) => {
      if (vis[i] !== '1') return
      // held at the waist in front of them (they face -x); raised toward the path when held out
      m.compose(new THREE.Vector3(s.x - (out ? .34 : .2), AY + (out ? 1.12 : .78), s.z + (out ? .32 : .1)), q.setFromEuler(e.set(out ? -.3 : -1.2, -Math.PI / 2, 0)), one)
      ref.current.setMatrixAt(n++, m)
    })
    ref.current.count = n; ref.current.instanceMatrix.needsUpdate = true
  }, [vis, out])
  return <>
    {ASSEMBLY_SLOTS.map((s, i) => <Actor key={i} id={`ep_a${i + 1}`} tears={false} role={i % 3 === 1 ? 'girl' : 'boy'} look={OLD_LOOK} height={1.42 + ((i * 37) % 9) * .012} position={[s.x, AY, s.z]} rotationY={-Math.PI / 2} steps={i % 8 ? '' : 'footstep'} />)}  {/* 62 actors' steps summed past the mix peak and the exporter scaled the whole track (voice) down ~10 dB */}
    <instancedMesh ref={ref} args={[geometry, material, ASSEMBLY_SLOTS.length]} visible={notes} frustumCulled={false} />
  </>
}

function Logbook() {
  const ink = useStore(visibleOf('ep_ink41', false))
  const page = (c: CanvasRenderingContext2D, w: number, h: number) => {
    paperGrain(c, w, h, '#ece2c6', 1994)
    c.strokeStyle = '#a9b9c9'; for (let y = 70; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    c.fillStyle = '#7b2a22'; c.fillRect(w / 2 - 2, 0, 4, h)  // spine
    c.fillStyle = '#2b2520'; c.textAlign = 'left'; c.font = 'bold 26px Georgia'; c.fillText('31 MARCH 1994 · LAST DAY', 30, 58)
    c.font = '22px Georgia'
    ;['CLASS 9B STAYED BACK FOR AN', 'EXTRA PERIOD.', 'THE BELL RANG NINE TIMES.', '', 'ATTENDANCE: 40 PRESENT.', 'LEFT THE BUILDING: 0.'].forEach((t, i) => c.fillText(t, 30, 128 + i * 34))
    // facing page: a pencil sketch of a line of students with a gap, two figures standing in it
    c.strokeStyle = 'rgba(70,70,70,.75)'; c.lineWidth = 2
    for (let i = 0; i < 9; i++) {
      const x = w / 2 + 50 + i * 46, inGap = i === 4 || i === 5, y = inGap ? 300 : 290
      c.beginPath(); c.arc(x, y - 40, 11, 0, Math.PI * 2); c.moveTo(x, y - 29); c.lineTo(x, y + 10); c.moveTo(x - 12, y - 14); c.lineTo(x + 12, y - 14); c.moveTo(x, y + 10); c.lineTo(x - 9, y + 36); c.moveTo(x, y + 10); c.lineTo(x + 9, y + 36); c.stroke()
    }
    c.setLineDash([4, 6]); c.strokeRect(w / 2 + 50 + 4 * 46 - 22, 230, 90, 120); c.setLineDash([])
  }
  return <group position={[-17.55, AY + .762, 21.4]} rotation-y={Math.PI / 2}>
    <mesh position={[0, -.012, 0]}><boxGeometry args={[.62, .022, .44]} /><meshStandardMaterial color="#5a2b22" roughness={.8} /></mesh>
    <Card position={[0, .001, 0]} rotation={[-Math.PI / 2, 0, 0]} size={[.6, .42]} w={1024} h={716} draw={page} />
    <Card visible={ink} position={[0, .002, 0]} rotation={[-Math.PI / 2, 0, 0]} size={[.6, .42]} w={1024} h={716} transparent draw={c => {
      c.fillStyle = 'rgba(28,52,140,.95)'; c.font = 'bold 30px "Comic Sans MS", cursive'; c.textAlign = 'left'; c.fillText('41 —', 30, 128 + 7 * 34)
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(34, 128 + 7 * 34 - 22, 40, 3)  // the wet shine
    }} />
  </group>
}

function PrincipalsOffice() {
  const { wall, dado, floor, wood } = schoolMaterials()
  const [officeOver, micOn, noteOpen] = ['ep_office_over', 'ep_mic_on', 'ep_note_open'].map(id => useStore(visibleOf(id, false)))  // eslint-disable-line react-hooks/rules-of-hooks
  const fan = useRef<THREE.Group>(null!)
  useFrame((_, dt) => { fan.current.rotation.y += dt * 4 })
  return <group>
    <Slab position={[-17.5, AY - .05, 21.3]} size={[4.6, .12, 6.6]} material={floor} tile={1.2} />
    <Slab position={[-17.5, AY + 3.06, 21.3]} size={[4.6, .12, 6.6]} material={wall} tile={2.4} />
    <Wall position={[-19.86, AY + 1.5, 21.3]} size={[.12, 3.0, 6.6]} wall={wall} dado={dado} />
    {[18.0, 24.6].map(z => <Wall key={z} position={[-17.5, AY + 1.5, z]} size={[4.6, 3.0, .12]} wall={wall} dado={dado} />)}
    {/* the +x wall faces the back of the stage, door at z 21 */}
    <Wall position={[-15.14, AY + 1.5, 19.2]} size={[.12, 3.0, 2.4]} wall={wall} dado={dado} />
    <Wall position={[-15.14, AY + 1.5, 23.4]} size={[.12, 3.0, 2.4]} wall={wall} dado={dado} />
    <Slab position={[-15.14, AY + 2.6, 21.3]} size={[.12, .8, 1.8]} material={wall} />
    <group position={[-15.0, AY, 20.45]} rotation-y={Math.PI}><WoodBox position={[0, 1.07, .55]} size={[.05, 2.14, 1.08]} material={wood} /></group>
    <Card position={[-15.06, AY + 2.45, 21.3]} rotation={[0, Math.PI / 2, 0]} size={[1.3, .2]} w={650} h={100} draw={sign("PRINCIPAL'S OFFICE")} />
    <Model id="school_desk" x={-17.55} y={AY} z={21.4} height={.76} rotation={Math.PI / 2} />
    <Logbook />
    <group position={[-17.4, AY + .762, 22.0]}>
      <mesh position={[0, .01, 0]}><cylinderGeometry args={[.06, .07, .02, 16]} /><meshStandardMaterial color="#1d1d1f" metalness={.6} roughness={.35} /></mesh>
      <mesh position={[0, .12, 0]} rotation-z={.35}><cylinderGeometry args={[.008, .008, .22, 8]} /><meshStandardMaterial color="#2a2a2c" metalness={.7} roughness={.3} /></mesh>
      <group position={[-.045, .235, 0]} rotation-z={.9}><MicHead /></group>
      <Card position={[.072, .013, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} size={[.09, .03]} w={180} h={60} draw={sign('ASSEMBLY MIC', '#7b1f1f')} />
    </group>
    <group position={[-19.79, AY + 1.95, 21.4]} rotation-y={Math.PI / 2}>
      <Model id="picture_frame" x={0} y={-.34} z={0} height={.68} rotation={0} />
      <Card position={[0, .02, .018]} size={[.42, .56]} w={420} h={560} draw={(c, w, h) => { bestTeacher(c, w, h); smudge(c, w / 2, 210, 1.1) }} />
    </group>
    <WoodBox position={[-17.5, AY + 1.6, 18.09]} size={[2.3, 1.15, .04]} material={periodMaterial('wood', '#4b3828')} />
    <Card position={[-17.5, AY + 1.6, 18.115]} size={[2.2, 1.05]} w={1100} h={525} draw={(c, w, h) => {
      c.fillStyle = '#1f3a30'; c.fillRect(0, 0, w, h); const r = rng(18)
      for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(230,240,230,${r() * .05})`; c.fillRect(r() * w, r() * h, 2 + r() * 30, 1 + r() * 2) }
      chalk(c, 84); c.fillText('PERIOD NINE', w / 2, h * .34)
    }} />
    <Card visible={officeOver} position={[-17.5, AY + 1.6, 18.12]} size={[2.2, 1.05]} w={1100} h={525} transparent draw={(c, w, h) => { chalk(c, 120, 'rgba(250,250,244,.97)'); c.fillText('OVER.', w / 2, h * .72) }} />
    <group position={[-17.3, AY + 1.75, 24.53]} rotation-y={Math.PI}>
      <mesh><planeGeometry args={[1.5, 1.2]} /><meshBasicMaterial color="#162238" toneMapped={false} /></mesh>
      <mesh position={[.35, -.2, .001]}><circleGeometry args={[.05, 12]} /><meshBasicMaterial color="#ffb466" toneMapped={false} /></mesh>
      {[-.5, -.17, .17, .5].map(x => <WoodBox key={x} position={[x, 0, .02]} size={[.03, 1.2, .03]} material={periodMaterial('metal', '#3a3a38')} />)}
      <WoodBox position={[0, -.62, .06]} size={[1.6, .05, .14]} material={wood} />
      {/* from outside: a lit room behind barred glass (frame, bars, sill), light spilling onto the ground */}
      <group position={[0, 0, -.14]} rotation-y={Math.PI}>
        <mesh><planeGeometry args={[1.5, 1.2]} /><meshBasicMaterial map={litWindow()} toneMapped={false} /></mesh>
        {[-.5, -.17, .17, .5].map(x => <WoodBox key={x} position={[x, 0, .03]} size={[.03, 1.2, .03]} material={periodMaterial('metal', '#2e2e2c')} />)}
        {[-.78, .78].map(x => <WoodBox key={x} position={[x, 0, .04]} size={[.08, 1.36, .08]} material={wood} />)}
        {[-.64, .64].map(y => <WoodBox key={y} position={[0, y, .04]} size={[1.64, .08, .08]} material={wood} />)}
        <WoodBox position={[0, -.7, .1]} size={[1.7, .05, .18]} material={periodMaterial('terrazzo', '#8d877c')} />
        <pointLight position={[0, -.2, 1.2]} color="#ffc98a" intensity={6} distance={6} />
      </group>
    </group>
    <mesh visible={micOn} position={[-17.37, AY + .785, 22.06]}><sphereGeometry args={[.007, 8, 6]} /><meshBasicMaterial color="#ff2a1a" toneMapped={false} /></mesh>
    <Card visible={noteOpen} position={[-17.55, AY + .77, 21.0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} size={[.16, .11]} w={640} h={440} draw={(c, w, h) => {
      paperGrain(c, w, h, '#efe9d8', 41); c.strokeStyle = 'rgba(120,110,90,.35)'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke()
      c.fillStyle = '#23324f'; c.font = '62px "Comic Sans MS", cursive'; c.textAlign = 'center'; c.fillText('I like you.', w / 2, h * .32); c.font = '40px "Comic Sans MS", cursive'; c.fillText('— 41', w * .72, h * .48)
      chalk(c, 78, 'rgba(120,120,118,.95)'); c.fillText('I know.', w / 2, h * .78)
    }} />
    <group ref={fan} position={[-17.5, AY + 3.0, 21.3]}><Model id="ceiling_fan" x={0} y={-.5} z={0} height={.5} rotation={0} /></group>
    <FlickeringLight id="office_lamp" kind="point" color="#ffd7a0" intensity={10} position={[-17.4, AY + 2.5, 21.3]} distance={7} seed={19} />
  </group>
}

let windowTex: THREE.Texture | undefined
/** A lit office seen through glass: warm centre, a shelf and a lamp shade in silhouette. */
const litWindow = () => windowTex ??= canvasTex(300, 240, c => {
  const g = c.createRadialGradient(150, 90, 10, 150, 120, 190); g.addColorStop(0, '#ffe2a8'); g.addColorStop(.55, '#d79a55'); g.addColorStop(1, '#5a3a22'); c.fillStyle = g; c.fillRect(0, 0, 300, 240)
  c.fillStyle = 'rgba(40,26,16,.85)'; c.fillRect(196, 60, 70, 180); c.fillStyle = 'rgba(90,60,36,.6)'; for (let y = 90; y < 240; y += 38) c.fillRect(196, y, 70, 6)
  c.fillStyle = 'rgba(46,30,18,.9)'; c.beginPath(); c.moveTo(60, 40); c.lineTo(110, 40); c.lineTo(122, 70); c.lineTo(48, 70); c.closePath(); c.fill()
})
let glowTex: THREE.Texture | undefined
/** A warm pool of light from the bulb over a door, painted onto the wall (no real light per door). */
const doorGlow = () => glowTex ??= canvasTex(128, 176, c => { const g = c.createRadialGradient(64, 40, 4, 64, 70, 110); g.addColorStop(0, 'rgba(255,196,130,.75)'); g.addColorStop(.45, 'rgba(255,170,100,.28)'); g.addColorStop(1, 'rgba(255,160,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 176) })
/** A classroom door (leaf + CLASS 9B sign) flat on a wall; `face` is the wall's outward normal yaw. */
function WallDoor({ position, rotationY, label = 'CLASS 9B' }: { position: [number, number, number]; rotationY: number; label?: string }) {
  const wood = periodMaterial('wood', '#54402f')
  return <group position={position} rotation-y={rotationY}>
    <WoodBox position={[0, 1.07, .03]} size={[1.08, 2.14, .05]} material={wood} />
    {[-.6, .6].map(d => <WoodBox key={d} position={[d, 1.12, .04]} size={[.1, 2.24, .07]} material={wood} />)}
    <mesh position={[.42, 1.0, .07]}><sphereGeometry args={[.035, 10, 8]} /><meshStandardMaterial color="#8a7550" metalness={.7} roughness={.35} /></mesh>
    <Card position={[0, 2.5, .03]} size={[.7, .18]} w={420} h={108} draw={sign(label)} />
    <Model id="caged_sconce" x={0} y={2.68} z={.03} height={.2} rotation={0} />
    <mesh position={[0, 2.76, .12]}><sphereGeometry args={[.035, 10, 8]} /><meshBasicMaterial color="#ffe2b0" toneMapped={false} /></mesh>
    <mesh position={[0, 1.7, .08]}><planeGeometry args={[2.6, 3.6]} /><meshBasicMaterial map={doorGlow()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
  </group>
}

/** Part 8: the school answers "school is over" by sprouting 9B doors everywhere and closing the sky into a ceiling. */
function AssemblyChanges() {
  const bloom = useStore(visibleOf('ep_doors_bloom', false)), ceiling = useStore(visibleOf('ep_sky_ceiling', false)), gateDoor = useStore(visibleOf('ep_gate_door', false))
  const fans = useRef<THREE.Group>(null!)
  useFrame((_, dt) => { if (fans.current) fans.current.children.forEach(f => { f.rotation.y += dt * 2.2 }) })
  const ceilingMat = useMemo(() => { const m = periodMaterial('wall_paint', '#cfc8b3').clone(); m.side = THREE.DoubleSide; return m }, [])
  const doors: { p: [number, number, number]; r: number }[] = [
    ...[20, 26, 32, 38, 44, 50, 56].flatMap(z => [{ p: [-19.84, AY, z] as [number, number, number], r: Math.PI / 2 }, { p: [19.84, AY, z] as [number, number, number], r: -Math.PI / 2 }]),
    ...[-10, -6, 4, 8, 11].map(x => ({ p: [x, AY, 14.03] as [number, number, number], r: 0 })),
    ...[16.5, 25.5].map(z => ({ p: [-9.99, AY + 1, z] as [number, number, number], r: Math.PI / 2 })),
  ]
  return <>
    {bloom && doors.map((d, i) => <WallDoor key={i} position={d.p} rotationY={d.r} />)}
    {gateDoor && <group position={[0, AY, 62]}>
      <Slab position={[0, 1.75, .05]} size={[3.9, 3.5, .2]} material={periodMaterial('brick', '#c9bba4')} tile={1.4} />
      <group position={[0, 0, -.06]} rotation-y={Math.PI}>
        <WallDoor position={[0, 0, 0]} rotationY={0} />
        <mesh position={[0, 1.55, .055]}><planeGeometry args={[.36, .5]} /><meshBasicMaterial color="#f3cf8e" toneMapped={false} /></mesh>
        <pointLight position={[0, 2.6, .8]} color="#ffcf96" intensity={9} distance={7} />
      </group>
    </group>}
    {ceiling && <group>
      <mesh position={[0, AY + 8.5, 38]} rotation-x={Math.PI / 2} material={ceilingMat}><planeGeometry args={[40, 48]} /></mesh>
      {[20, 30, 40, 50].flatMap(z => [-10, 0, 10].map(x => <mesh key={`${x}${z}`} position={[x, AY + 8.45, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[.04, .04, 1.3, 8]} /><meshBasicMaterial color="#e8efe9" toneMapped={false} /></mesh>))}
      <group ref={fans}>{[[-6, 25], [6, 25], [-6, 45], [6, 45], [0, 35]].map(([x, z]) => <group key={`${x}${z}`} position={[x, AY + 8.5, z]}><Model id="ceiling_fan" x={0} y={-.5} z={0} height={.5} rotation={0} /></group>)}</group>
      <pointLight position={[0, AY + 7.5, 30]} color="#e3ebe6" intensity={40} distance={30} />
    </group>}
  </>
}

/** Beyond the main gate: a long quiet street where every house has the same 9B classroom door (Part 10, losing). */
function Street() {
  const on = useStore(visibleOf('ep_street', false))
  const road = periodMaterial('asphalt', '#5c5a56')
  if (!on) return null
  const tints = ['#d8c7a6', '#bfc9b4', '#d3b3a2', '#c7c0a8', '#d6c19a']
  const zs = Array.from({ length: 9 }, (_, i) => 66 + i * 8)
  return <group>
    <Slab position={[0, AY - .06, 100]} size={[22, .12, 76]} material={periodMaterial('dirt', '#8f8572')} tile={2.5} />
    <Slab position={[0, AY - .04, 100]} size={[6, .12, 76]} material={road} tile={3} />
    {[-1, 1].map(s => <Slab key={s} position={[s * 3.15, AY + .02, 100]} size={[.3, .14, 76]} material={periodMaterial('terrazzo', '#a19c92')} tile={1} />)}
    {zs.flatMap((z, k) => [-1, 1].map(s => <group key={`${s}${z}`}>
      <Slab position={[s * 9, AY + 1.8, z]} size={[5, 3.6, 6.5]} material={periodMaterial(k % 3 === 1 ? 'brick' : 'peeling', tints[(k + (s > 0 ? 2 : 0)) % 5])} tile={1.6} />
      <Slab position={[s * 9, AY + 3.66, z]} size={[5.4, .14, 6.9]} material={periodMaterial('terrazzo', '#8d877c')} tile={2} />
      <WallDoor position={[s * 6.48, AY, z]} rotationY={s > 0 ? -Math.PI / 2 : Math.PI / 2} />
      {k % 2 === 0 && <Model id="shrub_02" x={s * 6.0} y={AY} z={z + 2.2} height={.9} rotation={k} />}
      {k % 3 === 2 && <Model id="trash_can" x={s * 5.6} y={AY} z={z - 2.4} height={.8} rotation={k * .7} />}
    </group>))}
    {[70, 86, 102, 118].flatMap(z => [-1, 1].map(s => <group key={`l${s}${z}`}>
      <Model id="street_lamp" x={s * 4.2} y={AY} z={z + (s > 0 ? 8 : 0)} height={5.2} rotation={s > 0 ? Math.PI / 2 : -Math.PI / 2} />
    </group>))}
  </group>
}

/** A lit 9B window seen from the yard (behind the facade window at x 5): the board, a desk with the notes. */
function WindowRoom() {
  const on = useStore(visibleOf('ep_window_room', false)), stack = useStore(visibleOf('ep_note_stack', false))
  const { wall, floor } = schoolMaterials()
  if (!on) return null
  return <group>
    <Slab position={[5.6, -.06, 11.9]} size={[4.4, .12, 3.9]} material={floor} tile={1.2} />
    <Slab position={[5.6, 3.06, 11.9]} size={[4.4, .12, 3.9]} material={wall} tile={2.4} />
    <Slab position={[5.6, 1.5, 9.9]} size={[4.4, 3.0, .12]} material={wall} />
    {[3.36, 7.84].map(x => <Slab key={x} position={[x, 1.5, 11.9]} size={[.12, 3.0, 3.9]} material={wall} />)}
    <WoodBox position={[5.6, 1.6, 10.0]} size={[2.6, 1.1, .05]} material={periodMaterial('wood', '#4b3828')} />
    <mesh position={[5.6, 1.6, 10.03]}><planeGeometry args={[2.5, 1.0]} /><meshStandardMaterial color="#1f3a30" roughness={.95} /></mesh>
    <Model id="school_desk" x={6.6} y={0} z={12.4} height={.76} rotation={0} />
    <group visible={stack} position={[6.6, .77, 12.4]}>{Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(i % 3 - 1) * .09, .006 + Math.floor(i / 3) * .012, ((i * 7) % 3 - 1) * .07]} rotation-y={i * .4}><boxGeometry args={[.07, .01, .05]} /><meshStandardMaterial color="#ece6d4" roughness={.9} /></mesh>)}
      <mesh position={[0, .05, 0]} rotation-y={.2}><boxGeometry args={[.075, .012, .055]} /><meshStandardMaterial color="#f4efe2" roughness={.9} /></mesh></group>
    <FlickeringLight id="window_room_lamp" kind="point" color="#f0e6cf" intensity={10} position={[5.6, 2.7, 11.6]} distance={6} seed={71} />
  </group>
}

/** Part 11: on every 1994 desk, an opened note; three readable ones in different hands, one blank (the back-row desk). */
const NOTE_HANDS = ['{s}px "Comic Sans MS", cursive', 'italic 600 {s}px Georgia, serif', '{s}px "Chalkboard SE", "Marker Felt", cursive']
const HERO_NOTES: [number, number][] = [[5.9, -4.7], [4.6, -5.8], [7.2, -3.6]]
const BLANK_NOTE: [number, number] = [7.2, -1.4]
function DeskNotes() {
  const on = useStore(visibleOf('ep_desk_notes', false))
  if (!on) return null
  const note = (hand: string, blank = false) => (c: CanvasRenderingContext2D, w: number, h: number) => {
    paperGrain(c, w, h, '#efe9d8', 12); c.strokeStyle = 'rgba(120,110,90,.35)'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke()
    if (blank) return
    c.fillStyle = '#23324f'; c.font = hand.replace('{s}', String(Math.round(h * .17))); c.textAlign = 'center'
    c.fillText("I'LL TELL YOU", w / 2, h * .44); c.fillText('TOMORROW.', w / 2, h * .68)
  }
  return <group>
    {SEATS.map(([x, z], i) => {
      const hero = HERO_NOTES.findIndex(([hx, hz]) => hx === x && hz === z), blank = x === BLANK_NOTE[0] && z === BLANK_NOTE[1]
      return <Card key={i} position={[x, .748, z + .02]} rotation={[-Math.PI / 2, 0, Math.PI + (i % 5 - 2) * .08]} size={[.16, .11]} w={320} h={220}
        draw={note(NOTE_HANDS[(hero >= 0 ? hero : i) % 3], blank)} />
    })}
  </group>
}

/** The corridor clock showing three o'clock (a face laid over the model's dial). */
function Clock300() {
  const on = useStore(visibleOf('ep_clock300', false))
  return <Card visible={on} position={[1.735, 2.55, -9.6]} rotation={[0, -Math.PI / 2, 0]} size={[.27, .27]} w={270} h={270} transparent draw={(c, w, h) => {
    c.fillStyle = '#efeadb'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#222'; c.font = 'bold 26px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (let k = 1; k <= 12; k++) { const a = k / 12 * Math.PI * 2; c.fillText(String(k), w / 2 + Math.sin(a) * 100, h / 2 - Math.cos(a) * 100) }
    c.strokeStyle = '#111'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + 62, h / 2); c.stroke()
    c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h / 2 - 88); c.stroke()
  }} />
}

/** The assembly ground behind the school, only built when a scene asks for it (ep_assembly). */
function AssemblyGround() {
  const on = useStore(visibleOf('ep_assembly', false))
  const gateShut = useStore(visibleOf('ep_main_gate', false)), windowRoom = useStore(visibleOf('ep_window_room', false))

  if (!on) return null
  const brick = periodMaterial('brick', '#b8ab96'), facade = periodMaterial('brick', '#d3c7b0'), ground = periodMaterial('dirt', '#a39272'), stageWood = periodMaterial('wood', '#6b5139')
  const lamps: [number, number][] = [[-7, 15.5], [6.6, 15.5], [-7, 33], [5, 33], [-5, 57], [5, 57], [18.6, 26], [18.6, 44]]  // 7-8 light the east wall walk
  return <group>
    <Slab position={[0, AY - .06, 38]} size={[40, .12, 48]} material={ground} tile={2.5} />
    {/* the school's back facade with the stair door (stairwell exit at x 0) */}
    <Slab position={[-6.3, AY + 3.5, 13.9]} size={[11.4, 7, .24]} material={facade} tile={1.6} />
    {/* right half, with a real opening at the 9B window (x 5) for the lit window room */}
    <Slab position={[2.45, AY + 3.5, 13.9]} size={[3.7, 7, .24]} material={facade} tile={1.6} />
    <Slab position={[8.85, AY + 3.5, 13.9]} size={[6.3, 7, .24]} material={facade} tile={1.6} />
    <Slab position={[5, AY + 1.825, 13.9]} size={[1.4, 3.65, .24]} material={facade} tile={1.6} />
    <Slab position={[5, AY + 5.975, 13.9]} size={[1.4, 2.05, .24]} material={facade} tile={1.6} />
    <Slab position={[0, AY + 4.6, 13.9]} size={[1.2, 4.8, .24]} material={facade} tile={1.6} />
    {[-9, -5, 5, 9].filter(x => x !== 5 || !windowRoom).map(x => <mesh key={x} position={[x, AY + 4.3, 14.03]}><planeGeometry args={[1.4, 1.3]} /><meshBasicMaterial color="#0c121c" toneMapped={false} /></mesh>)}
    {/* perimeter wall; the main gate opening at the far end */}
    {[-20, 20].map(x => <Slab key={x} position={[x, AY + 1.25, 38]} size={[.3, 2.5, 48]} material={brick} tile={2} />)}
    <Slab position={[-11, AY + 1.25, 62]} size={[18, 2.5, .3]} material={brick} tile={2} />
    <Slab position={[11, AY + 1.25, 62]} size={[18, 2.5, .3]} material={brick} tile={2} />
    {[-2.2, 2.2].map(x => <Slab key={x} position={[x, AY + 1.6, 62]} size={[.5, 3.2, .5]} material={brick} tile={1} />)}
    <Slab position={[0, AY - .07, 82]} size={[40, .12, 40]} material={ground} tile={2.5} />
    <group visible={gateShut}><Model id="iron_gate" x={0} y={AY} z={62} height={2.9} rotation={0} /></group>
    <WoodBox position={[0, AY + 3.5, 62.0]} size={[4.8, .78, .06]} material={periodMaterial('metal', '#2c3a2e')} />
    {[-2.2, 2.2].map(x => <mesh key={x} position={[x, AY + 3.45, 62]}><cylinderGeometry args={[.035, .035, .5, 8]} /><meshStandardMaterial color="#2a2a28" metalness={.7} roughness={.45} /></mesh>)}
    <Card position={[0, AY + 3.5, 61.965]} rotation={[0, Math.PI, 0]} size={[4.7, .7]} w={1880} h={280} draw={gateSign} />
    <Card position={[0, AY + 3.5, 62.035]} size={[4.7, .7]} w={1880} h={280} draw={gateSign} />
    <FlickeringLight id="road_lamp" kind="point" color="#ffb870" intensity={16} position={[0, AY + 4.5, 66]} distance={14} bulb="sodium" glow={.6} seed={61} />
    {/* stage: 4 m deep, faces the lines (+x), banner behind; mic at the front, desk with the register */}
    <WoodBox position={[-12, AY + .5, 21]} size={[4, 1, 12]} material={stageWood} />
    {[0, 1, 2].map(i => <WoodBox key={i} position={[-9.75 + i * .25, AY + .17 + i * .33 - .33 * i * 0, 26.2]} size={[.5 - i * .1, .34 + i * .33, 1.2]} material={stageWood} />)}
    <WoodBox position={[-13.95, AY + 2.4, 21]} size={[.08, 2.8, 11]} material={periodMaterial('wood', '#3d2c20')} />
    <Card position={[-13.9, AY + 3.0, 21]} rotation={[0, Math.PI / 2, 0]} size={[8, .9]} w={2400} h={270} draw={sign('ASSEMBLY · 31 MARCH 1994 · LAST DAY', '#7b1f1f')} />
    <group position={[-10.35, AY + 1, 21]}>
      <mesh position={[0, .7, 0]}><cylinderGeometry args={[.012, .012, 1.4, 8]} /><meshStandardMaterial color="#2a2a2c" metalness={.7} roughness={.3} /></mesh>
      <group position={[.03, 1.43, 0]} rotation-z={-1.1}><MicHead /></group>
      {[-1, 1].map(s => <mesh key={s} position={[.2, .3, s * 1.6]}><boxGeometry args={[.35, .6, .35]} /><meshStandardMaterial color="#1c1c1e" roughness={.6} /></mesh>)}
    </group>
    <Model id="school_desk" x={-11.4} y={AY + 1} z={23.4} height={.76} rotation={Math.PI / 2} />
    <group position={[-11.35, AY + 1.772, 23.4]} rotation-y={Math.PI / 2}><Register open /></group>
    {lamps.map(([x, z], i) => <group key={i}>
      <Model id="street_lamp" x={x} y={AY} z={z} height={4.9} rotation={-Math.PI / 2} />
      <FlickeringLight id={`sodium_${i + 1}`} kind="point" color="#ffae5c" intensity={30} position={[x + .5, AY + 4.6, z]} distance={18} bulb="sodium" glow={.8} seed={50 + i} />
    </group>)}
    {/* moonlight: the dark edges stay dark-blue and readable, never black */}
    <directionalLight position={[-30, 30, 45]} color="#8aa4d6" intensity={.6} />
    <hemisphereLight args={['#3a4a6e', '#1a140e', .35]} />
    {/* a caged bulb over the stair door */}
    <FlickeringLight id="door_lamp" kind="point" color="#ffcf96" intensity={18} position={[0, AY + 2.9, 14.5]} distance={11} bulb="sodium" glow={.5} seed={63} />
    <AssemblyCrowd />
    <PrincipalsOffice />
    <AssemblyChanges />
    <Street />
  </group>
}

export function SchoolEnv({ lighting }: EnvironmentProps) {
  const day = useStore(s => (s.lights.school_daylight ?? 'on') !== 'off')
  useEffect(() => { void loadSurfacePack(['wood', 'terrazzo', 'wall_paint', 'dado_paint', 'dirt', 'brick', 'peeling', 'asphalt']) }, [])
  return <group>
    <FogSystem color={day ? '#b8b3a5' : '#0d121b'} density={lighting.fogDensity} sheets={[]} glowPos={[0, 2.9, -7]} glowColor="#cfd9d6" />
    <hemisphereLight args={[day ? '#e6e1d2' : '#3a4a66', day ? '#5c5444' : '#0d0f14', lighting.ambientIntensity * (day ? 1.5 : .45)]} />
    <directionalLight position={[-14, 9, -4]} target-position={[0, 0, -8]} color="#ffdcae" intensity={day ? 2.6 : 0} castShadow={day} shadow-mapSize={[1024, 1024]} />
    <FlickeringLight id="corridor_tube_1" kind="point" color="#dfe9e6" intensity={day ? 6 : 14} position={[0, 3.03, -1]} distance={9} bulb="tube" glow={.7} seed={3} />
    <FlickeringLight id="corridor_tube_2" kind="point" color="#dfe9e6" intensity={day ? 6 : 14} position={[0, 3.03, -7]} distance={9} bulb="tube" glow={.7} seed={5} />
    <FlickeringLight id="corridor_tube_3" kind="point" color="#dfe9e6" intensity={day ? 6 : 12} position={[0, 3.03, -14]} distance={9} bulb="tube" glow={.7} seed={7} />
    <directionalLight position={[22, 8, -4]} target-position={[5, 0, -4]} color="#7f9fc8" intensity={day ? 0 : 1.3} />
    <FlickeringLight id="class_tube" kind="point" color="#d6e4e0" intensity={day ? 8 : 18} position={[5.6, 3.03, -6.4]} distance={9} bulb="tube" glow={.7} seed={9} />
    <FlickeringLight id="class_tube_2" kind="point" color="#d6e4e0" intensity={day ? 6 : 14} position={[5.6, 3.03, -2.2]} distance={9} bulb="tube" glow={.7} seed={11} />
    <Corridor day={day} />
    <NoticeBoard />
    <Door9B />
    <Bells />
    <Fans />
    <group position={[1.8, 2.55, -9.6]} rotation-y={-Math.PI / 2}><Model id="wall_clock" x={0} y={-.16} z={0} height={.32} rotation={0} /></group>
    {[[0, -1], [0, -7], [0, -14], [5.6, -6.4], [5.6, -2.2]].map(([x, z]) => <Model key={`${x}${z}`} id="tube_fixture" x={x} y={3.065} z={z} height={.035} rotation={Math.PI / 2} />)}
    <Phone />
    <Classroom />
    <BackDoor />
    <Stairwell />
    <Corridor1994 />
    <AssemblyGround />
    <WindowRoom />
    <DeskNotes />
    <Clock300 />
    <Yard day={day} />
    <Actor id="ep_you" groundAt={stairFloor} role="boy" look={YOU_LOOK} height={1.58} position={[-.4, 0, -5.4]} rotationY={Math.PI / 2} steps="footstep" />
    <Actor id="ep_you94" groundAt={stairFloor} role="boy" look={OLD_LOOK} height={1.58} position={seated([3.3, -3.6])} rotationY={Math.PI} steps="footstep" />
    <Actor id="ep_crush" groundAt={stairFloor} role="girl" tears={false} look={CRUSH_LOOK} height={1.5} position={[5.6, 0, -7.9]} rotationY={-Math.PI / 2} steps="footstep" />
    <Actor id="ep_teacher" groundAt={stairFloor} role="mother" look={TEACHER_LOOK} height={1.68} position={[0, 0, -20]} steps="footstep" />
    <Actor id="ep_peon" groundAt={stairFloor} role="adult" look={PEON_LOOK} height={1.68} position={[.4, 0, -12]} steps="footstep" />
    <OldClass />
  </group>
}
