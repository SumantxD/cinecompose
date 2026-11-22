export type AudioPreset = {
  id: string
  label: string
  note: string
  seconds: string
  fields: Record<string, string>
}

const real = 'no synthetic beeps, polished trailer hits, jump scares, music or loud sub-bass'
const noVoice = 'speech, singing, whispers, breathing, child voice, monster growl, demonic effects'

export const AUDIO_PRESETS: AudioPreset[] = [
  {
    id: 'wet-road-contact', label: 'Wet-road contact', note: 'The Crossing · grounded foley', seconds: '2',
    fields: {
      audio_type: 'sfx',
      prompt: 'One isolated, realistic human boot contact for restrained psychological horror foley.',
      sound_source: 'A worn rubber-soled leather boot on rain-wet rural asphalt.',
      sound_action: 'One measured heel-to-toe step, a small shallow-puddle release and a short natural decay. Not a walking sequence.',
      sound_material: 'Damp leather, gritty wet asphalt and a little shallow rainwater. Close, tactile and unpolished.',
      sound_space: 'A rural Indian road at night, close microphone with restrained natural space. No music or voices.',
      duration_seconds: '2', title: 'kr_crossing_wet_boot', negative_prompt: `${noVoice}, ${real}`,
    },
  },
  {
    id: 'crossing-iron', label: 'LC Gate iron', note: 'Aged railway metal · no impact', seconds: '3',
    fields: {
      audio_type: 'sfx',
      prompt: 'A restrained creak and low metallic resonance from an old rural railway-crossing barrier.',
      sound_source: 'An aging iron railway barrier and its plain mechanical hinge, not a modern motorized gate.',
      sound_action: 'One slow reluctant quarter-turn with a slight gritty stick-slip, followed by low fading resonance. No slam.',
      sound_material: 'Oxidised iron, dry hinge grease and damp air. Natural rough contact, not a musical cinematic tone.',
      sound_space: 'An empty rural railway crossing beside a wet road, with a modest open-air decay.',
      duration_seconds: '3', title: 'kr_lc47_old_iron', negative_prompt: `${noVoice}, ${real}`,
    },
  },
  {
    id: 'monsoon-road', label: 'Monsoon road', note: 'Night air · restrained ambience', seconds: '8',
    fields: {
      audio_type: 'sfx',
      prompt: 'Quiet night ambience on a rural Jharkhand road during the monsoon, spacious and restrained.',
      sound_source: 'Light residual rain moving through sal leaves beside wet asphalt, with distant natural night air.',
      sound_action: 'Sparse uneven drops, a slow subtle shift of wet wind and long empty spaces between details. Sustained ambience, not a rhythmic pattern.',
      sound_material: 'Damp leaves, wet road grit and cool humid air. Real environmental texture, not synthetic wind noise.',
      sound_space: 'An open rural road near an abandoned railway crossing. Wide quiet air; no thunderstorm, heavy traffic or dramatic wash.',
      duration_seconds: '8', title: 'kr_monsoon_road_air', negative_prompt: `speech, singing, voices, insects forming music, dramatic thunder, traffic, ${real}`,
    },
  },
  {
    id: 'payal-motif', label: 'Payal · three notes', note: 'E5 → C5 → B♭4 · her signal', seconds: '5',
    fields: {
      audio_type: 'sfx',
      prompt: 'The Woman’s distant three-note signal: three soft bell tones, E5, C5, then B-flat 4, about 0.62 seconds apart.',
      sound_source: 'One delicate traditional Indian payal anklet bell with a clear, slightly aged metallic timbre. Not church bells or a large temple toll.',
      sound_action: 'Three separate measured rings: E5, C5, B-flat 4. Let the final note sag about three percent flat over a 1.6-second decay. No footstep or walking cadence.',
      sound_material: 'Thin aged brass anklet bells, small and human rather than monumental. Distant and low-passed, never sparkly or cute.',
      sound_space: 'Across an empty rain-dark road, distant with a long restrained reverb tail. In this study, let every note fully decay into silence.',
      duration_seconds: '5', title: 'kr_woman_three_note_signal', negative_prompt: `speech, singing, child voice, laughter, crying, footstep sequence, church organ, loud bells, ${real}`,
    },
  },
  {
    id: 'wooden-horse', label: 'Wooden horse', note: 'Childhood room · hollow wood', seconds: '1.5',
    fields: {
      audio_type: 'sfx',
      prompt: 'One small hollow tap on a worn wooden toy horse in a quiet childhood bedroom.',
      sound_source: 'An old hand-carved solid-wood toy horse resting on a wooden bedside table.',
      sound_action: 'A fingertip gently touches the horse’s wooden leg and releases it against the tabletop with one small settling knock. No impact or breakage.',
      sound_material: 'Dry worn wood with a slightly hollow body, rubbed edges and a matte tabletop contact. Close and tactile, not metallic.',
      sound_space: 'A small still bedroom at night, close microphone, with a short natural room decay.',
      duration_seconds: '1.5', title: 'kr_childhood_wooden_horse', negative_prompt: `speech, singing, child voice, furniture crash, musical percussion, ${real}`,
    },
  },
  {
    id: 'tube-starter', label: 'Tube-starter tick', note: 'Tea stall · practical light', seconds: '3',
    fields: {
      audio_type: 'sfx',
      prompt: 'The small starter click and uneven fluorescent buzz of an old tea-stall tube light trying to catch.',
      sound_source: 'An aging Indian fluorescent tube fitting with a mechanical choke starter, not a modern electronic LED driver.',
      sound_action: 'Two restrained starter clicks, a brief buzzing stutter, then an unsteady sustained low hum. No explosion or electrical crackle.',
      sound_material: 'Old painted metal, a dusty glass tube and restrained 50 Hz electrical ballast hum.',
      sound_space: 'A cramped roadside tea stall on a rainy night, close and dry with a little hard-wall reflection.',
      duration_seconds: '3', title: 'kr_tea_stall_tube_tick', negative_prompt: `speech, radio chatter, rain, electrical explosion, synthetic alarm, ${real}`,
    },
  },
  {
    id: 'locomotive-distance', label: 'Distant locomotive', note: 'Approaching horn · transfer only', seconds: '4',
    fields: {
      audio_type: 'sfx',
      prompt: 'One distant, dissonant diesel locomotive horn approaching a rural Indian railway crossing.',
      sound_source: 'A single older Indian diesel locomotive air horn, still well beyond the crossing. No modern electronic train chime.',
      sound_action: 'One imperfect sustained horn call that slowly approaches and then decays. Keep it distant and restrained rather than an immediate loud stinger.',
      sound_material: 'Broad, slightly rough diesel horn harmonics carried through damp night air, with subtle rail resonance beneath.',
      sound_space: 'A long rural railway line through monsoon woodland, with open-air distance and a natural fading tail.',
      duration_seconds: '4', title: 'kr_crossing_distant_locomotive', negative_prompt: `speech, station announcement, loud stinger, exaggerated sub drop, music, ${real}`,
    },
  },
  {
    id: 'bowed-metal', label: 'Bowed metal air', note: 'Instrument study · no melody', seconds: '12',
    fields: {
      audio_type: 'instrument',
      prompt: 'One bowed aged-metal resonator in an empty roadside room. A soft bow on thin rough metal makes delicate dissonant partials and a narrow tone that thins, briefly falters and returns once before fading into silence. Slow, fragile and patient, with long silences, restrained natural decay and no polished synth sheen, ordinary melodic arc or oversized reverb.',
      duration_seconds: '12', bpm: '52', title: 'kr_road_bowed_metal_air', negative_prompt: `speech, singing, cinematic melody, orchestral strings, giant drums, loud stinger, ${real}`,
    },
  },
]
