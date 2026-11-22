import assert from 'node:assert/strict'
import * as THREE from 'three'
import { CHARACTER_TEMPLATES, makeCharacterSequence, shotDefaults, validateCharacterSequence } from '../src/cinematic/characterChoreography.ts'
import { applyCharacterCamera, characterRuntime, registerCharacterActor } from '../src/cinematic/CharacterCameraRig.ts'

assert.ok(CHARACTER_TEMPLATES.length >= 40 && CHARACTER_TEMPLATES.length <= 50, 'Use a curated 40–50 complete-sequence library')
assert.equal(new Set(CHARACTER_TEMPLATES.map(template => template.id)).size, CHARACTER_TEMPLATES.length, 'Preset ids must be unique')
for (const template of CHARACTER_TEMPLATES) {
  assert.ok(template.shots.length >= 2 && template.shots.length <= 5, `${template.id}: needs 2–5 shots`)
  assert.deepEqual(validateCharacterSequence(makeCharacterSequence(template.id, 0, 'aarav'), 30), [], `${template.id}: invalid preset`)
  for (const shot of template.shots) assert.equal(shotDefaults(shot).motion, shot.motion, `${template.id}: authored movement must survive defaults`)
}
assert.equal(shotDefaults({ size: 'close', duration: 2, motion: 'push', fov: 24, focus: true, transition: 'focus' }).motion, 'push', 'Explicit movement must not be overwritten by defaults')
const doc = makeCharacterSequence('thinking-slow-push', 1, 'test')
assert.deepEqual(doc.shots.map(shot => shot.at), [1, 4.2], 'Preset timing must be absolute and explicit')
assert.ok(makeCharacterSequence('detail-eye-match', 0, 'test').shots.at(-1).at > 0, 'Match sequences must contain real timed shots')

const root = new THREE.Group(); root.name = 'test'
const head = new THREE.Object3D(); head.name = 'test:anchor:head'; head.position.set(0, 1.65, 0); root.add(head)
const hand = new THREE.Object3D(); hand.name = 'test:anchor:right-hand'; hand.position.set(.23, 1.05, .18); root.add(hand)
const unregister = registerCharacterActor('test', root)
const staticShot = { ...shotDefaults({ duration: 2, size: 'close', distance: 2 }), id: 'static', at: 0 }
const track = { version: 1, actor: 'test', name: 'geometry', enabled: true, shots: [staticShot] }
assert.ok(applyCharacterCamera(track, .5, 16 / 9), 'An available actor must produce a shot')
const face = head.getWorldPosition(new THREE.Vector3())
assert.ok(Math.abs(characterRuntime.target.distanceTo(face)) < 1e-9, 'The camera must aim at the semantic head anchor')
assert.ok(Math.abs(characterRuntime.position.distanceTo(face) - 2) < 1e-9, 'Framing distance must come from the anchor')
const opening = characterRuntime.position.clone()
assert.ok(applyCharacterCamera(track, .5, 16 / 9), 'Replay must resolve the same shot')
assert.deepEqual(characterRuntime.position.toArray(), opening.toArray(), 'Identical inputs must reproduce identical camera positions')
assert.equal(applyCharacterCamera(track, 3, 16 / 9), false, 'Outside the shot window the authored camera must resume')
const cut = { ...staticShot, id: 'cut-2', at: 2, focus: true }
applyCharacterCamera({ ...track, shots: [staticShot, cut] }, 2 - Number.EPSILON * 64, 16 / 9)
assert.equal(characterRuntime.shotIndex, 1, 'Fixed-step clock residue at the cut must select the new shot')

root.scale.setScalar(.5); root.position.set(3, 0, -1); root.updateMatrixWorld(true)
applyCharacterCamera(track, .5, 16 / 9)
assert.ok(Math.abs(characterRuntime.position.distanceTo(characterRuntime.target) - 1) < 1e-8, 'Character height scaling must preserve framing')
assert.ok(Math.abs(characterRuntime.target.y - .825) < 1e-8, 'Anchor coordinates must follow world actor transforms')

