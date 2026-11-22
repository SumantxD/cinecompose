import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SCENE_MODELS } from '../../assets/manifest'
import { useStore } from '../../state/store'
import type { EnvironmentProps } from '../registry'
import { useGlide } from '../../components/useGlide'
import { ForestEnvironment } from '../../components/ForestEnvironment'
import { VillageRoad } from '../../components/VillageRoad'
import { RainSystem } from '../../components/RainSystem'
import { NightSky } from '../../components/NightSky'
import { FogSystem } from '../../components/FogSystem'
import { FlickeringLight } from '../../components/FlickeringLight'
import { Taxi } from '../../components/Taxi'
import { Actor, HOUSE_PLAYER_LOOK, HOUSE_MOTHER_LOOK, HOUSE_GIRL_LOOK, HOUSE_BOY_LOOK } from '../../components/Actor'
import { periodMaterial } from '../../components/DomesticProps'
import { rng } from '../../utils/random'

// Cue ids: house_car, house_player, house_mother, house_girl, house_boy,
// house_note, house_door, house_hand_l, house_hand_r, porch_lamp, hall_lamp.
const flat = () => 0
const clear = (x: number, z: number) => !(x > -9 && x < 9 && z < 1 && z > -18)
const mist = [
  { z: -18, y: 3, w: 70, h: 7, opacity: .2 },
  { z: -36, y: 5, w: 95, h: 10, opacity: .28 },
  { z: 14, y: 2, w: 80, h: 5, opacity: .04 },
]

function HouseAsset() {
  const model = useGLTF(SCENE_MODELS.house_family.file)
  const asset = useMemo(() => {
    const object = model.scene.clone(true)
    object.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return
      const tint = (original: THREE.Material) => {
        const material = (original as THREE.MeshStandardMaterial).clone()
        material.color.multiplyScalar(node.material.name === 'Shingles' ? .42 : .68)
        material.roughness = Math.max(material.roughness ?? 0, .78)
        material.metalness = Math.min(material.metalness ?? 0, .18)
        if (node.material.name === 'Glass') {
          material.emissive.set('#b8793e'); material.emissiveIntensity = .3
        }
        return material
      }
      node.material = Array.isArray(node.material) ? node.material.map(tint) : tint(node.material)
      node.castShadow = true; node.receiveShadow = true
    })
    object.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(object), size = bounds.getSize(new THREE.Vector3())
    object.scale.setScalar(14.2 / size.x)
    object.updateMatrixWorld(true)
    bounds.setFromObject(object)
    const center = bounds.getCenter(new THREE.Vector3())
    object.position.set(-center.x, -bounds.min.y, -bounds.max.z)
    const root = new THREE.Group(); root.name = 'house_family_model'; root.add(object)
    return root
  }, [model.scene])
  useEffect(() => () => {
    asset.traverse(node => {
      if (node instanceof THREE.Mesh) for (const material of Array.isArray(node.material) ? node.material : [node.material]) material.dispose()
    })
  }, [asset])
  return <primitive object={asset} position={[0, 0, -5.4]} />
}

function Porch() {
  const stone = periodMaterial('plaster', '#76776d'), wood = periodMaterial('wood', '#544639')
  return <group>
    <mesh position={[0, .06, -4.55]} material={stone} receiveShadow><boxGeometry args={[3.8, .12, 2.35]} /></mesh>
    <mesh position={[0, .03, -3.13]} material={stone} receiveShadow><boxGeometry args={[3.5, .06, .48]} /></mesh>
    {[-1.6, 1.6].map(x => <group key={x}>
      <mesh position={[x, 1.45, -3.63]} material={wood} castShadow><boxGeometry args={[.12, 2.8, .12]} /></mesh>
      <mesh position={[x, .11, -3.63]} material={stone}><boxGeometry args={[.24, .22, .24]} /></mesh>
    </group>)}
    <mesh position={[0, 2.86, -4.6]} material={wood}><boxGeometry args={[3.5, .14, 2.0]} /></mesh>
    <mesh position={[0, 1.18, -5.17]} material={wood}><boxGeometry args={[1.22, 2.17, .1]} /></mesh>
    <mesh position={[.38, 1.15, -5.1]}><sphereGeometry args={[.026, 10, 7]} /><meshStandardMaterial color="#95805a" metalness={.6} roughness={.32} /></mesh>
  </group>
}

