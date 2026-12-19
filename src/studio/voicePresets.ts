export type VoicePreset = {
  id: string
  label: string
  note: string
  direction: string
}

export const QWEN_SPEAKER = 'ryan'
const identity = 'Keep the model speaker’s timbre and accent unchanged. Change only the delivery.'
const words = 'Keep the line wording, order and language intact. Do not add, repeat or translate words.'
const delivery = (text: string) => `${identity} ${text} ${words}`

export const VOICE_PRESETS: VoicePreset[] = [
  { id: 'normal', label: 'Normal', note: 'Casual · composed', direction: delivery('Speak casually and conversationally, with clear, restrained acting rather than polished announcer delivery.') },
  { id: 'suspicious', label: 'Suspicious', note: 'Quiet · hesitant', direction: delivery('Speak more slowly and quietly, with restrained suspicion. Use small hesitations and deliberate pauses while trying to remain calm. Do not whisper.') },
  { id: 'scared', label: 'Scared', note: 'Trembling · restrained fear', direction: delivery('Sound frightened while trying to retain control. Use a subtle tremble, uneven breathing and unsteady pacing. Keep the meaning clear; do not scream or become a caricature.') },
  { id: 'terrified', label: 'Terrified', note: 'Strained · near panic', direction: delivery('Use intense, immediate terror with a strained voice and irregular breath. Rise toward a panicked near-shout only where the words justify it. Keep pronunciation intelligible; no monster effects.') },
  { id: 'monologue', label: 'Monologue', note: 'Deliberate · psychological', direction: delivery('Speak in a deliberate, psychologically intense narration. Allow room for thought between clauses. Use quiet authority and literary restraint, not a trailer announcer or villain voice.') },
  { id: 'whispering', label: 'Whispering', note: 'Intimate · breathy', direction: delivery('Whisper very quietly and intimately, with soft breathy phonation and careful consonants. The listener is close. No echo, forced rasp or exaggerated ghost effect.') },
]
