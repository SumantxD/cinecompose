import type { SoundLayer } from './synthesis.ts'

export const AUDIO_LIBRARY_VERSION = 1
export const LIBRARY_ROOT = '/audio/library-v1'
export const LIBRARY_ASSET_COUNT = 217

export const AUDIO_CATEGORIES = [
  { id: 'music', label: 'Background music', purpose: 'Dark ambient, orchestral, psychological and folk-horror stems.' },
  { id: 'ambience', label: 'Environmental ambience', purpose: 'Wind, rain, forest, rooms, traffic and water.' },
  { id: 'foley', label: 'Character foley', purpose: 'Surface-specific steps, cloth and object interactions.' },
  { id: 'emotion', label: 'Character emotions', purpose: 'Breath and vocal studies; appropriate performance still required.' },
  { id: 'creature', label: 'Creature & presence', purpose: 'Whispers, breathing, movement and the Woman’s reserved payal.' },
  { id: 'suspense', label: 'Suspense', purpose: 'Irregular hearts, drones, pressure and reversed risers.' },
  { id: 'cinematic', label: 'Cinematic effects', purpose: 'Whooshes, impacts, transitions and restrained stingers.' },
  { id: 'jumpscare', label: 'Jumpscares', purpose: 'Explicitly scheduled multi-layer shock, never random spam.' },
  { id: 'weather', label: 'Weather & disasters', purpose: 'Thunder, storm, earth movement and fire studies.' },
  { id: 'silence', label: 'Silence & transitions', purpose: 'Room bleed and fading tails; silence lives in the score plan.' },
] as const
export type AudioCategory = typeof AUDIO_CATEGORIES[number]['id']
export const MUSIC_FAMILIES = ['dread', 'folk', 'orchestral', 'psychological'] as const
export type MusicFamily = typeof MUSIC_FAMILIES[number]
export const MUSIC_STEMS = ['air', 'dissonance', 'pulse', 'strings'] as const
export type MusicStem = typeof MUSIC_STEMS[number]
export const PULSE_BPM: Record<MusicFamily, number> = { dread: 60, folk: 62.4, orchestral: 64.8, psychological: 67.2 }
export type SoundPhase = 'normal' | 'suspicion' | 'investigation' | 'fear' | 'chase' | 'silence' | 'jumpscare' | 'aftermath'
export type MusicState = SoundPhase

export interface LibraryAsset {
  id: string
  file: string
  title: string
  description: string
  category: AudioCategory
  tags: string[]
  source: 'original-synthesis'
  sourceModel: 'layer-gen-v1'
  duration: number
  channels: 1 | 2
  loop: boolean
  spatial: boolean
  volume: number
  synth: string
  voiceStudy?: boolean
  variationGroup?: string
  variant?: number
  family?: MusicFamily
  stem?: MusicStem
  role?: 'aarav' | 'woman' | 'presence' | 'monster'
  layers: SoundLayer[]
}

type Draft = Omit<LibraryAsset, 'file' | 'source' | 'sourceModel' | 'synth'>
const assets: LibraryAsset[] = []
const fallback: Record<AudioCategory, string> = { music: 'crossing_score', ambience: 'rain_body', foley: 'footstep', emotion: 'breath_tense', creature: 'night_drone', suspense: 'night_drone', cinematic: 'iron_creak', jumpscare: 'capture_hit', weather: 'train_pass', silence: 'night_drone' }
const slug = (s: string) => s.replace(/[^a-z0-9]+/g, '-')
function put(draft: Draft) {
  const asset: LibraryAsset = { ...draft, file: `${LIBRARY_ROOT}/${draft.category}/${slug(draft.id)}.wav`, source: 'original-synthesis', sourceModel: 'layer-gen-v1', synth: fallback[draft.category] }
  assets.push(asset)
}
const layer = (kind: SoundLayer['kind'], frequency: number, duration: number, gain: number, extra: Partial<SoundLayer> = {}): SoundLayer => ({ kind, frequency, duration, gain, at: 0, envelope: 'decay', ...extra })
const pad = (n: number) => String(n + 1).padStart(2, '0')