function Phone() {
  const visible = useStore(s => s.entities.house_phone?.visible)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 480
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#111b22'; ctx.fillRect(0, 0, 256, 480)
    ctx.fillStyle = '#8c9e9c'; ctx.font = '18px sans-serif'; ctx.fillText('00:00', 22, 40)
    ctx.textAlign = 'right'; ctx.fillText('13%', 235, 40)
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = '#738180'; ctx.lineWidth = 3
      ctx.strokeRect(72 + i * 23, 195 - i * 12, 15, (i + 1) * 12)
    }
    ctx.textAlign = 'center'; ctx.fillStyle = '#cfdbd5'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('NO SERVICE', 128, 300)
    ctx.font = '15px sans-serif'; ctx.fillStyle = '#849994'; ctx.fillText('Try again outdoors', 128, 336)
    const output = new THREE.CanvasTexture(canvas); output.colorSpace = THREE.SRGBColorSpace
    return output
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return <group position={[1.66, 1.18, 10.55]} rotation={[-.12, -.1, -.05]} visible={!!visible}>
    <mesh castShadow><boxGeometry args={[.205, .366, .022]} /><meshStandardMaterial color="#111211" roughness={.35} metalness={.5} /></mesh>
    <mesh position={[0, 0, .012]}><planeGeometry args={[.186, .342]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>
  </group>
}

function HallDoor() {
  const { state, root, update } = useGlide('house_door', [-.59, 0, 2.47], -1.12)
  useFrame(() => update())
  return <group ref={root} position={[-.59, 0, 2.47]} visible={!!state?.visible}>
    <mesh position={[.59, 1.1, 0]} castShadow material={periodMaterial('wood', '#564537')}><boxGeometry args={[1.18, 2.2, .075]} /></mesh>
    {[.33, 1.04, 1.77].map(y => <mesh key={y} position={[.6, y, .048]}><boxGeometry args={[.88, .45, .035]} /><meshStandardMaterial color="#514336" roughness={.88} /></mesh>)}
    <mesh position={[1.01, 1.04, .076]}><sphereGeometry args={[.045, 10, 7]} /><meshStandardMaterial color="#8a7856" metalness={.65} roughness={.4} /></mesh>
  </group>
}

