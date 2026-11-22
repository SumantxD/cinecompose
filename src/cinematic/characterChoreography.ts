import type { Vec3 } from './types.ts'

export const CHARACTER_SHOT_SIZES = ['wide', 'full-body', 'medium', 'medium-close', 'close', 'extreme-close', 'macro'] as const
export const CHARACTER_ANCHORS = ['body', 'chest', 'head', 'eyes', 'left-eye', 'right-eye', 'mouth', 'left-hand', 'right-hand', 'point'] as const
export const CHARACTER_MOTIONS = ['locked', 'push', 'pull', 'orbit', 'dolly-zoom', 'pedestal', 'tilt', 'pan', 'track', 'handheld', 'whip'] as const
export const CHARACTER_TRANSITIONS = ['cut', 'smash', 'match', 'whip', 'focus', 'flash', 'zoom', 'silhouette'] as const
export const CHARACTER_EASES = ['in-out', 'linear', 'out', 'pulse'] as const
export type CharacterShotSize = typeof CHARACTER_SHOT_SIZES[number]
export type CharacterAnchor = typeof CHARACTER_ANCHORS[number]
export type CharacterMotion = typeof CHARACTER_MOTIONS[number]
export type CharacterTransition = typeof CHARACTER_TRANSITIONS[number]
export type CharacterEase = typeof CHARACTER_EASES[number]
export type CharacterCategory = 'thinking' | 'realisation' | 'suspicion' | 'fear' | 'dominance' | 'confrontation' | 'detail'
export const CHARACTER_CATEGORIES: [CharacterCategory, string][] = [['thinking', 'Internal monologue'], ['realisation', 'Realisation'], ['suspicion', 'Suspicion'], ['fear', 'Fear'], ['dominance', 'Dominance'], ['confrontation', 'Confrontation'], ['detail', 'Evidence & inserts']]

export interface CharacterShot {
  id: string
  /** Scene-relative seconds. */
  at: number
  duration: number
  size: CharacterShotSize
  anchor: CharacterAnchor
  lookActor?: string
  lookAnchor?: CharacterAnchor
  point?: Vec3
  /** Degrees around the actor, measured from the actor's +Z facing direction. */
  yaw: number
  /** Degrees above horizontal. Negative values produce a low angle. */
  elevation: number
  /** Metres from the anchor before actor height scaling. */
  distance: number
  /** Actor-height-relative vertical offset. Explicit semantic sized framing has no hidden eye-height sum. */
  heightOffset: number
  /** Normalised screen-position offsets, not world positions. */
  screenX: number
  screenY: number
  fov: number
  fovPortrait?: number
  roll: number
  rollTo: number
  motion: CharacterMotion
  /** Metres for push/pull/pedestal/track; degrees for orbit/tilt/pan; ratio for dolly-zoom. */
  amount: number
  ease: CharacterEase
  transition: CharacterTransition
  focus: boolean
  focusRange: number
  /** f-stop-like artistic control for DOF strength; not a physical camera calibration. */
  aperture: number
  eyeLight?: number
}
export interface CharacterTemplate {
  id: string
  name: string
  category: CharacterCategory
  intent: string
  shots: Omit<CharacterShot, 'id' | 'at'>[]
}
export interface CharacterSequence { version: 1; actor: string; name: string; enabled: boolean; shots: CharacterShot[] }

type ShotInput = Pick<CharacterShot, 'duration' | 'size'> & Partial<CharacterShot>
const SIZES: Record<CharacterShotSize, { anchor: CharacterAnchor; distance: number }> = {
  wide: { anchor: 'body', distance: 8 }, 'full-body': { anchor: 'body', distance: 3.6 },
  medium: { anchor: 'chest', distance: 2.5 }, 'medium-close': { anchor: 'chest', distance: 1.7 },
  close: { anchor: 'head', distance: .95 }, 'extreme-close': { anchor: 'left-eye', distance: .32 }, macro: { anchor: 'left-hand', distance: .45 },
}
export const shotDefaults = (input: ShotInput): Omit<CharacterShot, 'id' | 'at'> => ({
  ...SIZES[input.size], yaw: 0, elevation: 3, heightOffset: 0, screenX: 0, screenY: 0, fov: 34,
  roll: 0, rollTo: 0, motion: 'locked' as CharacterMotion, amount: 0, ease: 'in-out' as CharacterEase,
  transition: 'cut' as CharacterTransition, focus: false, focusRange: .8, aperture: 2.8, ...input,
})
const shot = shotDefaults

