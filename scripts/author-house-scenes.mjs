// Initial authoring source. After visual approval, nudge the canonical scene JSON in Studio.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { validateScene } from '../src/cinematic/validate.ts'

const folder = 'src/scenes/house-in-rain'
const shot = (id, duration, from, lookAt, fov, fovPortrait, type = 'slow_push', extra = {}) => ({ id, type, duration, from, lookAt, fov, fovPortrait, ...extra })
const entity = (at, target, position, extra = {}) => ({ at, action: 'entity', target, visible: true, position, ...extra })
const keep = (at, target, extra) => ({ at, action: 'entity', target, visible: true, keep: true, ...extra })
const sfx = (at, sound, volume, position) => ({ at, action: 'sfx', sound, volume, position })
const porch = [1.3, 2.3, -4.28]
const outsideAudio = { ambience: [{ sound: 'house_rain', volume: .5 }, { sound: 'night_drone', volume: .12 }], music: 'house_score', backgroundVolume: .65, ducking: .28 }
const insideAudio = { ambience: [{ sound: 'house_rain_indoor', volume: .35 }, { sound: 'night_drone', volume: .1 }], music: 'house_score', backgroundVolume: .65, ducking: .28 }
const outdoorLight = { ambientIntensity: .4, fogDensity: .03, exposure: .98, moon: .32, gi: .34 }
const insideLight = { ambientIntensity: .8, fogDensity: .012, exposure: 1.05 }
const outsideProps = { rain: { enabled: true, count: 3000, wind: [.7, .15] } }
const photoProps = { ...outsideProps, house: { photo: true } }
const rendering = { profile: 'performance', renderScale: 1.25, antialias: 'smaa', shadowMapSize: 512, bloom: { enabled: true, intensity: .23, threshold: 1 }, grain: { opacity: .12 } }
const scenes = []
const add = (sceneId, duration, shots, cues, audio = outsideAudio, lighting = outdoorLight, props = outsideProps) => {
  const config = { sceneId, environment: 'house-rain', duration, shots, lighting, audio, cues, props, rendering }
  const total = shots.reduce((sum, shot) => sum + shot.duration, 0)
  if (Math.abs(total - duration) > .001) throw Error(`${sceneId}: ${total}s shots vs ${duration}s duration`)
  const errors = validateScene(config)
  if (errors.length) throw Error(errors.join('\n'))
  scenes.push(config)
}
add('house_arrival', 25, [
  shot('headlights', 4.8, [.8, .48, 19], [1.6, 1.05, 10], 36, 55, 'track_lateral', { to: [-.3, .5, 14.8] }),
  shot('ignition', 4.2, [2.5, 1.22, 10.9], [1.8, 1.12, 8.4], 30, 45, 'static', { eyeLight: .55 }),
  shot('no_service', 3.7, [1.51, 1.43, 11.46], [1.65, 1.16, 10.55], 34, 49, 'slow_push', { to: [1.55, 1.39, 11.29], eyeLight: .6 }),
  shot('out_in_the_rain', 4.3, [4.4, 1.7, 9.2], [1.1, .8, 3.4], 38, 55, 'slow_push', { to: [3.5, 1.62, 7.6] }),
  shot('the_house', 4.7, [1.8, 1.65, 4.6], [0, 3.3, -8], 39, 62, 'slow_push', { to: [1.2, 1.65, 2.7] }),
  shot('invitation', 3.3, [-2.7, 1.63, .3], [0, 1.02, -5], 36, 52, 'slow_push', { to: [-2.35, 1.56, -.15], eyeLight: .35 }),
], [
  { at: 0, action: 'fade', to: 0, duration: .7 },
  { at: .3, action: 'title', visible: true }, { at: 4.5, action: 'title', visible: false },
  { at: 0, action: 'light', target: 'porch_lamp', mode: 'on' },
  entity(0, 'house_car', [1.6, 0, 9.5], { from: [1.6, 0, 16], speed: 1.7, rotationY: Math.PI }),
  entity(0, 'house_player', [2, .42, 9.35], { rotationY: Math.PI, anim: 'sit' }),
  entity(0, 'house_mother', [-.06, .18, -5.1], { rotationY: 0, anim: 'wave', smile: true }),
  entity(0, 'house_girl', [-.91, .18, -4.92], { rotationY: 0, anim: 'idle' }),
  entity(0, 'house_boy', [.87, .18, -5], { rotationY: 0, anim: 'idle' }),
  { at: 0, action: 'entity', target: 'house_phone', visible: false },
  { at: 5.8, action: 'ambience', sound: 'house_rain', volume: .38, fade: 1.3 },
  sfx(5.5, 'tube_tick', .45, [1.7, 1, 9.8]), sfx(7.1, 'tube_tick', .36, [1.7, 1, 9.8]),
  { at: 9, action: 'entity', target: 'house_phone', visible: true }, sfx(9.1, 'radio_static', .13),
  { at: 14.9, action: 'entity', target: 'house_phone', visible: false },
  entity(12.8, 'house_player', [3, 0, 9.9], { rotationY: Math.PI, anim: 'idle' }),
  entity(13, 'house_player', [0, 0, 4.5], { from: [3, 0, 9.9], speed: 1.35 }),
  entity(17, 'house_player', [0, 0, 1], { from: [0, 0, 4.5], speed: .9 }),
  keep(21, 'house_mother', { anim: 'idle' }),
  entity(21, 'house_player', [0, 0, -2.1], { from: [0, 0, 1], speed: .8 }),
])

