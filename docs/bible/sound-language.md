# Sound Language

Sound is a main storytelling tool. Silence is a sound, and we use it.

## The motif — SND-01

Three soft bell tones: **E5 → C5 → B♭4**, about 0.62 s apart, with the last note sagging about 3% flat over 1.6 s. Long reverb, low-passed, always distant. At first it sounds like a railway signal bell. It plays **only when she is present**, never louder than 0.3, and is never explained.

## Sound ids (`src/audio/manifest.ts`)

| id | What | Source now | Wanted |
|---|---|---|---|
| `rain` | outdoor monsoon beds (stereo, loops) | synth | CC0 field recording, heavy rain on leaves and asphalt |
| `rain_indoor` | low-passed monsoon under a roof (loop) | synth | CC0 interior rain; current synth also uses roof-weighted `drip_tin` taps |
| `night_drone` | sub rumble plus breathing wind (loop) | synth | CC0 night ambience |
| `road_score` | slow low harmonics and distant air; taxi/road continuity | local procedural loop | audition; keep separate from her motif |
| `crossing_score` | restrained tension swell and distant metallic resonance | local procedural loop | audition; do not stack a loud impact over her reveal |
| `room_score` | sparse detuned wooden-string memory bed | local procedural loop | audition; keep warmth, not sentimental_release |
| `wood_creak` | floor/door timber movement in the childhood house | local procedural one-shot | CC0 real wood recording, if approved |
| `iron_creak` | restrained crossing/rail resonance | local procedural one-shot | CC0 real metal recording, if approved |
| `breath_tense` | Aarav's quiet stress breath at authored reaction beats | local procedural one-shot | appropriate permitted performance only; not the Woman's voice |
| `hum` | 50 Hz ballast hum (loop, spatial, follows its light) | synth | keep the synth, it's good |
| `tube_tick` | starter click plus buzz stutter | synth | recording of a real choke starter |
| `signal` | the motif | synth | keep the synth; maybe a recorded bell resynthesised |

| `footstep` | wet step on asphalt (used via the SND-03 macro, synced to the walk bob) | synth | CC0 recording, several variations |
| `anklets` | payal, a cluster of tiny ankle bells: **her** footsteps | synth | recording of real payal, which matters for cultural authenticity |
| `train_horn` | dissonant diesel horn, approaching | synth | CC0 Indian loco horn |
| `capture_hit` | the one loud moment (sub drop + burst + dissonant cluster) | synth | keep it designed, not recorded |

`rain_indoor` derives from the existing rain synthesis and applies a 1.2 kHz low-pass. Indoor scenes route to it in scene JSON; the outdoor leaf/earth bed fades out while roof-focused tin/puddle taps fade in. Exterior and return-road scenes retain outdoor rain. `rain` stays the outdoor identity. Existing `train_pass`, `footstep_wood`, `knock_three`, `radio_static`, cassette sounds, `fan_ceiling` and `paper_burn` have synth fallbacks. Still desired: `door_creak`, `door_slam_far`, `candle`, `frogs_insects`, plus licensed recordings.

## Audio Studio MCP authoring (2026-11-21)