const roots: Record<MusicFamily, number> = { dread: 41.203, folk: 55, orchestral: 36.708, psychological: 46.249 }
const familyHue: Record<MusicFamily, string[]> = { dread: ['dark ambient', 'low harmonic field'], folk: ['folk horror', 'detuned wood strings'], orchestral: ['orchestral horror', 'bowed low register'], psychological: ['psychological tension', 'unstable tuning'] }
const stemDescriptions: Record<MusicStem, string> = { air: 'Air bed · foundation pressure, restrained and unbusy.', dissonance: 'Dissonance · detuned overtones and unstable texture.', pulse: 'Pulse · irregular low motion for investigation, fear or chase.', strings: 'Tonal layer · sparse bowed/wooden phrases, not the Woman’s motif.' }
for (const [familyIndex, family] of MUSIC_FAMILIES.entries()) for (const [stemIndex, stem] of (['air', 'dissonance', 'pulse', 'strings'] as MusicStem[]).entries()) {
  const f = roots[family] * (stem === 'strings' ? 2 : 1)
  const id = `theme_${family}_${stem}`
  const layers: SoundLayer[] = stem === 'air'
    ? [layer('tone', f, 24, .42, { envelope: 'sustain', harmonics: [1, .18, .08], pan: -.16, seed: 101 + familyIndex }), layer('air', 290 + familyIndex * 110, 24, .16, { envelope: 'sustain', pan: .26, roughness: .5, seed: 111 + familyIndex })]
    : stem === 'dissonance'
      ? [layer('tone', f * 1.414, 24, .21, { envelope: 'sustain', harmonics: [1, .3, .16], frequencyTo: f * 1.426, pan: .22, seed: 122 + familyIndex }), layer('air', 980 + familyIndex * 150, 24, .11, { envelope: 'sustain', pan: -.32, seed: 123 + familyIndex })]
      : stem === 'pulse'
        ? [layer('heartbeat', 54 + familyIndex * 3, 24, .34, { envelope: 'sustain', rate: 1 + familyIndex * .04, seed: 131 + familyIndex }), layer('air', 110, 24, .08, { envelope: 'sustain', rate: .42, seed: 133 + familyIndex })]
        : [0, 1.125, 1.333, 1.25, 1.5, 1.125].map((ratio, i) => layer(family === 'folk' ? 'wood' : 'tone', f * ratio, 4.3, .095, { at: i * 4, envelope: 'breath', harmonics: [1, .29, .11], frequencyTo: f * ratio * (1 + familyIndex * .003), pan: i % 2 ? .28 : -.25, seed: 142 + i }))
  put({ id, title: `${family[0].toUpperCase() + family.slice(1)} / ${stem}`, description: `${familyHue[family].join(' · ')}. ${stemDescriptions[stem]}`, category: 'music', tags: [...familyHue[family], 'adaptive', stem], duration: 24, channels: 2, loop: true, spatial: false, volume: .42, family, stem, layers })
  if (stemIndex === 0) put({ id: `theme_${family}_release`, title: `${family} / release tail`, description: 'A short authored release for the aftermath, with environmental space left intact.', category: 'music', tags: [...familyHue[family], 'aftermath', 'transition'], duration: 3.2, channels: 2, loop: false, spatial: false, volume: .23, family, layers: [layer('tone', f, 3.2, .22, { harmonics: [1, .17, .06], pan: -.15, seed: 152 + familyIndex }), layer('air', 360, 3.2, .08, { pan: .26, seed: 153 + familyIndex })] })
}

