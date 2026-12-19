# Extra Period — reproduction audit

Audited 2026-12-19. The series name is **Extra Period**; its playable entry point is `/?episode=extra-period`.

## Included source

- **Playable episode:** `src/story/extra-period.ink`, `src/story/catalog.ts`, scene registration, timeline/actor/face/export support, and `src/scenes/school/SchoolEnv.tsx`.
- **All 12 scenes:** `src/scenes/school/ep01_school.json` through `ep12_school.json`, with editable source copies in `stories/extra-period/scenes/`.
- **Writing:** `series.md` and all 12 `reel-NN.md` shooting scripts.
- **Scene generation:** `school.py` plus builders for Parts 2–12. Part 1's authored JSON is the source; it has no separate Python builder.
- **Voice:** 350 ready-to-play per-line WAVs in `public/audio/extra-period/`, 27 master/alternate/source WAVs in `stories/extra-period/voice/`, all timing JSON, previous pre-premise versions, and provenance.
- **3D models:** all 14 school GLBs in `public/models/school/`, their manifest entries, SHA-256 provenance and CC0 credits. The app asset check resolves all 25 GLBs in the shared manifest with no missing files.
- **Surfaces:** the school PBR texture sets, shared texture registry, provenance and credits.
- **Shared character assets:** the procedural rigs, motion library and other already-vendored runtime assets remain in the repository.

### School GLBs

`schooldesk_01`, `schoolchair_01`, `ceiling_fan`, `mounted_fluorescent_lights`, `wall_clock`, `large_iron_gate`, `hanging_picture_frame_01`, `boombox`, `street_lamp_01`, `industrial_caged_sconce`, `shrub_02`, `metal_trash_can`, `wooden_bookshelf_worn`, and `drawer_cabinet`.

## Claude skills used by the series

The system/project skill audit found two series-specific skills, now vendored with all their scripts and references:

1. **`.claude/skills/horror-reel-script/`** — story rules and checker, scene builder, to-CineCompose conversion, Poly Haven asset fetch, export helpers, recap/verification tools, production references and the measured Subway research.
2. **`.claude/skills/reel-voiceover/`** here are the complete voice instructions and implementation: `build.py`, `tts.py`, `voice_fx.py`, `cast.json`, `measure.py`, `malo_voice.py`, `aggregate_profile.py`, the measured voice profile, Aviary API notes and processing lessons.

No additional Extra-Period-specific skill was found in the global system-skill directories. `agent-browser` is a general external CLI used by `export_fresh.sh`, not a series-specific Claude skill.

## Reproduce the existing episode

A current render needs no TTS service: the mastered voices, per-line clips, models, textures, scenes and Ink are included.

```bash
npm ci
npm run dev
# open http://localhost:5173/?episode=extra-period
# edit: http://localhost:5173/?episode=extra-period&studio
```

Use Node 24. Install FFmpeg/ffprobe for audio cutting, verification and MP4 muxing. The scene builders and script checker use the Python 3 standard library. For example:

```bash
cd stories/extra-period/scenes
python3 build_ep07.py
```

The builder regression check regenerates Parts 2–12 into a temporary directory; their generated JSON matches the canonical source. Part 1 is edited directly as JSON or in Studio.

## Generate replacement voice

Only generating changed/new speech needs the external model. The included WAVs are the exact existing audio and require no model download.

1. Install Python packages for generation/analysis: `numpy`, `pedalboard`, `faster-whisper`, and `praat-parselmouth`. `Pillow` is additionally used by `recap_pip.py`.
2. Install FFmpeg/ffprobe.
3. On Apple Silicon, run a local Aviary hub with **Qwen3-TTS 1.7B CustomVoice, BF16 through MLX** enabled. The selected model revision is `52f4770fd9726457eae3d3b6aa92047a25a10776`. Setup/API details are in `.claude/skills/reel-voiceover/references/aviary.md` and `docs/pipeline.md` → “Qwen3 CustomVoice follow-up”. Aviary, model weights and the private hub token are external and are not committed.
4. Generate into a new output directory, never over an approved take:

```bash
OUT=/tmp/extra-period-voice \
  python3 .claude/skills/reel-voiceover/scripts/build.py stories/extra-period/reel-01.md
```

This writes `reel-01-voice.wav`, `reel-01-timing.json`, and retained line takes below `/tmp/extra-period-voice/reel-01/`. `cast.json` fixes the speakers and acting directions; `voice_fx.py` applies pause/tempo/formant processing; `build.py` lays the lines and masters the result. Listen and approve before replacing any canonical WAV.

After approval, `horror-reel-script/scripts/to_cinecompose.py` cuts per-line clips, updates provenance and the locked Ink timing, and installs the authored scene. Run it with `--help` for the exact arguments. Existing approved audio does not need to be regenerated when editing cameras, models or other visuals.

## External-only tools

- `agent-browser`: automated Studio export helper; manual Studio export does not need its CLI.
- `cwebp` and `npx @gltf-transform/cli@4.5.1`: only for fetching/optimizing new Poly Haven assets. Existing models and textures need neither.
- Aviary/Qwen: only for new speech, as above.

## Deliberately excluded

- `extra-period-reel-*.mp4` final renders and other export/capture directories.
- Python caches, `.DS_Store`, local TTS tokens, model weights and transient generation caches.

## Repository-wide check caveat

Extra Period episode/asset checks and TypeScript pass. At audit time the later, unrelated House detail check in `npm run check` still expects deleted local proof WAVs under `~/.cache/cine-compose/audio-authoring/`; this is a pre-existing House provenance gap, not a missing Extra Period asset. Run `npm run check` after restoring those House proof sources if working on the whole repository.