/** Curated two-to-five-shot sequences. Movement is intentionally authored, never selected by a random generator. */
export const CHARACTER_TEMPLATES: CharacterTemplate[] = [
  { id: 'thinking-slow-push', name: 'A thought closes in', category: 'thinking', intent: 'An unhurried move from consideration to a guarded face.', shots: [shot({ duration: 3.2, size: 'medium-close', motion: 'push', amount: .55 }), shot({ duration: 3.2, size: 'close', distance: .82, focus: true, eyeLight: 18 })] },
  { id: 'thinking-eye-reveal', name: 'The eyes give it away', category: 'thinking', intent: 'Hold the face before revealing an eye detail without a jump scare.', shots: [shot({ duration: 2.6, size: 'close', yaw: 12, focus: true }), shot({ duration: 2.4, size: 'extreme-close', yaw: 8, fov: 26, focus: true, focusRange: .12, aperture: 3.5, transition: 'focus' })] },
  { id: 'thinking-side-orbit', name: 'An idea turns', category: 'thinking', intent: 'A restrained arc into a three-quarter profile.', shots: [shot({ duration: 4.8, size: 'close', distance: 1.12, motion: 'orbit', amount: 32, focus: true }), shot({ duration: 2.2, size: 'medium-close', yaw: 32, motion: 'locked' })] },
  { id: 'thinking-low-angle', name: 'Resolve becomes power', category: 'thinking', intent: 'Eye-level thought gradually acquires a lower, more certain framing.', shots: [shot({ duration: 3.2, size: 'medium-close', elevation: 1 }), shot({ duration: 3.5, size: 'close', elevation: -16, distance: 1.2, motion: 'push', amount: .18, eyeLight: 16 })] },
  { id: 'thinking-profile', name: 'Try to believe it', category: 'thinking', intent: 'Move from a public three-quarter face into an unguarded profile.', shots: [shot({ duration: 3.4, size: 'medium-close', yaw: 24 }), shot({ duration: 3.6, size: 'close', yaw: 72, distance: 1.2, motion: 'orbit', amount: 12 })] },
  { id: 'thinking-pullback', name: 'Alone with the thought', category: 'thinking', intent: 'The face recedes to reveal how little space the character occupies.', shots: [shot({ duration: 3.1, size: 'close', focus: true, screenX: -.08 }), shot({ duration: 4.5, size: 'full-body', motion: 'pull', amount: 1.5, screenX: -.12 })] },
  { id: 'thinking-static-hold', name: 'The room waits with him', category: 'thinking', intent: 'Two held framings, no decorative movement.', shots: [shot({ duration: 4.3, size: 'close', yaw: 8, focus: true }), shot({ duration: 3.7, size: 'medium', anchor: 'body', yaw: 24, distance: 2.8 })] },
  { id: 'thinking-dutch-tilt', name: 'A plan loses balance', category: 'thinking', intent: 'Gradually disturb an otherwise controlled close-up.', shots: [shot({ duration: 3, size: 'close', motion: 'push', amount: .12 }), shot({ duration: 4, size: 'close', distance: .78, roll: 0, rollTo: 9, focus: true })] },
  { id: 'realisation-snap-zoom', name: 'Too late', category: 'realisation', intent: 'Reveal the answer with a fast push, then let it land.', shots: [shot({ duration: 2.4, size: 'medium-close' }), shot({ duration: 1.15, size: 'close', distance: .7, motion: 'push', amount: .28, ease: 'out', transition: 'smash', focus: true }), shot({ duration: 2.6, size: 'close', distance: .7, focus: true })] },
  { id: 'realisation-eye-snap', name: 'Recognition in the eye', category: 'realisation', intent: 'Smash into an eye insert before returning to the reaction.', shots: [shot({ duration: 1.7, size: 'close' }), shot({ duration: 1.15, size: 'extreme-close', fov: 25, focus: true, focusRange: .1, transition: 'match' }), shot({ duration: 2.1, size: 'close', yaw: -8, focus: true })] },
  { id: 'realisation-object-insert', name: 'The detail that changes it', category: 'realisation', intent: 'Face, hand, then the face that understood.', shots: [shot({ duration: 2, size: 'close', yaw: 8 }), shot({ duration: 1.6, size: 'macro', anchor: 'right-hand', distance: .5, yaw: 24, focus: true, focusRange: .22, transition: 'focus' }), shot({ duration: 2.4, size: 'close', yaw: -10, focus: true })] },
  { id: 'realisation-orbit', name: 'Everything turns', category: 'realisation', intent: 'An orbit finds a new truth head-on.', shots: [shot({ duration: 4, size: 'medium-close', yaw: 42, motion: 'orbit', amount: -42 }), shot({ duration: 2.4, size: 'close', focus: true, eyeLight: 18 })] },
  { id: 'realisation-dutch', name: 'The floor tilts', category: 'realisation', intent: 'A modest roll destabilises a straightforward reaction.', shots: [shot({ duration: 1.8, size: 'close', roll: 0, rollTo: -10, transition: 'smash' }), shot({ duration: 3.4, size: 'extreme-close', roll: -10, fov: 28, focus: true })] },
  { id: 'realisation-background-reveal', name: 'It was behind him', category: 'realisation', intent: 'Push to reaction, then give the environment back its threat.', shots: [shot({ duration: 2.2, size: 'extreme-close', distance: .42, focus: true }), shot({ duration: 4.6, size: 'full-body', anchor: 'chest', motion: 'pull', amount: 2.6, distance: 4.8, yaw: 16, transition: 'silhouette' })] },
  { id: 'suspicion-over-shoulder', name: 'Something in the distance', category: 'suspicion', intent: 'An over-the-shoulder pause before a watchful face.', shots: [shot({ duration: 4, size: 'medium', anchor: 'chest', distance: 1.45, yaw: 152, elevation: 4 }), shot({ duration: 3.3, size: 'close', yaw: -16, motion: 'push', amount: .12 })] },
  { id: 'suspicion-slow-orbit', name: 'Watched from every side', category: 'suspicion', intent: 'A slow orbit denies the viewer a comfortable angle.', shots: [shot({ duration: 5.4, size: 'medium-close', yaw: -32, motion: 'orbit', amount: 64 }), shot({ duration: 2.3, size: 'medium-close', yaw: 32, elevation: -5 })] },
  { id: 'suspicion-profile-track', name: 'Keep walking', category: 'suspicion', intent: 'A side tracking composition stays with the moving body.', shots: [shot({ duration: 4.4, size: 'medium', anchor: 'chest', distance: 2.4, yaw: 75, motion: 'track', amount: .35 }), shot({ duration: 3.5, size: 'close', yaw: 48, motion: 'push', amount: .2 })] },
  { id: 'suspicion-background-focus', name: 'Look past the face', category: 'suspicion', intent: 'An eye-to-hand-to-eye rack-focus study for a suspected detail.', shots: [shot({ duration: 2.2, size: 'close', focus: true }), shot({ duration: 2.8, size: 'macro', anchor: 'left-hand', distance: .6, focus: true, focusRange: .25, transition: 'focus' }), shot({ duration: 1.9, size: 'close', focus: true, transition: 'focus' })] },
  { id: 'suspicion-rear-reveal', name: 'Behind his shoulder', category: 'suspicion', intent: 'A held frontal face gives way to a rear observational angle.', shots: [shot({ duration: 2.8, size: 'close', focus: true }), shot({ duration: 4.1, size: 'medium-close', yaw: 142, distance: 1.55, motion: 'orbit', amount: 20 })] },
  { id: 'suspicion-peek', name: 'Seen from hiding', category: 'suspicion', intent: 'An off-centre, compressed view as though hiding behind a prop.', shots: [shot({ duration: 4, size: 'medium-close', screenX: -.25, yaw: 28, distance: 2.2, fov: 30 }), shot({ duration: 2.6, size: 'close', screenX: .23, yaw: 30, fov: 29, motion: 'push', amount: .08 })] },
  { id: 'fear-micro-shake', name: 'Cannot hold steady', category: 'fear', intent: 'Tiny deterministic instability, deliberately below nausea or random shake.', shots: [shot({ duration: 3.7, size: 'close', motion: 'handheld', amount: .006, focus: true }), shot({ duration: 2.4, size: 'close', distance: .75, roll: 3, rollTo: -3, motion: 'handheld', amount: .004 })] },
  { id: 'fear-rapid-push', name: 'No time to look away', category: 'fear', intent: 'A rapid camera approach followed by a locked reaction.', shots: [shot({ duration: 1.4, size: 'medium-close', distance: 1.8, motion: 'push', amount: 1.2, ease: 'out', transition: 'whip' }), shot({ duration: 2.6, size: 'close', distance: .6, focus: true })] },
  { id: 'fear-high-angle', name: 'Smaller than the threat', category: 'fear', intent: 'A rising camera reduces a person to a vulnerable figure.', shots: [shot({ duration: 4, size: 'close', elevation: 8, motion: 'pedestal', amount: 1.7 }), shot({ duration: 3.2, size: 'full-body', elevation: 42, distance: 3.5 })] },
  { id: 'fear-orbit', name: 'Nowhere is safe', category: 'fear', intent: 'A wider, unstable arc about the face and shoulders.', shots: [shot({ duration: 4.5, size: 'close', yaw: -25, distance: 1.2, motion: 'orbit', amount: 72 }), shot({ duration: 2.2, size: 'close', yaw: 50, roll: 5, motion: 'handheld', amount: .003 })] },
  { id: 'fear-pullback', name: 'Nothing can help him', category: 'fear', intent: 'The person shrinks against a larger, less reassuring space.', shots: [shot({ duration: 2.2, size: 'close', focus: true }), shot({ duration: 4.3, size: 'full-body', motion: 'pull', amount: 3, screenX: .18 })] },
  { id: 'fear-locked-ecu', name: 'Do not blink', category: 'fear', intent: 'An uncomfortably still extreme close-up with a precise focus plane.', shots: [shot({ duration: 4, size: 'extreme-close', fov: 25, focus: true, focusRange: .08, aperture: 4 }), shot({ duration: 2.6, size: 'extreme-close', anchor: 'mouth', distance: .38, fov: 26, focus: true })] },
  { id: 'fear-dutch-roll', name: 'The world will not sit right', category: 'fear', intent: 'An unbalancing roll followed by a tighter version of the same unease.', shots: [shot({ duration: 3.4, size: 'close', roll: -8, rollTo: 7, motion: 'push', amount: .15 }), shot({ duration: 3.2, size: 'close', roll: 7, distance: .76, motion: 'handheld', amount: .003 })] },
  { id: 'dominance-low-push', name: 'Certain of the answer', category: 'dominance', intent: 'A low, measured approach without a threatening stinger.', shots: [shot({ duration: 4.4, size: 'medium-close', elevation: -14, distance: 2.1, motion: 'push', amount: .75 }), shot({ duration: 2.6, size: 'close', elevation: -17, distance: 1.15, eyeLight: 20 })] },
  { id: 'dominance-reverse-orbit', name: 'The other person is trapped', category: 'dominance', intent: 'Move from profile into a dominating low frontal pose.', shots: [shot({ duration: 4, size: 'close', yaw: 58, elevation: -8, motion: 'orbit', amount: -58 }), shot({ duration: 2.5, size: 'close', elevation: -12, focus: true })] },
  { id: 'dominance-extreme-low', name: 'Above ordinary judgement', category: 'dominance', intent: 'A worm’s-eye composition reframes confidence as intimidation.', shots: [shot({ duration: 2.7, size: 'close', elevation: -24, distance: 1.3 }), shot({ duration: 3.6, size: 'medium', elevation: -27, distance: 2.1, motion: 'pedestal', amount: .18 })] },
  { id: 'dominance-silhouette', name: 'The outline says enough', category: 'dominance', intent: 'Return to an outline before one deliberate detail catches the light.', shots: [shot({ duration: 3, size: 'full-body', yaw: 18, elevation: -6, eyeLight: 0 }), shot({ duration: 2.4, size: 'close', elevation: -10, eyeLight: 12, transition: 'silhouette', focus: true })] },
  { id: 'dominance-static-hold', name: 'He has already decided', category: 'dominance', intent: 'A locked low shot; stillness carries authority.', shots: [shot({ duration: 4.2, size: 'close', elevation: -18, distance: 1.15 }), shot({ duration: 3.4, size: 'medium', elevation: -14, yaw: 14, distance: 2.2 })] },
  { id: 'confrontation-lens-compression', name: 'The space between them', category: 'confrontation', intent: 'Use a changing lens with a slow dolly to destabilise the confrontation.', shots: [shot({ duration: 4.4, size: 'medium-close', distance: 2.6, motion: 'dolly-zoom', amount: .56, fov: 42 }), shot({ duration: 3, size: 'close', yaw: -12, motion: 'push', amount: .18 })] },
  { id: 'confrontation-hand-accusation', name: 'Say it with the hand', category: 'confrontation', intent: 'Cut between the person and a gesture that carries the decision.', shots: [shot({ duration: 1.8, size: 'close', yaw: -10 }), shot({ duration: 2.3, size: 'macro', anchor: 'right-hand', distance: .65, yaw: 28, focus: true, focusRange: .2 }), shot({ duration: 2.4, size: 'close', yaw: 8, motion: 'push', amount: .18 })] },
  { id: 'confrontation-held-two-way', name: 'Neither will yield', category: 'confrontation', intent: 'Repeated frontal rhetorical framing from opposing offsets.', shots: [shot({ duration: 2.8, size: 'medium-close', yaw: -19 }), shot({ duration: 2.8, size: 'medium-close', yaw: 19, transition: 'match' }), shot({ duration: 3.1, size: 'close', yaw: 0, motion: 'push', amount: .22 })] },
  { id: 'confrontation-over-shoulder-return', name: 'Turn the accusation back', category: 'confrontation', intent: 'An observational over-shoulder returns to a controlled face.', shots: [shot({ duration: 3.2, size: 'medium', anchor: 'chest', distance: 1.35, yaw: 145 }), shot({ duration: 3.1, size: 'close', yaw: 12, elevation: -4, focus: true })] },
  { id: 'detail-macro-insert', name: 'A small clue matters', category: 'detail', intent: 'Use a hand insert and a reaction, with explicit focus control.', shots: [shot({ duration: 2.7, size: 'macro', anchor: 'left-hand', distance: .45, yaw: 20, focus: true, focusRange: .18 }), shot({ duration: 2.1, size: 'close', focus: true, transition: 'focus' })] },
  { id: 'detail-eye-match', name: 'Eyes carry the clue', category: 'detail', intent: 'Eye-level match cuts carry a thought through three compositions.', shots: [shot({ duration: 1.85, size: 'extreme-close', yaw: 0, focus: true }), shot({ duration: 1.85, size: 'close', yaw: 0, transition: 'match', focus: true }), shot({ duration: 2.2, size: 'medium-close', yaw: 0 })] },
  { id: 'detail-focus-transition', name: 'Detail before judgement', category: 'detail', intent: 'A controlled insert precedes the person evaluating it.', shots: [shot({ duration: 2.8, size: 'macro', anchor: 'right-hand', distance: .52, yaw: -24, focus: true, focusRange: .14 }), shot({ duration: 2.3, size: 'extreme-close', focus: true, focusRange: .1, transition: 'focus' }), shot({ duration: 2.7, size: 'close', focus: true })] },
  { id: 'detail-tilt-reveal', name: 'The hand betrays him', category: 'detail', intent: 'A vertical reveal travels from body language to the hand.', shots: [shot({ duration: 3.1, size: 'close', motion: 'tilt', amount: -24, distance: 1.25 }), shot({ duration: 2.4, size: 'macro', anchor: 'right-hand', distance: .52, focus: true, focusRange: .2 })] },
  { id: 'detail-slow-control', name: 'Assemble the evidence', category: 'detail', intent: 'Build a deliberate editorial sequence of evidence and controlled reaction.', shots: [shot({ duration: 2.2, size: 'medium-close', yaw: 20 }), shot({ duration: 1.9, size: 'macro', anchor: 'left-hand', focus: true, focusRange: .18, transition: 'focus' }), shot({ duration: 1.8, size: 'extreme-close', focus: true, transition: 'match' }), shot({ duration: 2.5, size: 'close', motion: 'pull', amount: .25 })] },
]