const environments = [
  ['open_wind', 'Open road wind', 'air', 270, 'wind,road,open'], ['corridor_wind', 'Corridor air', 'air', 145, 'wind,indoor,corridor'],
  ['steady_rain', 'Steady rain', 'noise', 2800, 'rain,weather,outdoor'], ['forest_night', 'Forest night', 'air', 660, 'forest,wind,insects'],
  ['close_insects', 'Close night insects', 'tone', 3180, 'insects,forest,near'], ['empty_building', 'Empty building room tone', 'wood', 82, 'building,room,abandoned'],
  ['far_traffic', 'Faraway traffic', 'air', 190, 'traffic,road,distant'], ['far_water', 'Distant running water', 'noise', 1900, 'water,river,outdoor'],
] as const
for (const [i, [kind, title, sound, frequency, tagText]] of environments.entries()) for (let v = 0; v < 3; v++) {
  const layers: LayerInput[] = [layer(sound, frequency * (1 + v * .045), 12, .23, { envelope: 'sustain', pan: -.24 + v * .21, roughness: .65, seed: 201 + i * 11 + v }), layer('air', 85 + i * 45, 12, .065, { envelope: 'sustain', pan: .3, rate: .11 + v * .025, seed: 209 + i * 11 + v })]
  if (kind === 'close_insects') layers.push(layer('tone', frequency * 1.014, 12, .075, { envelope: 'sustain', harmonics: [.6, .22, .03], rate: .36 + v * .07, pan: .5, seed: 214 + v }))
  if (kind === 'forest_night') layers.push(layer('tone', 2930 + v * 160, 12, .035, { envelope: 'sustain', harmonics: [.7, .1, .04], rate: .31, pan: -.6, seed: 217 + v }))
  put({ id: `amb_${kind}_${pad(v)}`, title: `${title} · bed ${v + 1}`, description: 'A restrained, stereo environmental layer; mix by place rather than piling every bed together.', category: 'ambience', tags: [...tagText.split(','), 'environment'], duration: 12, channels: 2, loop: true, spatial: false, volume: .23, layers })
}

type LayerInput = SoundLayer
const surfaces = [
  { id: 'asphalt', freq: 1900, body: 96, decay: 'wet road grit' }, { id: 'mud', freq: 700, body: 72, decay: 'soft mud and suction' },
  { id: 'wood', freq: 610, body: 130, decay: 'wooden floor resonance' }, { id: 'metal', freq: 1580, body: 210, decay: 'railway plate resonance' },
] as const
for (const [si, surface] of surfaces.entries()) for (const [gi, gait] of ['walk', 'run', 'creep'].entries()) for (let v = 0; v < 4; v++) {
  const length = gait === 'run' ? .26 : gait === 'creep' ? .52 : .34
  const variation = 1 + (v - 1.5) * .038
  const body = surface.id === 'wood' || surface.id === 'metal' ? 'wood' : 'tone'
  put({ id: `foley_${surface.id}_${gait}_${pad(v)}`, title: `${surface.id} / ${gait} · take ${v + 1}`, description: `${surface.decay}; layered heel/body impact and shoe texture. Event-key variation, not a repeated timer.`, category: 'foley', tags: ['footstep', surface.id, gait, 'aarav'], duration: length, channels: 1, loop: false, spatial: true, volume: .62, role: 'aarav', variationGroup: `footstep:${surface.id}:${gait}`, variant: v, layers: [
    layer(body, surface.body * variation, length, .38, { roughness: gait === 'creep' ? .7 : .38, seed: 301 + si * 41 + gi * 7 + v }),
    layer(surface.id === 'metal' ? 'metal' : 'noise', surface.freq * variation, length * .65, .19, { at: .014 + v * .002, roughness: .35, seed: 303 + si * 41 + gi * 7 + v }),
    layer('air', 1300 + si * 290, length * .55, .12, { at: .067 + v * .003, envelope: 'breath', seed: 305 + si * 41 + gi * 7 + v }),
  ] })
}
const cloth = ['jacket_shift', 'jacket_short', 'bag_move', 'trouser_step', 'shirt_sleeve', 'wet_cloth']
for (const [i, name] of cloth.entries()) put({ id: `cloth_${name}`, title: `Cloth / ${name.replaceAll('_', ' ')}`, description: 'Cloth and bag movement, separate from foot contacts.', category: 'foley', tags: ['cloth', 'movement', 'aarav'], duration: .38 + i * .055, channels: 1, loop: false, spatial: true, volume: .32, role: 'aarav', layers: [layer('noise', 2100 + i * 180, .38 + i * .055, .25, { envelope: 'breath', roughness: .8, seed: 368 + i }), layer('air', 1200, .28 + i * .03, .11, { at: .045, envelope: 'breath', seed: 369 + i })] })
const props = [['door_open', 'wood', 340], ['wood_knock', 'wood', 410], ['drawer_slide', 'wood', 180], ['horse_pickup', 'wood', 560], ['cassette_click', 'metal', 1240], ['cassette_insert', 'wood', 490], ['door_slam', 'wood', 85], ['metal_latch', 'metal', 1600], ['switch_flick', 'metal', 2380], ['paper_rustle', 'noise', 2300], ['paper_tear', 'noise', 3200], ['bag_zip', 'noise', 3800], ['book_close', 'wood', 140], ['chair_shift', 'wood', 220], ['key_turn', 'metal', 1100], ['cup_set_down', 'wood', 280]] as const
for (const [i, [name, kind, frequency]] of props.entries()) {
  const d = .23 + (i % 4) * .1
  put({ id: `prop_${name}`, title: `Object / ${name.replaceAll('_', ' ')}`, description: 'Layered object contact with material-dependent body and transient.', category: 'foley', tags: ['object', name, 'interaction', String(kind)], duration: d, channels: 1, loop: false, spatial: true, volume: .46, layers: [layer(kind, frequency, d, .31, { seed: 401 + i }), layer('air', 900 + i * 91, d, .09, { at: .024, envelope: 'breath', seed: 402 + i })] })
}

