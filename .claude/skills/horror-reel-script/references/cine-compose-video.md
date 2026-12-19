# Producing a reel in cine-compose

Read when turning a finished script + approved voice into a video. The standard is *The House That Chooses* / *The Road That Remembers*: real environments, rigged actors, choreographed cameras. Never a stand-in renderer (the Roll Call stage look was rejected, 2026-11-24). Use the editor's own features; improve the editor when the work exposes a gap, and log it in its `docs/decisions.md` and CLAUDE.md.

## Where things live
- Repo `~/orca/workspaces/cinecompose/cine-compose-first-story` (dev server, often `http://localhost:5186`).
- Episode `?episode=extra-period` (`src/story/catalog.ts`, `captionStyle: 'reel'`), story `src/story/extra-period.ink`, voice `public/audio/extra-period/`, set `src/scenes/school/SchoolEnv.tsx`, scenes `src/scenes/school/epNN_school.json`. Source copies of scenes: `Horror/stories/extra-period/scenes/`.

## The school set (`SchoolEnv.tsx`, House-style; ids listed at the top of the file)
- **Corridor** x −1.8…1.8, z 6…−24, floor y 0: terrazzo, painted plaster over a flush green dado, windows on the left over the yard, notice board z −4.1, wall clock, tube fixtures, fans. Beyond z 6: a stairwell down (every landing sign says 1ST FLOOR).
- **Class 9B** (standard Indian classroom) x 1.92…9.8, z −8.4…0: board on the z −8.4 wall, **front door z −7** (glass, timetable, CLASS 9B sign, electric bell, hand bell on its hook), **back door z −1**, windows on the x 9.86 wall (the window aisle runs along them), back aisle at z ≈ −0.5. 30 desks face the board (−z): 29 seated 1994 students `ep_s1..29` (`SEATS`) + your crush's desk, row 3 by the window (8.5, −4.7). Teacher's desk by the front door with the duster and register.
- **Board layers** (entity ids): `ep_columns` PRESENT | STAYS with 22 yellowed old numbers ending 41, `ep_chalk2` / `ep_chalk23` (new number), `ep_wipe` (the swipe + older writing PERIOD 9 ENDS WHEN THE REGISTER IS CLOSED), `ep_circle41`.
- **Held props** (position + rotationY from the cue, `anim: ring` swings): `ep_bell_hand`, `ep_duster_hand`, `ep_register_hand`, `ep_register_shut_hand`, `ep_id41`. Others: `ep_dust` (frozen motes), `ep_dust_door`, `ep_period9/10`, `ep_photo_you`, `ep_gate` (visible = shut), `ep_backdoor` (leaf), `ep_you94` (you in a 1994 uniform).
- **1994** (`ep_1994` visible): windows painted over, fresh dado, every door CLASS 9B, the corridor runs on into fog, a March 1994 calendar, the untorn rules page, a shining hand bell, the lit staff room at z −13 (radio, BEST TEACHER · 1993 photo).
- **Yard** below at y −3.4: dirt, iron gate at x −16 z −8, sodium lamp. Light ids: `school_daylight`, `corridor_tube_1..3`, `class_tube`, `class_tube_2`, `gate_sodium`, `staff_lamp`, `stair_tube`.
- **Shared positions for builders:** `Horror/stories/extra-period/scenes/school.py`.

## Villain faces (Malo's evil side)
- Entity cue `evil`: `{"at": 70, "action": "entity", "target": "ep_teacher", "visible": true, "keep": true, "evil": {"face": "grin", "body": true}}`; `"evil": false` clears it. Or Studio → Face tab → Villain face → "Add at playhead".
- **Faces, in escalation order** (gallery: `villain-faces.jpg`): `watcher` (dot eyes only) · `watcher_red` · `stare` (pinpricks) · `hollow` (ring eyes) · `smile` (thin crescent) · `cat` (slits) · `grin` (block teeth) · `gleeful` (^ ^ + grin) · `lopsided` (bad copy) · `stitched` (sewn mouth) · `angry` (slants + shark teeth) · `laugh` (gaping) · `lunge` (red, gaping) · `rage` (red slants, grin to the ears).
- **Eyes going red:** a later cue with `"eyes": "#ff1206", "fade": 2` lerps from the current colour. `mouth` takes a colour too; `glow` (default 1.2) sets bloom.
- **How Malo uses them:** eyes alone in the dark first; escalate one step per sighting and change the face on a cut; the reaction ECU of "you" follows each new face. Red is reserved for "it has you". Copies are told apart by one accessory or a wrong feature (`lopsided`).
- **Grade:** saturated glows need a near-neutral scene grade (`rendering.grade.saturation` ≈ −0.05); the series −0.22 + ACES turns red salmon.