add('house_warning', 20, [
  shot('the_three', 5.5, [-2.4, 1.55, .4], [0, 1.05, -5.05], 34, 51, 'slow_push', { to: [-1.8, 1.48, -.15], eyeLight: .45 }),
  shot('harmless_line', 4.8, [1.7, 1.66, -1.1], [0, 1.35, -5.08], 29, 44, 'slow_push', { to: [1.55, 1.58, -1.45], eyeLight: .5 }),
  shot('the_girls_eyes', 4.2, [-1.64, 1.18, -2.55], [-.91, 1.06, -4.92], 31, 44, 'slow_push', { to: [-1.64, 1.18, -2.72], eyeLight: .85 }),
  shot('dont_enter', 2.9, [-1.64, 1.18, -2.72], [-.91, 1.06, -4.92], 29, 42, 'static', { eyeLight: .85 }),
  shot('the_decision', 2.6, [.3, 1.6, .9], [0, 1.1, -4.95], 36, 51, 'pull_back', { to: [.5, 1.67, 1.45], eyeLight: .4 }),
], [
  { at: 0, action: 'light', target: 'porch_lamp', mode: 'on' },
  entity(0, 'house_player', [0, 0, -2.1], { rotationY: Math.PI, visible: false }),
  entity(17.4, 'house_player', [-.55, 0, -1.9], { rotationY: Math.PI }),
  entity(0, 'house_mother', [-.06, .18, -5.1], { rotationY: 0, anim: 'idle', smile: true }),
  entity(0, 'house_girl', [-.91, .18, -4.92], { rotationY: 0, anim: 'idle' }),
  entity(0, 'house_boy', [.87, .18, -5], { rotationY: 0, anim: 'idle', smile: true }),
  entity(0, 'house_car', [1.6, 0, 9.5], { rotationY: Math.PI }),
  { at: 0, action: 'entity', target: 'house_note', visible: false },
  { at: 0, action: 'entity', target: 'house_phone', visible: false },
  keep(10.4, 'house_girl', { headYaw: .05 }), keep(14.1, 'house_girl', { anim: 'mouth' }),
  keep(17.4, 'house_girl', { anim: 'idle', headYaw: 0 }),
])