function FloorHand({ id, x }: { id: string; x: number }) {
  const { state, root, update } = useGlide(id, [x, -.55, -.45])
  useFrame(() => update())
  return <group ref={root} position={[x, -.55, -.45]} visible={!!state?.visible} rotation-z={x < 0 ? -.18 : .18}>
    <mesh position={[0, .16, 0]} rotation-z={Math.PI / 2}><capsuleGeometry args={[.064, .18, 4, 8]} /><meshStandardMaterial color="#8c8a77" roughness={.88} /></mesh>
    <mesh position={[0, .38, 0]} scale={[.08, .105, .045]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#aaa895" roughness={.85} /></mesh>
    {[-.056, -.018, .018, .056].map((offset, i) => <mesh key={offset} position={[offset, .51 + (i === 1 || i === 2 ? .025 : 0), .012]} rotation-z={offset * -4.4}><capsuleGeometry args={[.014, .115, 4, 7]} /><meshStandardMaterial color="#b4b19c" roughness={.8} /></mesh>)}
    <mesh position={[.088 * Math.sign(x), .39, .006]} rotation-z={x < 0 ? -.65 : .65}><capsuleGeometry args={[.018, .09, 4, 7]} /><meshStandardMaterial color="#b4b19c" roughness={.8} /></mesh>
  </group>
}

function Hallway() {
  const wall = periodMaterial('plaster', '#7b8076'), wood = periodMaterial('wood', '#5d493b')
  return <group>
    <mesh position={[0, -.08, -.7]} material={wood} receiveShadow><boxGeometry args={[5.5, .16, 8.7]} /></mesh>
    {Array.from({ length: 18 }, (_, i) => <mesh key={i} position={[0, .006, -4.48 + i * .48]}><boxGeometry args={[5.45, .009, .012]} /><meshStandardMaterial color="#2e261f" roughness={.85} /></mesh>)}
    {[-2.76, 2.76].map(x => <mesh key={x} position={[x, 1.5, -.7]} material={wall} receiveShadow><boxGeometry args={[.15, 3, 8.7]} /></mesh>)}
    <mesh position={[0, 1.5, -5.03]} material={wall}><boxGeometry args={[5.65, 3, .16]} /></mesh>
    <mesh position={[0, 3.03, -.7]} material={wall}><boxGeometry args={[5.65, .12, 8.7]} /></mesh>
    {[-1.5, .9].map(x => <group key={x}>
      <mesh position={[x, 1.85, -4.933]}><planeGeometry args={[.72, 1.1]} /><meshStandardMaterial color="#10181d" roughness={.3} /></mesh>
      <mesh position={[x, 1.85, -4.91]} material={wood}><boxGeometry args={[.036, 1.1, .025]} /></mesh>
      <mesh position={[x, 1.85, -4.91]} material={wood}><boxGeometry args={[.72, .036, .025]} /></mesh>
    </group>)}
    <mesh position={[0, 2.8, 2.47]} material={wall}><boxGeometry args={[5.6, .6, .18]} /></mesh>
    <mesh position={[-2.15, 1.23, 2.47]} material={wall}><boxGeometry args={[1.25, 2.45, .18]} /></mesh>
    <mesh position={[2.15, 1.23, 2.47]} material={wall}><boxGeometry args={[1.25, 2.45, .18]} /></mesh>
    <HallDoor />
    <mesh position={[0, .012, -.45]} rotation-x={-Math.PI / 2}><circleGeometry args={[.48, 32]} /><meshBasicMaterial color="#020304" /></mesh>
    <mesh position={[0, .018, -.45]} rotation-x={-Math.PI / 2}><ringGeometry args={[.44, .52, 32]} /><meshStandardMaterial color="#2e271f" roughness={1} /></mesh>
    <FloorHand id="house_hand_l" x={-.28} />
    <FloorHand id="house_hand_r" x={.28} />
    <FlickeringLight id="hall_lamp" kind="point" color="#ddbb8a" intensity={38} position={[0, 2.56, -.4]} bulb="tube" glow={.55} seed={13} />
    <mesh position={[0, 2.86, -.4]}><sphereGeometry args={[.055, 12, 8]} /><meshStandardMaterial color="#4e4132" /></mesh>
    <pointLight position={[0, 1.8, -4.65]} color="#718697" intensity={2.5} distance={5.5} />
  </group>
}

function WarningNote() {
  const { state, root, update } = useGlide('house_note', [-.9, .9, -4.9])
  useFrame(() => update(.08))
  const texture = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 384; c.height = 256
    const ctx = c.getContext('2d')!, random = rng(201)
    ctx.fillStyle = '#d5c9a7'; ctx.fillRect(0, 0, 384, 256)
    for (let i = 0; i < 1200; i++) { ctx.fillStyle = '#79634c22'; ctx.fillRect(random() * 384, random() * 256, 1, 1) }
    ctx.fillStyle = '#40362d'; ctx.textAlign = 'center'; ctx.font = 'bold 39px Georgia,serif'
    ctx.fillText("DON'T", 192, 111); ctx.fillText('ENTER', 192, 170)
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map
  }, [])
  useEffect(() => () => texture.dispose(), [texture])
  return <group ref={root} position={[-.9, .9, -4.9]} visible={!!state?.visible} rotation={[-.4, -.1, .13]}>
    <mesh><boxGeometry args={[.21, .15, .002]} /><meshStandardMaterial color="#b2a27f" /></mesh>
    <mesh position={[0, 0, .0015]}><planeGeometry args={[.207, .145]} /><meshBasicMaterial map={texture} toneMapped={false} side={THREE.DoubleSide} /></mesh>
  </group>
}

