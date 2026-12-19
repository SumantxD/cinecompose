import assert from 'node:assert/strict'
import { FacialAnimationController } from '../src/characters/facial.ts'
import { hash } from '../src/utils/random.ts'
import { sharedAnimationLibrary } from '../src/characters/library.ts'
import { sampleFaceKeys } from '../src/characters/controller.ts'

const clip = await sharedAnimationLibrary.getClip('face-fear')
assert.equal(clip.faceHead?.[0], 0)
assert(Math.abs(sampleFaceKeys(clip, 0, {}).browRaise - .65) < .001, 'Library clip must drive facial channels')

const facial = new FacialAnimationController({ kind: 'none', apply() {} })
const seed = [...'house_girl'].reduce((sum, char) => sum + char.charCodeAt(0), 0)
facial.seed = seed
facial.bind({ idle: true, eyeTracking: true }, 0, true)
const blinkAt = .25 + hash(seed * 79) * 2.2 + .075
const closed = { ...facial.update(blinkAt) }
assert(closed.eyeOpen < .08, 'Seeded blink must almost close both eyes')
const open = { ...facial.update(blinkAt + .15) }
assert(open.eyeOpen > .9, 'Eyes must reopen after the blink')
facial.setEyeTarget(.35, -.2)
const gaze = { ...facial.update(blinkAt + .15) }
assert.equal(gaze.pupilX, .35)
assert.equal(gaze.pupilY, -.2)
facial.bind({ preset: 'panic', intensity: .65, idle: false }, 0, true)
const held = { ...facial.update(0) }
const speech = { open: .35, width: .5, round: 0, emphasis: .4, intensity: .9, active: true }
const talking = { ...facial.update(.1, undefined, speech) }
assert(held.mouthOpen > speech.open * speech.intensity, 'Test needs a held mouth above the speech shape')
assert.equal(talking.mouthOpen, speech.open * speech.intensity, 'Recorded speech must not be masked by a held mouth pose')
console.log(JSON.stringify({ blinkAt, closedEye: closed.eyeOpen, reopenedEye: open.eyeOpen, gaze: [gaze.pupilX, gaze.pupilY], heldMouth: held.mouthOpen, speechMouth: talking.mouthOpen }))
console.log('✓ shared face performance: deterministic blink, gaze and recorded-speech articulation')