add('house_trap', 22, [
  shot('threshold', 5.5, [1.65, 1.68, -2.4], [0, 1.03, 1.8], 36, 53, 'slow_push', { to: [1.18, 1.65, -2.9], eyeLight: .35 }),
  shot('door_closed', 2.6, [-1.5, 1.3, -2.2], [0, 1.04, 2.4], 38, 54, 'slow_push', { to: [-1.2, 1.25, -2.5] }),
  shot('no_lights', 3.2, [0, 1.62, -2.1], [0, 1.2, .9], 42, 61, 'static', { eyeLight: .18 }),
  shot('behind_you', 3.5, [1.08, 1.65, -2.4], [.1, 1.42, 1.2], 34, 49, 'slow_push', { to: [.84, 1.58, -2.9], eyeLight: .38 }),
  shot('black_eyes', 4.5, [.58, 1.62, -1.3], [.15, 1.46, 1.2], 28, 42, 'slow_push', { to: [.46, 1.57, -1.73], eyeLight: .65 }),
  shot('into_the_floor', 2.7, [0, 1.18, -2.1], [0, .22, -.45], 40, 57, 'focus', { lookAtTo: [0, -.42, -.45], eyeLight: .3 }),
], [
  { at: 0, action: 'light', target: 'hall_lamp', mode: 'on' },
  { at: 0, action: 'fade', to: 0, duration: .45 },
  entity(0, 'house_player', [0, 0, -1], { from: [0, 0, 2.1], speed: .65, rotationY: Math.PI }),
  { at: 0, action: 'entity', target: 'house_mother', visible: false },
  entity(0, 'house_door', [-.59, 0, 2.47], { rotationY: -1.12 }),
  keep(4.8, 'house_door', { rotationY: 0 }), sfx(5.4, 'wood_creak', .5, [0, 1.2, 2.47]),
  { at: 5.8, action: 'light', target: 'hall_lamp', mode: 'flicker' },
  { at: 6.4, action: 'light', target: 'hall_lamp', mode: 'off' },
  sfx(6.5, 'house_boy_laugh', .48, [0, 1.1, 2.4]),
  entity(7.4, 'house_mother', [.15, 0, 1.2], { rotationY: Math.PI, anim: 'idle', face: true, smile: false }),
  entity(10.7, 'house_player', [0, 0, -.45], { rotationY: 0, anim: 'idle' }),
  sfx(16.5, 'iron_creak', .24, [0, -.3, -.45]),
  entity(17.3, 'house_hand_l', [-.28, -.14, -.45], { from: [-.28, -.65, -.45], speed: .45 }),
  entity(17.3, 'house_hand_r', [.28, -.14, -.45], { from: [.28, -.65, -.45], speed: .45 }),
  sfx(18.5, 'capture_hit', .6, [0, 0, -.45]),
  entity(18.5, 'house_player', [0, -.78, -.45], { from: [0, 0, -.45], speed: .43, rotationY: 0 }),
  { at: 18.6, action: 'fade', to: 1, duration: 2.6 },
], insideAudio, insideLight, { house: { interior: true }, rain: { enabled: false } })

add('house_refuse', 25, [
  shot('step_back', 4.2, [-1.3, 1.6, 1], [0, 1.25, -4.9], 36, 52, 'pull_back', { to: [-1.6, 1.65, 2], eyeLight: .45 }),
  shot('get_inside', 4.3, [1.28, 1.6, -1.7], [0, 1.45, -5.08], 30, 44, 'slow_push', { to: [1.17, 1.53, -2.05], eyeLight: .6 }),
  shot('the_note', 5.6, [-1.9, 1.25, 2.2], [-.3, .86, -1.6], 40, 58, 'track_lateral', { to: [-1.25, 1.18, 2.1], eyeLight: .45 }),
  shot('run', 4.9, [1.8, 1.52, -.1], [0, .9, 6.6], 42, 60, 'pull_back', { to: [1.4, 1.45, 3.3], eyeLight: .4 }),
  shot('the_boys_call', 6, [2, 1.6, .2], [.8, 1.13, -5], 35, 50, 'slow_push', { to: [1.55, 1.46, -.45], eyeLight: .6 }),
], [
  { at: 0, action: 'light', target: 'porch_lamp', mode: 'on' },
  entity(0, 'house_player', [0, 0, -2.6], { rotationY: Math.PI }),
  entity(0, 'house_mother', [-.06, .18, -5.1], { rotationY: 0, anim: 'idle', smile: false }),
  entity(0, 'house_girl', [-.91, .18, -4.92], { rotationY: 0, anim: 'idle' }),
  { at: 0, action: 'entity', target: 'house_boy', visible: false },
  entity(0, 'house_car', [1.6, 0, 9.5], { rotationY: Math.PI }),
  entity(0, 'house_note', [-.91, .9, -4.92], { visible: false }),
  { at: 0, action: 'entity', target: 'house_phone', visible: false },
  entity(.5, 'house_player', [0, 0, -1.5], { from: [0, 0, -2.6], speed: .65, rotationY: Math.PI }),
  entity(6.8, 'house_girl', [-.62, 0, -.95], { from: [-.91, .18, -4.92], speed: 1.25, anim: 'walk' }),
  entity(7.8, 'house_note', [-.14, 1.02, .8], { from: [-.7, .9, -1.35], speed: 2.35 }),
  { at: 9.5, action: 'entity', target: 'house_note', visible: false },
  entity(10.4, 'house_player', [0, 0, 7.3], { from: [0, 0, -1.5], speed: 1.1, rotationY: 0 }),
  entity(13.3, 'house_player', [0, 0, 9.1], { from: [0, 0, 7.3], speed: 3.1, rotationY: 0 }),
  keep(15, 'house_girl', { anim: 'idle' }), entity(15.8, 'house_boy', [.87, .18, -5], { rotationY: 0 }),
  entity(18.9, 'house_player', [0, 0, 3.2], { from: [0, 0, 9.1], speed: 2.9, rotationY: Math.PI }),
  sfx(22, 'breath_tense', .2),
])