for (const [i, emotion] of ['breathing_calm', 'breathing_tense', 'gasp', 'cry', 'laugh', 'scream'].entries()) for (let v = 0; v < 2; v++) {
  const crying = i >= 3, d = i === 0 || i === 1 ? 2.5 + v * .3 : 1.1 + v * .4
  put({ id: `emotion_${emotion}_${pad(v)}`, title: `${emotion.replaceAll('_', ' ')} · study ${v + 1}`, description: 'Synthetic vocal research—not a suitable performance for Meera or the Woman.', category: 'emotion', tags: ['breath', emotion, 'voice-study', 'requires-performance'], duration: d, channels: 1, loop: false, spatial: true, volume: .25, voiceStudy: true, layers: [layer('voice', (crying ? 155 : 96) * (1 + v * .07), d, .26, { envelope: 'breath', rate: i === 3 ? 5.8 : i === 4 ? 4.1 : .32, roughness: i < 2 ? .9 : .42, seed: 451 + i * 7 + v }), layer('air', 1700, d, .16, { envelope: 'breath', pan: v ? .12 : -.12, seed: 452 + i * 7 + v })] })
}
for (const [i, name] of ['distant_whisper', 'unnatural_breath', 'low_growl', 'body_drag', 'unknown_distortion'].entries()) for (let v = 0; v < 3; v++) {
  const d = 1.8 + v * .35
  put({ id: `presence_${name}_${pad(v)}`, title: `${name.replaceAll('_', ' ')} · ${v + 1}`, description: 'Generic other-presence research. Does not represent the Woman; her bell, anklets and stillness remain reserved.', category: 'creature', tags: ['presence', name, 'spatial', ...(i < 2 ? ['voice-study'] : [])], duration: d, channels: 1, loop: false, spatial: true, volume: .27, role: i === 2 || i === 3 ? 'monster' : 'presence', voiceStudy: i < 2, layers: [layer(i === 3 ? 'wood' : 'voice', 61 + i * 24 + v * 4, d, i === 2 ? .43 : .27, { envelope: 'breath', roughness: .7 + v * .06, frequencyTo: 59 + i * 24, seed: 501 + i * 8 + v }), layer('air', 520 + i * 160, d, .17, { at: .08, envelope: 'breath', seed: 502 + i * 8 + v })] })
}
for (let i = 0; i < 6; i++) put({ id: `woman_payal_${pad(i)}`, title: `Payal / her step · take ${i + 1}`, description: 'The Woman’s reserved ankle bells. Follow Aarav’s contacts; never use as random ghost decoration.', category: 'creature', tags: ['woman', 'payal', 'anklets', 'reserved'], duration: .29 + (i % 2) * .035, channels: 1, loop: false, spatial: true, volume: .46, role: 'woman', variationGroup: 'payal:step', variant: i, layers: [layer('metal', 1920 * (1 + i * .012), .29 + (i % 2) * .035, .28, { harmonics: [1, .3, .12], seed: 554 + i }), layer('metal', 3410 * (1 + i * .008), .16, .1, { at: .037 + i * .002, seed: 555 + i })] })