## Direction (measured play.malo grammar, `malo-blueprint.md` §6)
- A cut every ~2.3 s (Part 1: 43 shots in 98.5 s), each starting on its voice line; every shot a slow push.
- Mix of roughly ⅓ inserts and close-ups, ⅓ medium, ⅓ wide. A reaction close-up after every reveal. Low angles for threats, bells and approaching figures; high wides for isolation; over the shoulder toward the unknown; four quick cuts in the first 4 s.
- **Cast an expression on every reaction close-up**, timed to the shot's start (Malo changes the face on the cut). Read the line under the shot and pick from the brow/eye grammar in `malo-blueprint.md` §6.
- **Face light:** `eyeLight` is a point-light intensity on a **0–160 scale**: ~6 for day close-ups, ~10 at night. Never on paper/phone/door inserts (they blow out). `.5` does nothing; `22+` washes faces white.
- Look through the 9B door glass from x ≈1.4–1.6, y 1.55, z −6.95.

## Authoring a part (scene_builder)
- Write `stories/<story>/scenes/build_epNN.py` with `scripts/scene_builder.py`: shots by **start time** (cuts land on voice lines; durations are derived and always sum to the voice), cues (`entity`, `keep`, `light`, `sfx`, `fade`), and the reel UI (`pill`, `rewind`, `tag` with a 3D anchor).
- Malo part shape: **premise line** over the strongest image of the story so far (Part 2 on, ~6 s; `school_scene(..., premise=shift)` shifts the rest) → recap the previous frame with both tags (4 s) → losing branch under a red pill → black + `capture_hit` → `rewind` (VHS + cassette click/hiss) and reset every entity → canon branch under a blue pill → high wide with the two new tags → ECU shocked face.
- Blocking must be physically true to the locked VO ("two steps", "one step", "the window aisle"); if the set can't make it true, change the set (decision 116), never the voice.

## Adding a premise to finished voice tracks
Never rebuild an approved track to add a line: a rebuild re-lays every line on the beat clock and changes all the timing. Build once to get the new line mastered, cut it (plus its natural pause) from the start of that build, and splice it in front of the **untouched** approved master; shift `timing.json` by one constant (`premise_shift`). Loudness matched within 1 dB in practice.

## Pipeline
```
- [ ] 1. Script passes check.py; voice approved by ear (reel-voiceover) → reel-NN-voice.wav + timing.json
- [ ] 2. Author scenes/build_epNN.py (scene_builder) → epNN_school.json: shots by start time + cues + reel UI
- [ ] 3. python scripts/to_cinecompose.py --timing … --voice … --part NN --scene epNN_school.json --choices "A|B"
- [ ] 4. npm run typecheck && npm run check
- [ ] 5. Frames per shot (grab after ≥24 rendered frames: actors turn per frame, not per skipped tick) → fix framing/blocking → repeat
- [ ] 6. Studio ?studio&episode=extra-period&scene=epNN_school → Choreography / Reels → Beat plan & MP4 → 1080×1920, 0 → duration, audio on → Export stepped MP4
- [ ] 7. Verify, copy to Horror/stories/<story>/, delete superseded exports (~100 MB each)
```

## Set quality (Malo standard)
- **Real models over primitives.** Search Poly Haven (`https://api.polyhaven.com/assets?t=models`, CC0) first; fetch the 1K glTF from `/files/<id>`, optimise with `npx @gltf-transform/cli@4.5.1 optimize in.gltf out.glb --compress meshopt --texture-compress webp --texture-size 1024`, place in `public/models/<set>/`, then register in `src/assets/manifest.ts` `SCENE_MODELS` + `public/models/<set>/provenance.json` (keyed by manifest id, sha256) + `public/CREDITS.md`. `npm run check` (check-forest, check-assets) verifies all three.
- **PBR surfaces:** 1K color/normal/roughness → WebP in `public/textures/<id>/`, a `SURFACES` entry with its linear albedo mean, provenance + CREDITS. `periodMaterial(kind, tint)` then upgrades any material of that kind; tint is preserved.
- **Use `ModelInstances`** (via `Model` for one-offs) for every GLB; repeated props are one instanced call. Placement `height` is the real-world height in metres.
- **No overlaps:** walls that change paint are split into flush slabs (`Wall`), never a thin overlay box; nothing coplanar (move ≥1 cm); props sit on, not in or off, their wall. Long surfaces use world-scale UVs (`Slab tile=`) or their texture stretches.
- **Clean by default, grime as a beat.** Malo's look is clean painted surfaces + glossy characters + one coloured key per scene; heavily stained textures read as muddy on a phone.
- **Measure every shot:** mean luma 40–57 for night story frames (day can sit higher), spread ≥ 60; fix with lights in the set, not exposure.

