import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { validateScene } from '../src/cinematic/validate.ts'

if (!process.argv.includes('--apply')) throw new Error('Review this file, then pass --apply to save only props.acting in the House scenes.')
const emotion = (start, duration, preset, intensity) => ({ start, duration, preset, intensity, transition: Math.min(.4, duration * .25), exit: Math.min(.4, duration * .25) })
const profile = (speaker, clip, extra = {}) => ({ clip: { id: clip, speed: 1, strength: 1, mirror: false }, speaker, speech: { mode: 'viseme', intensity: .9 }, idle: true, eyeTracking: true, ...extra })
const family = () => ({
  house_mother: profile('MOTHER', 'face-neutral'),
  house_girl: profile('GIRL', 'face-sad', { controls: { eyeOpen: .92 }, events: [emotion(0, 4.2, 'holding-tears', .65)] }),
  house_boy: profile('BOY', 'face-evil-smile', { controls: { eyeOpen: .9, smile: .7 } }),
})
const performances = {
  house_arrival: { ...family(), house_mother: profile('MOTHER', 'face-neutral', { preset: 'forced-smile', intensity: .7 }) },
  house_warning: {
    house_mother: profile('MOTHER', 'face-neutral', { preset: 'forced-smile', intensity: .65 }),
    house_girl: profile('GIRL', 'face-sad', { controls: { eyeOpen: .92 }, events: [emotion(0, 10, 'holding-tears', .8), emotion(10.3, 7, 'panic', .65)] }),
    house_boy: profile('BOY', 'face-evil-smile', { controls: { eyeOpen: .9, smile: .7 } }),
  },
  house_trap: {
    house_mother: profile('MOTHER', 'face-evil-smile', {
      controls: { eyeOpen: 1.08, smile: .35, pupilDilate: 1.4 },
      events: [emotion(7.4, 4, 'suspicious', .85), emotion(11.4, 4.6, 'uncanny', .55), emotion(16.8, 5.1, 'suspicious', .85)],
    }),
  },
  house_refuse: {
    house_mother: profile('MOTHER', 'face-angry', { events: [emotion(0, 4, 'forced-smile', .55), emotion(4.2, 3.4, 'suspicious', 1)] }),
    house_girl: profile('GIRL', 'face-fear', { events: [emotion(0, 6.5, 'holding-tears', .85), emotion(6.6, 8, 'panic', .75)] }),
    house_boy: profile('BOY', 'face-evil-smile', { controls: { eyeOpen: .9, smile: .7 } }),
  },
  house_reveal: { house_boy: profile('BOY', 'face-evil-smile', { controls: { eyeOpen: .9, smile: .8 } }) },
  house_cliffhanger: { house_boy: profile('BOY', 'face-neutral', { events: [emotion(0, 5, 'uncanny', .55), emotion(5.1, 8.5, 'forced-smile', .55)] }) },
  house_decision: { house_boy: profile('BOY', 'face-neutral', { preset: 'uncanny', intensity: .55 }) },
  house_episode_end: { house_boy: profile('BOY', 'face-neutral') },
}
for (const [sceneId, acting] of Object.entries(performances)) {
  const file = `src/scenes/house-in-rain/${sceneId}.json`
  const cfg = JSON.parse(await readFile(file, 'utf8'))
  cfg.props = { ...cfg.props, acting }
  const errors = validateScene(cfg)
  assert.deepEqual(errors, [], `${sceneId}: ${errors.join('; ')}`)
  await writeFile(file, JSON.stringify(cfg, null, 2) + '\n')
  console.log(`Facial performance saved: ${file}`)
}