for (let i = 0; i < 8; i++) put({ id: `heart_pressure_${pad(i)}`, title: `Heart / pressure ${Math.floor(i / 2) + 1} · take ${i % 2 + 1}`, description: 'Lub–dub variations with bounded irregular timing, not a perfect metronome.', category: 'suspense', tags: ['heartbeat', 'fear', 'aarav'], duration: 2.8, channels: 1, loop: false, spatial: false, volume: .29, variationGroup: `heart:${Math.floor(i / 2)}`, variant: i % 2, layers: [layer('heartbeat', 53 + i % 2 * 4, 2.8, .38, { envelope: 'sustain', rate: .8 + Math.floor(i / 2) * .22, seed: 601 + i }), layer('air', 105, 2.8, .035, { envelope: 'sustain', seed: 602 + i })] })
for (let i = 0; i < 3; i++) put({ id: `pressure_drone_${pad(i)}`, title: `Pressure drone · ${i + 1}`, description: 'A restrained, non-melodic pressure layer for investigation.', category: 'suspense', tags: ['drone', 'tension', 'investigation'], duration: 14, channels: 2, loop: true, spatial: false, volume: .22, layers: [layer('tone', 47 + i * 9, 14, .28, { envelope: 'sustain', frequencyTo: 48 + i * 9, harmonics: [1, .15, .07], pan: -.15, seed: 621 + i }), layer('air', 370 + i * 190, 14, .13, { envelope: 'sustain', pan: .25, seed: 622 + i })] })
for (let i = 0; i < 3; i++) put({ id: `pressure_rise_${pad(i)}`, title: `Rising pressure · ${i + 1}`, description: 'A slow forward rise with a safe release tail; timing belongs to the edit.', category: 'suspense', tags: ['tension', 'riser'], duration: 3.2, channels: 2, loop: false, spatial: false, volume: .25, layers: [layer('tone', 72, 3.2, .2, { frequencyTo: 241 + i * 46, envelope: 'rise', seed: 641 + i }), layer('air', 1500, 2.8, .14, { at: .3, envelope: 'rise', pan: .2, seed: 642 + i })] })
for (let i = 0; i < 2; i++) put({ id: `reverse_inward_${pad(i)}`, title: `Reversed inward texture · ${i + 1}`, description: 'A synthetic reversed-motion texture without words or a stolen vocal sample.', category: 'suspense', tags: ['reverse', 'tension', 'texture'], duration: 2.6, channels: 2, loop: false, spatial: false, volume: .21, layers: [layer('reverse', 128 + i * 32, 2.6, .27, { frequencyTo: 740 + i * 120, envelope: 'rise', pan: i ? .4 : -.4, seed: 661 + i }), layer('air', 1300, 2.6, .09, { envelope: 'rise', pan: -.2, seed: 662 + i })] })