root.scale.setScalar(1); root.position.set(0, 0, 0); root.updateMatrixWorld(true)
const push = { ...staticShot, motion: 'push', amount: .7 }
applyCharacterCamera({ ...track, shots: [push] }, 1, 16 / 9)
assert.ok(characterRuntime.position.distanceTo(face) < 1.9, 'A dolly must physically approach the subject')
assert.equal(characterRuntime.fov, staticShot.fov, 'A dolly is not a focal-length zoom')
const slide = { ...staticShot, motion: 'track', amount: .6 }
applyCharacterCamera({ ...track, shots: [slide] }, 1, 16 / 9)
assert.ok(Math.abs(characterRuntime.position.x - .3) < 1e-8, `Track motion must physically translate the camera: ${JSON.stringify(characterRuntime.position.toArray())}`)
const pan = { ...staticShot, motion: 'pan', amount: 30 }
applyCharacterCamera({ ...track, shots: [pan] }, 1, 16 / 9)
assert.ok(Math.abs(characterRuntime.target.x) > .3, 'Pan must move the aim, not add decorative roll')
const tilt = { ...staticShot, motion: 'tilt', amount: 24 }
applyCharacterCamera({ ...track, shots: [tilt] }, 1, 16 / 9)
assert.ok(characterRuntime.target.y > face.y + .2, 'Tilt must move the aim vertically')
const orbit = { ...staticShot, motion: 'orbit', amount: 40 }
applyCharacterCamera({ ...track, shots: [orbit] }, 1, 16 / 9)
assert.ok(Math.abs(characterRuntime.position.distanceTo(face) - 1.9999999998) < .001, 'An orbit must preserve radius')
const f0 = THREE.MathUtils.degToRad(44)
const zoom = { ...staticShot, motion: 'dolly-zoom', amount: .55, fov: THREE.MathUtils.radToDeg(f0), duration: 3 }
applyCharacterCamera({ ...track, shots: [zoom] }, 0, 16 / 9)
const a = characterRuntime.position.distanceTo(face) * Math.tan(THREE.MathUtils.degToRad(characterRuntime.fov) / 2)
applyCharacterCamera({ ...track, shots: [zoom] }, 2.8, 16 / 9)
const b = characterRuntime.position.distanceTo(face) * Math.tan(THREE.MathUtils.degToRad(characterRuntime.fov) / 2)
assert.ok(Math.abs(a - b) / a < .02, 'A dolly zoom must preserve apparent subject size while changing perspective')
const rackA = { ...staticShot, anchor: 'head', transition: 'cut', at: 0, focus: true }
const rackB = { ...staticShot, anchor: 'right-hand', size: 'macro', transition: 'focus', at: 2, focus: true, duration: 1 }
applyCharacterCamera({ ...track, shots: [rackA, rackB] }, 2.275, 16 / 9)
const expected = face.clone().lerp(hand.getWorldPosition(new THREE.Vector3()), .5)
assert.ok(characterRuntime.focusPoint.distanceTo(expected) < .001, `Rack focus must interpolate actual world-space anchors: ${JSON.stringify({actual: characterRuntime.focusPoint.toArray(), expected: expected.toArray()})}`)
assert.equal(characterRuntime.focusEnabled, true, 'Focus shots must opt into actual DOF')
applyCharacterCamera({ ...track, enabled: false }, .5, 16 / 9)
assert.equal(characterRuntime.active, false, 'Disabling the draft must restore the ordinary authored shot')
assert.equal(characterRuntime.focusEnabled, false, 'Disabling the draft must release its DOF layer')
assert.ok(validateCharacterSequence({ ...track, name: {} }).length, 'Display metadata must also be validated before it reaches React')
assert.ok(validateCharacterSequence({ ...track, shots: [{ ...staticShot, lookActor: '' }] }).length, 'Empty target ids must be rejected')
assert.ok(validateCharacterSequence({ ...track, shots: [staticShot, { ...staticShot, id: 'overlap-2', at: .5, duration: 1 }] }).length, 'Overlapping clips must be rejected rather than silently shadowed')
assert.ok(validateCharacterSequence({ ...track, shots: [{ ...staticShot, id: 'fov-invalid', fov: 200 }] }).length, 'Unsafe lens values must be rejected')
assert.ok(validateCharacterSequence({ ...track, shots: [{ ...staticShot, roll: 80 }] }).length, 'Uncontrolled roll must be rejected')
assert.ok(validateCharacterSequence({ ...track, shots: [{ ...staticShot, at: 0, duration: 80 }] }, 30).length, 'Shots beyond the scene must be rejected')
unregister()
assert.equal(applyCharacterCamera(track, .5, 16 / 9), false, 'Missing actors must fall back without displacing the authored camera')
console.log(`check-character-choreography: ${CHARACTER_TEMPLATES.length} presets, actor-relative framing, movement, rack focus and validation`)
