// Every sound the episode can play. Scenes and cues refer to these ids only.
// To replace a synth with a recording: put the file in public/audio/, set `file`, log it in public/CREDITS.md.
// If the file fails to load, the synth fallback plays instead.
import { LIBRARY } from './library.ts'

export interface SoundDef {
  file?: string
  synth: string
  loop?: boolean
  /** Positioned in 3D via cue `position`; otherwise plays flat. */
  spatial?: boolean
  volume?: number
}

export const SOUNDS: Record<string, SoundDef> = {
  // Rain is a composite: outdoor beds plus a low-passed indoor bed and roof-biased drops.
  rain: { synth: 'rain', loop: true },
  rain_body: { synth: 'rain_body', loop: true },
  rain_indoor: { synth: 'rain_indoor', loop: true },
  drop_asphalt: { synth: 'drop_asphalt' },
  drop_leaf: { synth: 'drop_leaf' },
  drop_puddle: { synth: 'drop_puddle' },
  drip_tin: { synth: 'drip_tin' },
  night_drone: { synth: 'night_drone', loop: true },
  road_score: { file: '/audio/design/road_score.mp3', synth: 'road_score', loop: true, volume: 0.34 },
  crossing_score: { file: '/audio/design/crossing_score.mp3', synth: 'crossing_score', loop: true, volume: 0.4 },
  room_score: { file: '/audio/design/room_score.mp3', synth: 'room_score', loop: true, volume: 0.28 },
  wood_creak: { file: '/audio/design/wood_creak.mp3', synth: 'wood_creak', spatial: true, volume: 0.35 },
  iron_creak: { file: '/audio/design/iron_creak.mp3', synth: 'iron_creak', spatial: true, volume: 0.35 },
  breath_tense: { file: '/audio/design/breath_tense.mp3', synth: 'breath_tense', volume: 0.28 },
  rc_knock: { file: '/audio/roll-call/rc_knock.wav', synth: 'signal', spatial: true },
  rc_ball: { file: '/audio/roll-call/rc_ball.wav', synth: 'signal', spatial: true },
  rc_ring: { file: '/audio/roll-call/rc_ring.wav', synth: 'signal', spatial: true },
  rc_key: { file: '/audio/roll-call/rc_key.wav', synth: 'signal', spatial: true },
  rc_wheel: { file: '/audio/roll-call/rc_wheel.wav', synth: 'signal', spatial: true },
  rc_squeak: { file: '/audio/roll-call/rc_squeak.wav', synth: 'signal', spatial: true },
  rc_scrape: { file: '/audio/roll-call/rc_scrape.wav', synth: 'signal', spatial: true },
  rc_whistle: { file: '/audio/roll-call/rc_whistle.wav', synth: 'signal', spatial: true },
  rc_bells: { file: '/audio/roll-call/rc_bells.wav', synth: 'signal', spatial: true },
  hum: { synth: 'hum', loop: true, spatial: true },
  tube_tick: { synth: 'tube_tick', spatial: true },
  signal: { synth: 'signal', spatial: true },
  footstep: { synth: 'footstep', spatial: true, volume: 0.5 },
  anklets: { synth: 'anklets', spatial: true, volume: 0.7 },
  train_horn: { synth: 'train_horn', spatial: true, volume: 0.9 },
  capture_hit: { synth: 'capture_hit', volume: 0.75 },
  cassette_click: { synth: 'cassette_click', spatial: true, volume: 0.6 },
  cassette_hiss: { synth: 'cassette_hiss', loop: true, volume: 0.35 },
  radio_static: { synth: 'radio_static', loop: true, volume: 0.3 },
  fan_ceiling: { synth: 'fan_ceiling', loop: true, volume: 0.25 },
  footstep_wood: { synth: 'footstep_wood', spatial: true, volume: 0.5 },
  knock_three: { synth: 'knock_three', volume: 0.4 },
  train_pass: { synth: 'train_pass', volume: 0.45 },
  paper_burn: { synth: 'paper_burn', volume: 0.28 },
  house_score: { file: '/audio/house/rain_score.ogg', synth: 'night_drone', loop: true, volume: 0.28 },
  house_rain: { file: '/audio/house/outdoor_rain.wav', synth: 'rain', loop: true },
  house_rain_indoor: { file: '/audio/house/indoor_rain_soft.wav', synth: 'rain_indoor', loop: true },
  house_boy_laugh: { file: '/audio/house/voices/house_032.wav', synth: 'breath_tense', spatial: true, volume: 0.48 },
  house_engine_idle: { file: '/audio/house/details/engine-idle.wav', synth: 'hum', spatial: true, loop: true, volume: 0.65 },
  house_engine_stop: { file: '/audio/house/details/engine-stop.wav', synth: 'train_pass', spatial: true, volume: 0.65 },
  house_ignition: { file: '/audio/house/details/ignition.wav', synth: 'tube_tick', spatial: true, volume: 0.65 },
  house_car_door: { file: '/audio/house/details/car-door.wav', synth: 'iron_creak', spatial: true, volume: 0.65 },
  house_phone: { file: '/audio/house/details/phone.wav', synth: 'tube_tick', spatial: true, volume: 0.4 },
  house_cloth: { file: '/audio/house/details/cloth.wav', synth: 'breath_tense', spatial: true, volume: 0.5 },
  house_girl_cry: { file: '/audio/house/details/girl-cry.wav', synth: 'breath_tense', spatial: true, volume: 0.7 },
  house_paper: { file: '/audio/house/details/paper.wav', synth: 'paper_burn', spatial: true, volume: 0.5 },
  house_door_creak: { file: '/audio/house/details/door-creak.wav', synth: 'wood_creak', spatial: true, volume: 0.65 },
  house_door_latch: { file: '/audio/house/details/door-latch.wav', synth: 'wood_creak', spatial: true, volume: 0.6 },
  house_light_cut: { file: '/audio/house/details/light-cut.wav', synth: 'tube_tick', spatial: true, volume: 0.4 },
  house_wood_stress: { file: '/audio/house/details/wood-stress.wav', synth: 'wood_creak', spatial: true, volume: 0.65 },
  house_breath: { file: '/audio/house/details/breath.wav', synth: 'breath_tense', spatial: true, volume: 0.28 },
  ...Object.fromEntries([1, 2, 3].flatMap(take => [
    [`house_step_wet_${take}`, { file: `/audio/house/details/wet-step-${take}.wav`, synth: 'footstep', spatial: true, volume: 0.62 }],
    [`house_step_wood_${take}`, { file: `/audio/house/details/wood-step-${take}.wav`, synth: 'footstep_wood', spatial: true, volume: 0.62 }],
  ])),
}

for (const asset of LIBRARY) SOUNDS[asset.id] = { file: asset.file, synth: asset.synth, loop: asset.loop, spatial: asset.spatial, volume: asset.volume }
