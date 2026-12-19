import { useMemo } from 'react'
import * as THREE from 'three'
import { useGLTF } from '@react-three/drei'
import { SCENE_MODELS } from '../assets/manifest'
import type { ActorRole } from './Actor'

/** Licensed low-poly caps in the existing actor-head space; no hair simulation. */
export function HouseHair({ role, material }: { role: ActorRole; material: THREE.Material }) {
  const model = useGLTF(SCENE_MODELS.house_hair.file)
  const object = useMemo(() => {
    const source = model.scene.getObjectByName(`house_${role === 'adult' ? 'player' : role}_cap`)
    if (!source) throw new Error(`Missing House hair attachment: ${role}`)
    const clone = source.clone(true)
    clone.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return
      node.material = material
      node.castShadow = true
      node.receiveShadow = true
    })
    return clone
  }, [model.scene, material, role])
  return <primitive object={object} />
}
