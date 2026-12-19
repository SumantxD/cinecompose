import {use,useEffect,useMemo} from 'react'
import {useFrame} from '@react-three/fiber'
import {furniture} from '../../roll-call/sets'
import {clock} from '../../cinematic/clock'
import {makeStage} from '../../roll-call/stage'
import type {EnvironmentProps} from '../registry'

export function RollCallEnv({scene}:EnvironmentProps){
  const assets=use(furniture())
  const stage=useMemo(()=>makeStage(assets),[assets])
  useEffect(()=>()=>stage.dispose(),[stage])
  const ends=useMemo(()=>{let t=0;return scene.shots.map(s=>(t+=s.duration))},[scene])
  useFrame(()=>{
    const track=scene.props?.rollCall
    if(!track)return
    const t=Math.min(clock.t,scene.duration-.0001)
    const i=ends.findIndex(end=>t<end);if(i<0)return
    const start=i?ends[i-1]:0
    stage.update(track,i,t,(t-start)/scene.shots[i].duration)
  })
  return <><color attach="background" args={['#a99c83']}/><primitive object={stage.root}/></>
}
