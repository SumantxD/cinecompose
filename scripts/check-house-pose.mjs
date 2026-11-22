import assert from 'node:assert/strict'
import { advanceArmPose, hasShoulderBag } from '../src/characters/actorPose.ts'

for (const id of ['house_player', 'house_mother', 'house_girl', 'house_boy']) assert.equal(hasShoulderBag(id), false, `${id} inherited an inappropriate bag`)
assert.equal(hasShoulderBag('aarav'), true, 'Keep the established protagonist costume')

const shoulder = { z: .06 }, elbow = { z: 0 }
for (let frame = 0; frame < 90; frame++) advanceArmPose(shoulder, elbow, 1, true, frame / 30)
assert(shoulder.z > 1, 'The intended wave must raise the arm')
advanceArmPose(shoulder, elbow, 1, false, 22)
assert(shoulder.z < 2.5, 'Leaving the wave must begin lowering the arm immediately')
for (let frame = 0; frame < 90; frame++) advanceArmPose(shoulder, elbow, 1, false, frame / 30)
assert(Math.abs(shoulder.z - .06) < .003, `Shoulder did not return to rest: ${shoulder.z}`)
assert(Math.abs(elbow.z) < .003, `Elbow did not return to rest: ${elbow.z}`)
for (let frame = 0; frame < 90; frame++) advanceArmPose(shoulder, elbow, 1, false, frame / 30)
assert(Math.abs(shoulder.z - .06) < 1e-9, 'Resting poses must not drift back toward the wave')
console.log('✓ House pose/costume: no inherited bags; a wave raises and fully releases the arm without residual pose drift')