for (let i = 0; i < 6; i++) put({ id: `film_whoosh_${pad(i)}`, title: `Camera whoosh · ${i + 1}`, description: 'Material-layered movement for an authored camera transition.', category: 'cinematic', tags: ['whoosh', 'camera', 'transition'], duration: .68 + i * .07, channels: 1, loop: false, spatial: true, volume: .27, layers: [layer('air', 680 + i * 170, .68 + i * .07, .46, { envelope: 'breath', roughness: .6, seed: 701 + i }), layer('reverse', 140 + i * 16, .54 + i * .07, .1, { at: .1, envelope: 'rise', seed: 702 + i })] })
for (let i = 0; i < 4; i++) put({ id: `film_impact_${pad(i)}`, title: `Cinematic impact · ${i + 1}`, description: 'Low body and material hit with a restrained tail, not a random stinger.', category: 'cinematic', tags: ['impact', 'body', 'transition'], duration: 2.4, channels: 1, loop: false, spatial: true, volume: .37, layers: [layer('tone', 85 + i * 9, 2.4, .5, { frequencyTo: 36 + i * 2, roughness: .3, seed: 721 + i }), layer(i % 2 ? 'wood' : 'metal', 520 + i * 190, .43, .32, { roughness: .45, seed: 722 + i }), layer('air', 320, 2.15, .12, { at: .05, seed: 723 + i })] })
for (let i = 0; i < 3; i++) put({ id: `film_stinger_${pad(i)}`, title: `Editorial stinger · ${i + 1}`, description: 'A short dissonant editorial accent; does not replace the Woman’s three-note motif.', category: 'cinematic', tags: ['stinger', 'editorial', 'dissonance'], duration: 1.5, channels: 2, loop: false, spatial: false, volume: .28, layers: [layer('tone', 78 + i * 21, 1.5, .22, { harmonics: [1, .18, .1], frequencyTo: 72 + i * 20, pan: -.2, seed: 741 + i }), layer('metal', 910 + i * 140, .7, .17, { at: .03, pan: .25, seed: 742 + i })] })
for (let i = 0; i < 3; i++) put({ id: `film_transition_${pad(i)}`, title: `Material transition · ${i + 1}`, description: 'An audible bridge with room for an intentional pause.', category: 'cinematic', tags: ['transition', 'silence', 'editorial'], duration: 1.8, channels: 2, loop: false, spatial: false, volume: .22, layers: [layer('wood', 190 + i * 65, 1.8, .18, { seed: 761 + i }), layer('air', 490 + i * 100, 1.6, .16, { at: .1, pan: i % 2 ? .4 : -.4, seed: 762 + i })] })

for (let i = 0; i < 4; i++) put({ id: `shock_composite_${pad(i)}`, title: `Layered shock · ${i + 1}`, description: 'Five layers: reverse swell → body → metal → air → sub/tail. Explicitly scheduled, capped and restrained.', category: 'jumpscare', tags: ['jumpscare', 'impact', 'layered', 'explicit-only'], variationGroup: 'shock:composite', variant: i, duration: 3.8, channels: 1, loop: false, spatial: true, volume: .39, layers: [layer('reverse', 270, .48, .21, { frequencyTo: 1500 + i * 80, envelope: 'rise', seed: 801 + i }), layer('tone', 79, 3.38, .46, { at: .42, frequencyTo: 34 + i * 2, roughness: .28, seed: 802 + i }), layer('metal', 780 + i * 175, 2.4, .24, { at: .43, roughness: .3, seed: 803 + i }), layer('air', 2100, 2.5, .15, { at: .4, roughness: .36, seed: 804 + i }), layer('tone', 39 + i, 3.05, .25, { at: .48, harmonics: [1, .17, .04], seed: 805 + i })] })
for (let i = 0; i < 2; i++) put({ id: `shock_settle_${pad(i)}`, title: `Shock / settling tail · ${i + 1}`, description: 'Low-frequency aftermath under real room tone, without a repeated impact.', category: 'jumpscare', tags: ['aftermath', 'sub', 'tail'], duration: 3.2, channels: 2, loop: false, spatial: false, volume: .17, layers: [layer('tone', 37 + i * 4, 3.2, .27, { harmonics: [1, .14, .04], seed: 821 + i }), layer('air', 130, 3.2, .1, { pan: .2, seed: 822 + i })] })

