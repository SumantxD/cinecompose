import { useEffect, useMemo, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clock } from '../cinematic/clock'
import { rng } from '../utils/random'

function paperTexture(back: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 768; canvas.height = 576
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = back ? '#b9a178' : '#d6c49d'; ctx.fillRect(0, 0, 768, 576)
  if (back) {
    ctx.strokeStyle = '#776445'; ctx.lineWidth = 2; ctx.strokeRect(22, 22, 724, 532)
    ctx.fillStyle = '#342c25'; ctx.textAlign = 'center'; ctx.font = 'bold 40px Georgia,serif'
    ;['ONE OF THEM', 'IS NOT ALIVE.'].forEach((text, i) => ctx.fillText(text, 384, 265 + i * 64))
  } else {
    ctx.fillStyle = '#826d50'; ctx.fillRect(30, 30, 708, 472)
    const wash = ctx.createLinearGradient(0, 0, 0, 500)
    wash.addColorStop(0, '#5b635e'); wash.addColorStop(1, '#33352e')
    ctx.fillStyle = wash; ctx.fillRect(42, 42, 684, 454)
    ctx.fillStyle = '#4b4435'; ctx.fillRect(42, 344, 684, 152)
    ctx.strokeStyle = '#9b886168'; ctx.lineWidth = 3
    for (let x = 42; x < 726; x += 44) { ctx.beginPath(); ctx.moveTo(x, 344); ctx.lineTo(x, 496); ctx.stroke() }
    // An intentionally aged, schematic family portrait; no borrowed photographs or identities.
    const people = [
      { x: 178, h: 210, head: 29, coat: '#655a49' },
      { x: 312, h: 128, head: 31, coat: '#817658' },
      { x: 448, h: 137, head: 31, coat: '#747d70' },
      { x: 587, h: 224, head: 30, coat: '#3f4444' },
    ]
    people.forEach((p, i) => {
      const floor = 438
      ctx.fillStyle = '#242922'
      ctx.fillRect(p.x - 24, floor - 9, 17, 43); ctx.fillRect(p.x + 9, floor - 9, 17, 43)
      ctx.fillStyle = p.coat
      ctx.beginPath(); ctx.moveTo(p.x - 38, floor - p.h + 37); ctx.lineTo(p.x + 38, floor - p.h + 37)
      ctx.lineTo(p.x + 46, floor + 10); ctx.lineTo(p.x - 46, floor + 10); ctx.closePath(); ctx.fill()
      ctx.fillStyle = '#9b815f'; ctx.beginPath(); ctx.ellipse(p.x, floor - p.h, p.head, p.head * 1.16, 0, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#3e352b'; ctx.beginPath(); ctx.ellipse(p.x, floor - p.h - 13, p.head, p.head * .58, 0, Math.PI, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#3c3228'; ctx.fillRect(p.x - 13, floor - p.h + 3, 4, 3); ctx.fillRect(p.x + 9, floor - p.h + 3, 4, 3)
      if (i === 2) { ctx.strokeStyle = '#3c3228'; ctx.beginPath(); ctx.arc(p.x, floor - p.h + 14, 10, 0, Math.PI); ctx.stroke() }
    })
    ctx.fillStyle = '#4d4233'; ctx.font = '17px Georgia,serif'; ctx.textAlign = 'right'; ctx.fillText('AUGUST — 20 YEARS AGO', 735, 556)
    ctx.textAlign = 'left'
  }
  const random = rng(back ? 206 : 197)
  for (let i = 0; i < 8500; i++) {
    ctx.fillStyle = random() > .5 ? 'rgba(28,20,13,.075)' : 'rgba(255,238,194,.11)'
    ctx.fillRect(random() * 768, random() * 576, 1 + random() * 2, 1 + random() * 2)
  }
  for (let i = 0; i < 36; i++) {
    ctx.strokeStyle = `rgba(238,215,169,${.04 + random() * .11})`; ctx.lineWidth = .5 + random()
    ctx.beginPath(); const x = random() * 768, y = random() * 576; ctx.moveTo(x, y); ctx.lineTo(x + random() * 35, y + random() * 170); ctx.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4
  return texture
}

export function HousePhotograph({ back = false }: { back?: boolean | { at: number } }) {
  const front = useMemo(() => paperTexture(false), []), reverse = useMemo(() => paperTexture(true), [])
  const [showBack, setShowBack] = useState(back === true)
  useFrame(() => {
    const next = typeof back === 'boolean' ? back : clock.t >= back.at
    setShowBack(current => current === next ? current : next)
  })
  useEffect(() => () => { front.dispose(); reverse.dispose() }, [front, reverse])
  return <group name="house_photo" rotation={[-.17, -.12, -.045]} scale={1.18}>
    <mesh castShadow><boxGeometry args={[.318, .24, .006]} /><meshStandardMaterial color="#bba581" roughness={.95} /></mesh>
    <mesh position={[0, 0, .0033]}>
      <planeGeometry args={[.31, .233]} /><meshBasicMaterial map={showBack ? reverse : front} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0, -.0033]} rotation-y={back ? 0 : Math.PI}>
      <planeGeometry args={[.31, .233]} /><meshBasicMaterial color="#b9a178" />
    </mesh>
  </group>
}