export const CHARACTER_TEMPLATE_BY_ID = new Map(CHARACTER_TEMPLATES.map(template => [template.id, template]))
export const templateDuration = (template: CharacterTemplate) => template.shots.reduce((total, shot) => total + shot.duration, 0)
export function makeCharacterSequence(templateId: string, at: number, actor: string): CharacterSequence {
  const template = CHARACTER_TEMPLATE_BY_ID.get(templateId)
  if (!template) throw new Error('Unknown character choreography preset.')
  let time = Math.max(0, at)
  const shots = template.shots.map((shot, index) => { const value = { ...shot, point: shot.point ? [...shot.point] as Vec3 : undefined, id: `${template.id}-${index + 1}`, at: time }; time += shot.duration; return value })
  return { version: 1, actor, name: template.name, enabled: true, shots }
}
export const sequenceDuration = (sequence: CharacterSequence) => sequence.shots.reduce((time, shot) => Math.max(time, shot.at + shot.duration), 0)

export function validateCharacterSequence(value: unknown, sceneDuration?: number): string[] {
  if (value === undefined) return []
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ['Character choreography must be an object.']
  const sequence = value as CharacterSequence, errors: string[] = []
  if (sequence.version !== 1 || !Array.isArray(sequence.shots)) return ['Character choreography needs version 1 and a shots array.']
  if (typeof sequence.name !== 'string' || !sequence.name.trim()) errors.push('Name the character sequence.')
  if (typeof sequence.actor !== 'string' || !sequence.actor.trim()) errors.push('Choose a character actor.')
  if (typeof sequence.enabled !== 'boolean') errors.push('The preview switch must be boolean.')
  if (sequence.shots.length < 1 || sequence.shots.length > 24) errors.push('Use 1–24 character shots.')
  const ids = new Set<string>()
  for (const [index, shot] of sequence.shots.entries()) {
    const label = `Shot ${index + 1}`
    if (!shot || typeof shot !== 'object') { errors.push(`${label} is invalid.`); continue }
    if (!shot.id || ids.has(shot.id) || !/^[a-z][\w-]*$/i.test(shot.id)) errors.push(`${label} needs a unique id.`); ids.add(shot.id)
    if (!Number.isFinite(shot.at) || shot.at < 0 || !Number.isFinite(shot.duration) || shot.duration < .1 || shot.duration > 12) errors.push(`${label} has invalid timing.`)
    if (index > 0) {
      const previous = sequence.shots[index - 1]
      if (shot.at < previous.at || shot.at < previous.at + previous.duration - .000001) errors.push(`${label} must follow the previous shot without overlapping it.`)
    }
    if (sceneDuration !== undefined && Number.isFinite(shot.at) && Number.isFinite(shot.duration) && shot.at + shot.duration > sceneDuration + .001) errors.push(`${label} ends beyond the scene.`)
    if (!CHARACTER_SHOT_SIZES.includes(shot.size) || !CHARACTER_ANCHORS.includes(shot.anchor) || !CHARACTER_MOTIONS.includes(shot.motion) || !CHARACTER_TRANSITIONS.includes(shot.transition) || !CHARACTER_EASES.includes(shot.ease)) errors.push(`${label} has an unsupported shot setting.`)
    if (!Number.isFinite(shot.yaw) || Math.abs(shot.yaw) > 180 || !Number.isFinite(shot.elevation) || shot.elevation < -35 || shot.elevation > 80) errors.push(`${label} camera angle is outside its bounds.`)
    if (!Number.isFinite(shot.distance) || shot.distance < .08 || shot.distance > 30) errors.push(`${label} distance must be 0.08–30 m.`)
    if (!Number.isFinite(shot.screenX) || Math.abs(shot.screenX) > .5 || !Number.isFinite(shot.screenY) || Math.abs(shot.screenY) > .5) errors.push(`${label} screen position must be ±0.5.`)
    if (!Number.isFinite(shot.fov) || shot.fov < 8 || shot.fov > 110 || (shot.fovPortrait !== undefined && (!Number.isFinite(shot.fovPortrait) || shot.fovPortrait < 8 || shot.fovPortrait > 110))) errors.push(`${label} lens is outside its bounds.`)
    if (!Number.isFinite(shot.roll) || !Number.isFinite(shot.rollTo) || Math.abs(shot.roll) > 12 || Math.abs(shot.rollTo) > 12) errors.push(`${label} roll must stay within ±12 degrees.`)
    if (!Number.isFinite(shot.amount) || Math.abs(shot.amount) > 180 || typeof shot.focus !== 'boolean' || !Number.isFinite(shot.focusRange) || shot.focusRange < .05 || shot.focusRange > 30 || !Number.isFinite(shot.aperture) || shot.aperture < 1 || shot.aperture > 16) errors.push(`${label} has invalid motion or focus controls.`)
    if (!Number.isFinite(shot.heightOffset) || shot.heightOffset < -2 || shot.heightOffset > 3) errors.push(`${label} height offset must be -2–3 m.`)
    if (shot.eyeLight !== undefined && (!Number.isFinite(shot.eyeLight) || shot.eyeLight < 0 || shot.eyeLight > 160)) errors.push(`${label} face light must be 0–160.`)
    if (shot.lookAnchor !== undefined && !CHARACTER_ANCHORS.includes(shot.lookAnchor)) errors.push(`${label} look anchor is invalid.`)
    if (shot.lookActor !== undefined && (typeof shot.lookActor !== 'string' || !shot.lookActor.trim())) errors.push(`${label} look actor is invalid.`)
    if (shot.point !== undefined && (!Array.isArray(shot.point) || shot.point.length !== 3 || !shot.point.every(Number.isFinite))) errors.push(`${label} point must be [x, y, z].`)
  }
  return errors.map(error => `Character choreography: ${error}`)
}