const weather = [['thunder_distant', 'Distant thunder', 'air', 70], ['thunder_near', 'Near thunder', 'noise', 120], ['storm_front', 'Storm front', 'air', 920], ['storm_rain', 'Heavy rain', 'noise', 2900], ['earth_low', 'Earth rumble', 'tone', 28], ['earth_shift', 'Ground and structure movement', 'wood', 74], ['fire_low', 'Low fire bed', 'air', 1400], ['fire_crackle', 'Fire crackle', 'noise', 3600]] as const
for (const [i, [id, title, kind, freq]] of weather.entries()) for (let v = 0; v < 3; v++) {
  const d = id.includes('storm') || id.startsWith('fire') ? 8 : 4.6
  const layers: SoundLayer[] = [layer(kind, freq * (1 + v * .035), d, .33, { frequencyTo: Math.max(21, freq * .62), envelope: d === 8 ? 'sustain' : 'decay', roughness: .6, seed: 901 + i * 9 + v }), layer('noise', 230 + i * 145, d, .12, { envelope: d === 8 ? 'sustain' : 'decay', pan: v ? .4 : -.4, seed: 902 + i * 9 + v })]
  if (id === 'fire_crackle') for (let p = 0; p < 8; p++) layers.push(layer('wood', 760 + (p % 3) * 300, .035, .11, { at: .19 + p * .83 + v * .027, roughness: .8, seed: 910 + p }))
  put({ id: `${id}_${pad(v)}`, title: `${title} · ${v + 1}`, description: 'Material weather/disaster source for authored environmental events, not automatic story consequences.', category: 'weather', tags: ['weather', id, ...id.startsWith('fire') ? ['fire'] : [], ...id.startsWith('earth') ? ['earthquake'] : [], ...id.startsWith('thunder') ? ['thunder'] : []], duration: d, channels: 2, loop: d === 8, spatial: !id.includes('near'), volume: .29, layers })
}
for (const [i, id] of ['open_air', 'small_room', 'corridor', 'old_floor', 'rail_plate', 'under_bridge', 'bare_wall', 'far_hill'].entries()) {
  const tail = i >= 4
  const profile = tail ? 'Fading room bleed; leave quiet space afterwards.' : 'A short material/reverb tail. Silence itself is a score-plan state, not an empty WAV.'
  put({ id: `space_${id}`, title: `${tail ? 'Room bleed' : 'Lingering tail'} / ${id.replaceAll('_', ' ')}`, description: profile, category: 'silence', tags: ['silence', 'reverb', 'tail', tail ? 'room-bleed' : 'transition', id], duration: tail ? 3.8 : 2.4, channels: 2, loop: false, spatial: false, volume: .16, layers: [layer(tail ? 'air' : 'wood', tail ? 320 : 140 + i * 60, tail ? 3.8 : 2.4, tail ? .12 : .18, { roughness: .6, pan: -.18, seed: 971 + i }), layer('air', 680 + i * 80, tail ? 3.4 : 2.15, .075, { at: .06, roughness: .6, pan: .26, seed: 972 + i })] })
}

if (assets.length !== LIBRARY_ASSET_COUNT) throw Error(`Sound library recipe count ${assets.length}; expected ${LIBRARY_ASSET_COUNT}.`)
if (new Set(assets.map(a => a.id)).size !== assets.length) throw Error('Sound library ids must be unique.')
export const LIBRARY: readonly LibraryAsset[] = assets
export const LIBRARY_BY_ID = new Map(assets.map(a => [a.id, a]))
export const VARIATION_GROUPS = new Map<string, LibraryAsset[]>()
for (const a of assets) if (a.variationGroup) {
  const group = VARIATION_GROUPS.get(a.variationGroup) ?? []
  group.push(a); VARIATION_GROUPS.set(a.variationGroup, group)
}

export const AUDIO_IDENTITIES = [
  { id: 'aarav', label: 'Aarav', signature: 'Aarav’s body, breath, footsteps and heartbeat.', detail: 'Select surface and gait from actual movement; do not loop a generic run while he stands still.', filters: ['aarav', 'foley', 'heartbeat'] },
  { id: 'woman', label: 'The Woman', signature: 'Payal + the three-note bell motif.', detail: 'No growl, scream, chase loop or generic ghost voice. Payal follows his contacts and belongs only to her actual authored presence.', filters: ['woman', 'reserved'] },
  { id: 'presence', label: 'Other presences', signature: 'Spatial environmental distortion and nonverbal research textures.', detail: 'These studies do not establish new canon, and must not borrow the Woman’s signature.', filters: ['presence', 'monster'] },
] as const

export function findVariationGroup(alias: string): string | undefined {
  if (alias === 'footstep') return 'footstep:asphalt:walk'
  if (alias === 'footstep_wood') return 'footstep:wood:walk'
  return LIBRARY_BY_ID.get(alias)?.variationGroup
}
