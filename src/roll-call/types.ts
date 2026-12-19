import type { Role } from './cast'
import type { Room } from './sets'

export interface Blocking {
  people?:Role[]
  progress?:[number,number]
  event?:string
  room:Room
  role:Role
  action:string
  lens:string
  prop:string
  lettering:string[]
}
export interface RollCallTrack { reel:number; branch:string; cuts:Blocking[] }