## Hard-won rules
0. **to_cinecompose.py relinks** the previous part's choices to this knot (both branches play here), so build parts in order.
1. **Lock every Ink line** (`# locked #exact`); unlocked lines are re-paced and drift (25 s on the first try).
2. **One voice clip per line**, cut from the mastered track at timing.json boundaries; the check rejects clips longer than their slot.
3. **Valid speakers only** (`SPEAKERS` in StoryEngine.ts); caption other characters as quoted narration.
4. **Check frames, not code:** cameras ended up inside actors, behind walls and in silhouette on the first pass. Look at every shot.
5. **Exports up to 180 s** (`src/studio/reelLimits.ts`).
7. **Never edit cine-compose `src/` or scene JSON while an export runs:** Vite hot-reloads the Studio page and kills the job. Queue all edits, then export (a full 30-actor part takes ~16 min after decision 120; chain parts in one background script).
11. **Profile before optimizing, and only remove invisible work:** time per-frame steps in the Studio (`step`, frames, `toBlob`: a slow toBlob is GPU wait), count canvases and shadow-casting lights; prove a change is pixel-identical by diffing one frame against the previous render.
12. **When a fitted insert pulls the camera back, check who now stands between it and the text;** cheat actors out of the line for the insert and back for the next wide.
8. **Docked choice tags clear at the next branch pill** automatically; give a tag `to` only to override.
9. **Check export sharpness, not just format:** crop a 540 px square from a frame and look. The exporter must render at the export size (decision 119); a soft frame with square-pixel particles means an upscale.
10. **Text inserts show the whole text on a phone:** frame readable props with `fit_text_shots` (`stories/extra-period/scenes/school.py`: each prop's centre, width and normal → camera distance for a 9:16 frame). Cropped words read as a mistake.
13. **Frame grabs: one short eval per frame, unpause → `kr.skip(t)` → pause, delete old frames first.** A long single eval times out while its loop keeps running in the page; stale or interleaved frames then look like a broken scene.
14. **Outdoors:** lower the scene fog (`school_scene(..., fog=.0025)`), keep the sky dome bigger than the set, give every dark area one motivated light (a bulb over a door, lamps by a gate) plus faint moon fill, and check which faces the moon actually lights.
15. **Flat props are read from one side:** frame a logbook or a note from where a person would read it, never straight down.
16. **Verify the voice is actually in every export** (loudness per 10 s window and cross-correlation against `reel-NN-voice.wav`). A part the story walk can't reach exports with its picture and no voice; `to_cinecompose.py` now refuses a part without choices (unless `--final`) and asserts every part is reachable. Build choice lists in Python dicts, not shell arrays (zsh arrays start at 1).
6. **Studio automation:** set inputs through the native value setter plus `input`/`change`; click buttons found by label; poll `.st-export-status`.
17. **A series ends on a title card, not a choice:** `sc.end(at, "THE END")` in the finale's builder (draws `props.reel.end`), give its voice a few seconds of room-tone tail for the last insert, and convert it with `--final`. Start the card ≥ 4 s before the voice ends (it fades to black over 0.8 s, then the text over 1.8 s) or the last frame is plain black; check the final frame with `ffmpeg -sseof -0.2`. The card is drawn by `reelEnd` after `overlay`, because a scene `fade` to black is painted over everything drawn before it.
18. **Gate every new set piece on a cue id (default off)** so finished parts re-export pixel-identical after the env grows.

19. **A quiet export with perfect sync means the mix peaked:** `renderSceneAudio` (`src/audio/sceneMix.ts`) scales the *whole* track down when any moment peaks above 0.8, so one loud pile-up drops the voice for the entire reel. Part 8's 62-student crowd walking at once (every rigged actor's footsteps) cost ~10 dB; fixed by letting only every 8th crowd actor step (`steps=''` mutes an Actor). Find the loud second with per-5 s `max_volume`; the export chain refuses delivery unless export vs `reel-NN-voice.wav` mean volume is within 3 dB. And never edit `src/` mid-chain: the hot reload broke the running export (sync corr 0.35).
20. **Grab every part before exporting any of them, fix, then chain the exports.** The grab sheet caught a camera inside a door leaf, cameras inside heads, a note floating off a desk edge, a window painted on a solid wall, a white day sky, and a clock card hidden behind its model — none visible in the builder.
21. **Close-ups next to a seated actor:** put the camera on the far side of the subject from every neighbour's head (braids, hair domes block close lenses); prove facing with one debug render (`r3f.camera` set + `r3f.gl.render`) instead of guessing rotation signs.