The user rejected the audible quality of the expanded procedural bank. The preferred new authoring path is the supplied [Audio Studio MCP 1.2.0](https://github.com/kanaworksai-hue/audio-studio-mcp) at `9ee4eca`, not another custom synthesizer. **Sound & BGM → Open Audio Studio in Studio** opens the entire native editor inside the development-only `?audio-studio` workspace, through its local backend and a same-origin iframe. The film never launches inference, downloads weights or calls this service on startup. See `docs/pipeline.md` for the local workflow.

Eight authored **Horror recipes** prefill the real generator fields for the crossing's wet-road steps and iron, monsoon road, the Woman's signal, the wooden horse, tea-stall tube, distant locomotive and a bowed-metal instrument study. They are editable starting descriptions, not automatic soundtrack choices or scene presence. Payal retains the canon **E5 → C5 → B♭4**, 0.62-second spacing and final flat sag; recipes never invent a monster growl or a character performance. Advanced values are filled but collapsed so the generate controls remain usable. Choose, listen and edit in the supplied UI; any later asset import remains a separate approved write.

The first real native-ARM64 pilot uses official Stable Audio 3 MLX `sm-sfx` at model revision `30cb2644da54bfa63275d1bc7f1fa67fc718680f`, with all four weight files size- and SHA-256-verified before loading. It generated two distinct wet-asphalt boot candidates, processed them to 48 kHz / 24-bit mono WAVs (0.848 and 0.788 seconds), and reproduced seed 197 byte-for-byte. Native playback/Stop, A/B switching and an actual browser-driven WAV export passed with no runtime errors. Evidence and provenance: `/tmp/cine-audio-studio-local-1/`; listening copies are `~/Downloads/kaali-audio-studio-wet-boots-{1,2}.wav`.

These remain **unapproved listening candidates**, not a replacement palette or proof of a complete music/character sound remodel. They have not been registered into the immutable `library-v1`, scene JSON or the film mix. Generation/export success and codecs can not judge tone, acting, texture or horror quality. Review and select sounds in their editor before recording source, prompt, model/license and output hashes for a separately approved import. Do not use them to invent a generic Woman/monster sound or replace the bell/payal identity and existing voice boundaries.

Audio Studio MCP and its upstream runtime are MIT; the public weights use the **Stability AI Community License**, with attribution/commercial-registration conditions. The bundled T5Gemma component has its own **Gemma Terms of Use and Prohibited Use Policy**. None makes generated output automatically CC0 or commercially cleared. The two candidates are local evaluation only. ACE-Step remains an incomplete separate download evaluation; Soundbox is not installed or integrated.

The House uses `house_rain` outdoors and `house_rain_indoor` in the hallway trap. Indoor playback now uses **`indoor_rain_soft.wav`**, a fresh SFX-model take generated after the metallic/tinkling complaint—not a filter on either earlier rain file. Two candidates were generated; seed 201 was selected for lower high-frequency transient contrast, not judged perceptually perfect. Native Audio Studio game-loop export produces a 22.8-second stereo 48kHz/24-bit PCM loop with a 1.2-second crossfade and −23 LUFS target. Both source candidates and the previous indoor WAV remain preserved. Sources, prompts, model revisions and hashes: `public/audio/house/indoor-rain-soft-provenance.json`. Naturalness and seamlessness still require listening approval.

Generated House beds no longer run the legacy random drop scheduler or synthetic rain-body layer. The previous interior path gave 90% of its additional drip events to `drip_tin`; that was a separate runtime contributor, so replacing the generated recording alone would not address it. Ordinary KAALI RAAT `rain`/`rain_indoor` sounds and their existing behavior are unchanged.

### House speech hierarchy

House scenes use `audio.backgroundVolume: 0.65` for beds and score together, then `audio.ducking: 0.28` as the remaining level during speech. This leaves outdoor/indoor background audible beneath voices without allowing it to dominate. The same fields drive live Howler playback and `renderSceneAudio`; other scenes retain background volume 1 and ducking 0.7. `src/audio/voiceMix.ts` explicitly authors each recorded House line's emotional intention and gain offset: quiet recognition and intimate warnings stay restrained, while fear and urgent warnings rise. The spoken WAVs, dialogue, timing, pitch and speaker assignments do not change, and intent is not inferred by a runtime model. One-shots and footsteps remain outside this bed-ducking group. `AudioManager.getBackgroundState()` exposes the actual loop settings for technical checks; `/sound-hierarchy-v2/` records active playback and quiet/urgent comparisons. Listening/mix approval remains separate. Raw interior candidates can be auditioned at `house-rain-soft-201-source.wav` and `house-rain-soft-202-source.wav` in Downloads; the selected loop is `house-rain-soft.wav`.

## Original score and offline mix (2026-11-21)

`audio.music` selects one optional score bed in ordinary scene JSON. It is separate from `audio.ambience`, fades between musical profiles, and shares the ambience voice-ducking path. The six local assets are generated by `scripts/render-audio-design.mjs` (seed 1877, stereo 44.1 kHz) with hashes in `public/audio/design/provenance.json`. They contain no recordings, learned model weights or third-party clips. The lightweight in-browser fallbacks remain available on file-load failure.

The local Reel exporter's **Include score & scene audio** option bakes a stereo mix through `src/audio/sceneMix.ts`: saved ambience/music loops and fades, explicit sound cues with camera-listener spatialisation, and provenance-approved recorded speech. The live bed ducks to 70% under that speech; `capture_hit` and train behaviour are not replaced. Real-time random rain drops/rate/pan variations are not baked. AAC final mix is limited to a peak of 0.8. **Silent export remains available** by unchecking the option, and offline mix rendering does not unmute preview audio.

The main Studio has a visible **Sound & BGM** inspector (also opened directly with `?studio&audio`). Its **Listen** buttons use native media elements for the actual local MP3s, independent of Howler's film bus and the scene mute preference. An explicit click permits this isolated asset audition; it never wakes paused scene loops, and **Stop preview** or film playback cleans it up. **Apply to scene** changes the working `audio.music` draft with normal Undo; only the existing Save control writes the file. **Play film with sound** stops audition and unmutes the real scene mix. Preview Volume does not change the authored mix gain.

This is a deterministic sound palette and mixer, not Soundbox/ACE-Step integration, AI scene interpretation or automatic soundtrack arrangement. Any model adapter requires separate license, model, generated-output and listening review before introducing assets. The new score is distinct from the Woman's three-note `signal` and `anklets` motif; it never substitutes for those identity sounds.

## Legacy synthesis library and adaptive score (2026-11-21)

`public/audio/library-v1/` adds **217 original 48 kHz / 24-bit PCM WAV assets**: 20 music, 24 ambience, 70 foley, 12 emotion studies, 21 presence studies, 16 suspense, 16 cinematic effects, 6 jumpscares, 24 weather and 8 release/tail sources. These are deterministic synthesis studies with editable layers and room/hall approximations—not field recordings, professional voice performances or downloaded soundbites. Existing sound declarations, design assets, bell/payal identity and approved opening narration remain intact. Sources load on demand; `scripts/render-sound-library.mjs` refuses to overwrite the bank.

The 217-file bank is retained as a frozen legacy fallback; its timing/export mechanics remain supported, but audible quality is not approved. **Sound & BGM** exposes **Library**, **Layer lab** and **Adaptive score**. Editing, audition, recipe import/export and score application work on local drafts; only Save writes scene JSON. A malformed recipe reports `Recipe read failed. Layers kept.` and creates no undo entry. Generic vocal studies are not cast substitutes for Meera or the Woman.

An enabled `audio.orchestration` plan owns four independently blended stems (air, dissonance, pulse and strings) from the dread, folk, orchestral or psychological family. Phases, transitions, levels, BPM and impacts are authored explicitly, never inferred from the camera or characters. Ordinary `audio.music` remains the static fallback. A **silence** phase holds all music and ambience at zero until the next phase begins, including through an incoming transition. Impact seeks never fire the one-shot; explicit playback resolves one bounded variation and its scene-time cutoff.

Footstep variations are emitted from the actor's moving, posed foot contact and measured world position, not a timer. Aarav's global contact index cycles through each four-take group while left/right contacts retain their own positions. Meera keeps the legacy fixed step. Capture records contacts before the quiet gate so export can intentionally suppress those in silence. The offline mixer schedules the same adaptive stem/ambience curves and samples absolute scene camera time by shot index; it never uses shot-start seconds as an array index.

Browser/export evidence is in `/tmp/cine-rich-audio-1/`: native WAV audition, recipe rejection and round-trip, quiet/impact seeking and playback, and a **720×1280, 30 fps, 11-second / 330-frame** reel with AAC stereo, eight posed contacts, all four asphalt takes, −91 dB quiet frames and a subsequent measured impact. These checks are not a professional listening session, final mix or field-recording approval. **No Soundbox or ACE-Step output is bundled.** ACE-Step is a separate offline evaluation; its model weights/inference/download completion are not established here.

## Mixing rules

- Ambient beds: rain is lower inside, around 0.24–0.26 plus restrained roof taps; outside is around 0.5 where appropriate. Drone ≈ 0.2–0.3.
- No sound above 0.8. There's no loud stinger in Episode 1 except the train horn (Choice A), which cuts to silence (EDT-01).
- Spatial sounds (`spatial: true`) take the cue's `position`. The listener follows the camera.
- Dialogue (once recorded) sits clearly above the beds. Ambience ducks by about 30% under VO.
- Mobile speakers drop everything below ~150 Hz. Nothing story-critical can live only in the low end.

## Voice (provisional Hindi narrator; the rest is unvoiced)

The user's later direction explicitly permits voice-model generation. The current opening is a **provisional AI Hindi narrator**: `public/audio/vo/part1_opening_hi.wav`, generated locally with Kokoro `hm_omega` and Hindi espeak phonemisation. It is not English TTS, a human actor, or a voice clone. The earlier English prototype was withdrawn. Model weights, gated Indic Parler models, unsupported-Hindi Qwen models and non-commercial Piper voices are not bundled.

The exact caption is **रात के ठीक दो बजकर सत्रह मिनट हो रहे हैं।**, with `# vo: part1_opening_hi`. It lasts 3.861333 seconds and its `# hold` is 4.1 seconds. The rest of the opening captions moved 1.1 seconds later so speech and captions do not overlap. Film camera paths and the scene's 24.5-second duration stay unchanged. Full source/license/generation provenance is recorded next to the file. This remains an audition, not an approved professional performance.

Meera remains eight. Do not use an adult synthetic voice, an adult recording or pitch conversion as a child substitute. Keep her unvoiced unless an appropriate, permitted performance or age-appropriate voice is deliberately approved. Do not invent supernatural dialogue to make the voice library seem fuller.

Voice playback follows the scene clock, pauses/scrubs silently, cancels stale loads and ducks ambience by 30%. Generation happens outside the game; the browser plays only locally baked audio and does not call a speech service. The other lines remain captioned until their own recordings and language/performance choices are approved. `scripts/check-voice-playback.mjs` checks actual playback, seeking, pause/resume and stale-request cancellation.

### Voice Acting Studio — Aviary + VoxCPM2 research (2026-11-21)

**Sound & BGM → Open Voice Acting Studio** opens the complete **Aviary** web editor in the development-only `?voice-studio` workspace: reference library, history, single/A·B synthesis, audition and downloads—not a replacement speech interface. Six project presets fill its acting-direction field: **Normal, Suspicious, Scared, Terrified, Monologue, Whispering**. They do not infer a line's language, emotion or character, and they do not generate or assign audio.

The English/Hindi research profile uses **Aviary `d7c666a`** with a local VoxCPM2 MLX adapter and **aufklarer/VoxCPM2-MLX-int8** at revision `471a37b`. Aviary is MIT; this weight publication declares Apache-2.0. Its English/Hindi support claim does not establish convincing Hindi acting or commercial clearance for a particular reference or performance. Every required file must match the pinned size/checksum or Git identity before model loading; a local guard fails closed on incomplete assets. See `docs/pipeline.md` for the local workflow and current measured evidence.

A character profile means one explicitly selected, permitted reference reused across takes, not a mood-named voice. The provisional synthetic narrator may be used only as a local research reference; that does not approve final casting or imply rights to use its identity elsewhere. **Meera remains locked—no child voice and no adult substitute.** The Woman never automatically receives screams, growls or monster effects. Each chosen adult reference needs consent/rights, and English/Hindi language plus emotional direction remains explicit per line.

All generation, comparison and listening happen outside the film. Candidates stay outside `public/audio/vo/`, the scene JSON and the score until a separate performance and provenance-approved import. On 2026-11-22, the verified local runtime completed seven distinct 48 kHz mono WAVs: six Hindi delivery directions plus one English Normal take, all using one labelled research reference, seed 197 and retained direction metadata. Matching History playback/Stop was measured for every candidate, with no browser runtime errors; that is technical verification, not a language, acting, identity or naturalness verdict. The seven listening candidates remain unapproved under `~/.cache/cine-compose/voice-authoring/proof/candidate-benchmark.json`, with copies in `~/Downloads/`. Production, film startup and ordinary playback need no Aviary server or model weights; the existing opening and deterministic film audio remain unchanged.

The user rejected the VoxCPM2 takes' audible quality on 2026-11-22. Their technical generation/playback evidence remains archived, but they are not a candidate palette for film assignment.

### Qwen3 CustomVoice — English full-precision study (2026-11-22)

The next local evaluation uses **Qwen3-TTS 1.7B CustomVoice bfloat16 through MLX**, not the initially discussed 8-bit VoiceDesign. The named **Ryan** speaker remains fixed while the acting preset changes; Aiden is an optional later comparison. This better fits recurring narration than repeatedly deriving timbre and performance from one invented voice description. See decision 98 for the comparison against the official Hugging Face Space's actual PyTorch/bfloat16 implementation. Matching dtype does not imply identical output across two implementations.

The existing Aviary Qwen adapter now exposes description, explicit language and speaker controls, and preserves all audio from every paragraph. **English is explicit and Hindi is not declared by this checkpoint.** Meera remains locked, with no child voice or adult substitute. No cloning reference is assigned to CustomVoice. Real embedded controls, named parameters and mobile ≥56px text/select targets are verified without inference. Repository and revision pinning, resumable downloads and exact file/tensor verification gate the first actual speech job. Technical codec/playback checks still will not determine subjective voice quality. No new candidate enters film VO or scene JSON before listening approval. The full bfloat16 checkpoint and its hashes have now loaded successfully. Seven real English 24 kHz takes exist (six acting directions plus a two-paragraph example), each with preserved Ryan/language/seed/direction parameters and matching native History playback/Stop. Their listening copies use `~/Downloads/kaali-qwen-customvoice-<take>.wav`; the report is `~/.cache/cine-compose/voice-authoring/proof/qwen-benchmark/report.json`. Their performance and speaker consistency remain the user's listening decision.

Radio and cassette lines get a band-pass (SND-02); Meera's tape voice is ideally recorded through a real cassette deck. The narrator remains non-positional; existing spatial effects retain their authored positions.