export function HouseRainEnv({ lighting, scene }: EnvironmentProps) {
  const low = useStore(s => s.quality === 'low'), interior = !!scene.props?.house?.interior
  return <group>
    <FogSystem color={interior ? '#181b1d' : '#202c36'} density={lighting.fogDensity} sheets={interior ? [] : mist} glowPos={[0, 2.9, -4.2]} glowColor="#dda060" />
    {interior ? <>
      <hemisphereLight args={['#8197a5', '#1c1714', lighting.ambientIntensity * 1.35]} />
      <directionalLight position={[-3, 5, -3]} color="#9fb9c5" intensity={1.3} />
      <FlickeringLight id="hall_lamp" kind="point" color="#91aebe" intensity={11} position={[-1.6, 1.9, -1.6]} distance={8} bulb="tube" glow={.1} seed={13} />
      <pointLight position={[1.8, 1.8, -.5]} color="#81939d" intensity={12} distance={8} decay={2} />
      <Hallway />
      <Actor id="house_player" role="adult" look={HOUSE_PLAYER_LOOK} steps="house_steps_wood" />
      <Actor id="house_mother" role="mother" look={HOUSE_MOTHER_LOOK} height={1.69} steps="house_steps_wood" />
    </> : <>
      <hemisphereLight args={['#7188a0', '#141712', lighting.ambientIntensity]} />
      {!scene.rendering?.environment && <NightSky intensity={lighting.gi ?? .65} />}
      <directionalLight position={[-12, 22, -25]} intensity={lighting.moon ?? .7} color="#8b9fb8" />
      <ForestEnvironment clear={clear} terrain={flat} trees={low ? 130 : 210} bushes={low ? 160 : 260} grass={low ? 800 : 1500} seed={219} />
      <VillageRoad terrain={flat} />
      <mesh position={[0, -.017, -.5]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[2.0, 12]} /><meshStandardMaterial color="#555b56" roughness={.64} metalness={.12} />
      </mesh>
      <HouseAsset />
      <Porch />
      <FlickeringLight id="porch_lamp" kind="point" color="#ffc180" intensity={23} position={[1.3, 2.35, -4.28]} distance={15} castShadow shadowSize={low ? 512 : 1024} bulb="tube" glow={.9} seed={11} />
      <mesh position={[1.3, 2.38, -4.28]}><sphereGeometry args={[.067, 12, 8]} /><meshBasicMaterial color={[2.4, 1.4, .66]} toneMapped={false} /></mesh>
      <Taxi id="house_car" position={[1.6, 0, 9.5]} rotationY={Math.PI} lowShadows={low} />
      <Actor id="house_player" role="adult" look={HOUSE_PLAYER_LOOK} height={1.76} steps="house_steps" />
      <Actor id="house_mother" role="mother" look={HOUSE_MOTHER_LOOK} height={1.69} position={[-.06, .18, -5.1]} steps="house_steps" />
      <Actor id="house_girl" role="girl" look={HOUSE_GIRL_LOOK} height={1.14} position={[-.91, .18, -4.92]} steps="house_steps" />
      <Actor id="house_boy" role="boy" look={HOUSE_BOY_LOOK} height={1.2} position={[.87, .18, -5]} steps="house_steps" heldPhoto={!!scene.props?.house?.photo} photoBack={scene.props?.house?.photoBack} />
      <WarningNote />
      <Phone />
      {scene.props?.rain?.enabled !== false && <RainSystem count={scene.props?.rain?.count || (low ? 2500 : 6000)} wind={scene.props?.rain?.wind} splashes={low ? 240 : 480} />}
    </>}
  </group>
}