add('house_reveal', 10, [
  shot('boy_with_a_photograph', 4, [1.8, 1.55, -.3], [.87, .95, -4.92], 33, 48, 'slow_push', { to: [1.58, 1.38, -.8], eyeLight: .55 }),
  shot('twenty_years_old', 6, [1.18, 1.03, -3.5], [.87, .77, -4.93], 30, 43, 'slow_push', { to: [1.15, 1.01, -3.68], eyeLight: .65 }),
], [
  { at: 0, action: 'light', target: 'porch_lamp', mode: 'on' },
  entity(0, 'house_boy', [.87, .18, -5], { rotationY: 0, smile: true }),
  { at: 0, action: 'entity', target: 'house_mother', visible: false },
  { at: 0, action: 'entity', target: 'house_girl', visible: false },
  { at: 0, action: 'entity', target: 'house_car', visible: false },
  entity(0, 'house_player', [0, 0, 1.1], { rotationY: Math.PI }),
  { at: 0, action: 'entity', target: 'house_note', visible: false },
  { at: 0, action: 'entity', target: 'house_phone', visible: false },
], outsideAudio, outdoorLight, photoProps)

const photoShots = [
  shot('four_people', 5, [1.18, 1.03, -3.5], [.87, .77, -4.93], 29, 42, 'slow_push', { to: [1.15, 1.01, -3.68], eyeLight: .7 })
,
  shot('the_warning', 5, [.93, .94, -4.11], [.87, .77, -4.93], 29, 42, 'slow_push', { to: [.91, .92, -4.2], eyeLight: .7 }),
]
const photoCues = [
  { at: 0, action: 'light', target: 'porch_lamp', mode: 'on' },
  entity(0, 'house_boy', [.87, .18, -5], { rotationY: 0, smile: true }),
  entity(0, 'house_player', [0, 0, 1.1], { rotationY: Math.PI }),
  { at: 0, action: 'entity', target: 'house_mother', visible: false }, { at: 0, action: 'entity', target: 'house_girl', visible: false },
  { at: 0, action: 'entity', target: 'house_car', visible: false }, { at: 0, action: 'entity', target: 'house_note', visible: false },
  { at: 0, action: 'entity', target: 'house_phone', visible: false },
]
add('house_cliffhanger', 10, photoShots, photoCues, outsideAudio, outdoorLight, { ...photoProps, house: { photo: true, photoBack: { at: 5 } } })
add('house_decision', 5, [shot('your_next_choice', 5, [.98, 1.1, -3.9], [.87, .88, -4.95], 33, 47, 'pull_back', { to: [1.2, 1.3, -3.45], eyeLight: .5 })], photoCues, outsideAudio, outdoorLight, { ...photoProps, house: { photo: true, photoBack: true } })
add('house_episode_end', 5, [shot('episode_one_complete', 5, [1.8, 1.7, .7], [0, 1.1, -4.8], 35, 51, 'pull_back', { to: [2.2, 1.85, 2.1], eyeLight: .35 })], photoCues, outsideAudio, outdoorLight, { ...photoProps, house: { photo: true, photoBack: true } })

mkdirSync(folder, { recursive: true })
for (const config of scenes) {
  const file = `${folder}/${config.sceneId}.json`
  if (existsSync(file) && !process.argv.includes('--revise-unapproved')) throw Error(`Refusing to overwrite ${file}; edit the reviewed scene JSON directly.`)
  writeFileSync(file, JSON.stringify(config, null, 2) + '\n', { flag: process.argv.includes('--revise-unapproved') ? 'w' : 'wx' })
  console.log('Authored', file)
}