22. **Props live in hands, never in the air.** A prop cue with `hold: '<actor>'` follows that actor's acting hand (`${actor}:anchor:left-hand`); a hidden holder hides it. `scene_builder` does this automatically (`attach_held`): a hand prop parked at hand height beside an actor becomes `hold` + a gesture, and close inserts aimed at the old spot follow the hand. Phones with no cue position are in `ep_you`'s hand. Mark a hand-framed shot `noaim=True` so the pass leaves it alone.
23. **Use a gesture that matches the action, and add one when none fits** (`GESTURES` in `src/components/Actor.tsx`): `ring` (handbell, forward arcs), `wipe` (duster over a board), `write` (chalk), `phone`, `mic`, `offer` (holding out a note/chalk), `cover` (hand over a mouth, other hand on the shoulder), `carry`. `wave` means a real wave only. Hand positions per gesture are in `scene_builder.HAND`: re-measure with `kr.store` + the `left-hand` anchor after changing a pose.
24. **Real props come from Poly Haven via `scripts/fetch_polyhaven.py`** (model → optimized GLB + provenance keyed by the manifest id + CREDITS row; texture → WebP maps + provenance). Search the API first (`api.polyhaven.com/assets?t=models`); a procedural prop is the fallback only when nothing CC0 exists (mark it `ponytail:`). Outside walls use a normal-mapped surface (`brick`, `peeling`), roads `asphalt`.
25. **Debug a pose or prop from any angle** with `scratchpad dbg.py`-style evals: `kr.start(scene)`, `kr.skip(t)`, poke `kr.store.getState().setEntity(...)`, set `r3f.camera`, `r3f.gl.render`, POST to `/__capture`. One render settles "which way does she face" faster than reasoning about rotation signs.
26. **Sky domes ignore fog** (`fog: false`), or scene fog paints the gradient flat white. Characters on stairs need `groundAt` (analytic tread heights) or their feet float.
27. **Text fit inside small rooms:** a `TEXTS` entry can carry a max camera distance; the fit opens the lens instead of backing the camera through a wall.
28. **Recap for newcomers:** after export, `scripts/recap_pip.py` puts the previous part's ending at 4× in a "PREVIOUSLY · PART N" window during the cold-open premise (the export chain does it in order). **Consequence cards** (`sc.consequence(from, to, text)`) only where a losing branch's outcome isn't obvious from the picture (Extra Period: Parts 2, 3, 8, 11).

29. **Never trust "the newest MP4".** `export_fresh.sh` waits for the finished status ("N frames at 30 fps") or an error (not merely "no longer frame N/": audio prep looks different and ending the wait closes the browser mid-export), and returns only a file written during its own run. `verify_export.py` then checks the export's JSON `sceneId` and voice sync (corr ≥ .9 at every probe) before anything is delivered; the chain retries once. A level check alone delivered Part 3's video as Parts 4 and 5.

## Preview and verify
- **Frames:** open `/?episode=extra-period&start=epNN` at 540×960; per shot `kr.start('epNN')`, `kr.skip(t)`, wait two frames, POST `canvas.toDataURL()` to `/__capture?name=…`; tile with ffmpeg and look.
- **Export:** ffprobe (1080×1920, 30 fps, frames = duration × 30, AAC); a contact sheet every 3 s (captions on the right picture); speech onsets (`silencedetect` with highpass) against timing.json.
