---
name: reel-voiceover
description: Generates, critiques and masters narrator + character voice-over for short horror reels with the same local model cine-compose uses (Aviary · Qwen3-TTS 1.7B CustomVoice, MLX), styled on the measured play.malo narrator (deep, calm storyteller, falling intonation, pause grammar, -14 LUFS) but corrected where Malo hurts clarity: slower, never too fast to follow. Builds a mastered voice track plus a line-timing file per reel from a horror-reel-script markdown, then measures it against the reference and iterates. Use whenever the user wants voice, VO, narration, dubbing, TTS or audio for a reel or a whole series, wants a voice to sound "like Malo", wants voice polish (unnatural, robotic, too fast/slow, drifting off the picture), or wants a narrator voice analysed and profiled from reference videos.
---

# Reel voiceover

Make the voice sound like a person telling you a story, not a model reading a script. Match **style** (pace, intonation, pauses, register), never a real voice's **identity**: no reference cloning of the Malo narrator or anyone else.

**The reference is a guide, not a law.** Where Malo hurts the listener (its fastest lines are hard to follow), correct it. The approved narrator (`ours_approved` in the profile) is slower and a little higher than Malo on purpose.

## Pipeline
```
- [ ] 1. Preflight: disk space, Aviary up, Qwen engine enabled        (references/aviary.md)
- [ ] 2. Cast: one narrator + roles, speakers + directions in cast.json
- [ ] 3. Pilot one reel: python scripts/build.py <reel.md>            (OUT=<dir>)
- [ ] 4. Measure: scripts/malo_voice.py + aggregate_profile.py, compare to references/malo-voice-profile.json
- [ ] 5. Critique against the targets below; fix the cause, rebuild (lines are cached)
- [ ] 6. Play it to the user (afplay) and get a listening verdict before batching the series
- [ ] 7. Batch the rest; check every reel's drift and loudness; deliver voice.wav + timing.json per reel
```

**Preflight matters:** check `df -h` first (a full disk fails mid-batch) and that the reference/source files still exist.

## Defaults (state them; change per story)
- **Model:** Aviary `qwen3_tts` CustomVoice, English, seed 197, temperature 0.9. Speakers: ryan, aiden, serena, vivian, eric, dylan, uncle_fu, ono_anna, sohee.
- **Narrator:** `ryan` through `narrator_wsola` in `scripts/voice_fx.py`: pitch −3 st (resample) + **one** atempo pass, presence EQ. The user picked it by ear over −4 st and over the Rubber Band chain. Characters each get their own speaker; one narrator voices everything else. Malo adds a second voice only when a character has earned it.
- **Context filters** on character lines: glass, PA, phone/radio, distant (`scripts/build.py` FILTERS).
- **Master:** compressor → loudnorm −14 LUFS, LRA 3, TP −1.5, plus faint room tone. Never dead digital silence.

## Targets (`references/malo-voice-profile.json`: `measured` = Malo, `build` = ours)
| Dimension | Target | Common failure |
|---|---|---|
| Pitch | deep: Malo ~92 Hz; approved ours ~105 Hz (less processing sounded more human) | TTS voices sit 115–135 Hz |
| Intonation | ~9 st range, falls ~3.3 st across a sentence | flat, or theatrical (>12 st) |
| Sentence ends | 92% fall ~4 st; **questions fall too** | rising, lilting questions |
| Pace | **3.5 w/s per line, never above 3.9**; articulation (words per voiced second) **≤ 4.4**. Malo runs ~3.7 with a fast tail we don't copy | the model drags short "dramatic" lines; dense lines become too fast to follow |
| Arc | ~5% faster in the last third, into the choice | flat pace throughout |
| Pauses | comma ~0.34 s · full stop ~0.56 s · before But/Then/So ~0.76 s · before "So, did you…" ~0.9 s | one fixed gap everywhere |
| Signature lines | "Let's rewind." slow (~2.6 w/s) | read at normal speed |
| Emphasis | front-loaded: ~70% in the first third of the sentence | stress on the last word |
| Under the voice | a bed ~10 dB below speech; never silence | dead air between lines |
| Loudness | −14 LUFS, LRA 2–4 | quiet, dynamic TTS output |

## Rules (each from a failure in practice)
1. **Directions shape mood, not tempo or pitch.** Qwen ignores "four words per second"; a stronger direction made it *more* theatrical. Fix pace and pitch in post.
2. **The ear outranks the metric.** The Rubber Band (phase-vocoder) chain scored better on HNR and still sounded metallic; the resample + single-atempo chain sounded human. HNR doesn't measure phasiness. Choose processing by an A/B listen; use metrics to explain, not to decide.
3. **One tempo pass, gentle pitch.** Never stack atempo passes (they smear consonants). Keep the pitch drop small (−3 st was preferred over −4).
4. **Cap pauses, don't delete them.** Trim the model's long internal pauses to Malo's breath lengths with crossfades, then even the pace per line.
5. **Pause grammar between lines.** The gap depends on what comes next (pivot word, resolution question). A fixed gap adds up to seconds of drift.
6. **The voice drives the cut.** Lines start on their beat or after the previous one; `timing.json` records the real starts so the edit follows the voice. Report the drift; over ~5 s, fix the pace or trim the script.
7. **Numbers can't hear.** Metrics catch pace, pitch, drift and artifacts; naturalness, emotion and casting need the user's ears. Play it and ask before batching.
8. **Cap articulation, not just pace.** A line can average 3.5 w/s and still race inside its words between pauses. Measure words per *voiced* second on the output and slow the line if it's over the ceiling.
9. **Word-error checks normalise numbers.** Whisper writes "2 %" for "two percent"; that isn't a speech error.
10. **Retake, don't over-stretch.** If a take needs more than the stretch cap to reach pace, regenerate it with a new seed (up to 3) and keep the take that needs the least processing. That's what a director would do.
11. **Shape the pace over the reel.** A calm start building into the choice (`arc_factors`); per-line pacing alone runs the arc backwards.
12. **Cache by text + direction.** A changed direction must regenerate the line; an unchanged one must not.

## Critique loop
Measure → compare every row of the targets table → name the worst gap and its cause → change one thing → rebuild → re-measure. Keep earlier takes (`-take1.wav`) for A/B. Stop when the metrics sit in range *and* the user's listening verdict is good.

**A/B by ear** for anything that changes timbre: render the same 20–30 s excerpt per variant, join them with a short beep (reference first), play with `afplay`, and ask which to keep. Change pace/pause settings by numbers; change sound by ears.

**Measuring pace:** per-line rates from `timing.json` and `voice_fx.articulation()` are reliable. Whisper's per-sentence rate in `malo_voice.py` is fine within one recording, but it segments different tracks differently: don't compare tracks with it.

## Files
| File | Use |
|---|---|
| `scripts/build.py` | reel markdown → voice.wav + timing.json (parse, generate, fx, filters, pause grammar, master) |
| `scripts/tts.py` | one Aviary generation (cached) |
| `scripts/voice_fx.py` | pause capping + formant-preserving narrator chain |
| `scripts/cast.json` | roles → speakers, directions, manners, label map for the sound column |
| `scripts/measure.py` | quick metrics for one clip (pace, pitch, range, gaps, brightness, LUFS, WER) |
| `scripts/malo_voice.py` + `aggregate_profile.py` | deep per-sentence profile of any narrator (reference or ours) |
| `references/malo-voice-profile.json` | measured reference + build settings (single source of truth) |
| `references/aviary.md` | starting Aviary, the API, the speakers |
| `references/lessons.md` | what failed and why, with numbers |

Works with **horror-reel-script**: its beat tables (`vo` column + quoted lines in `sound`, such as `Teacher, muffled: "…"`) are this skill's input.

**Keep it evolving:** add every new failure and its fix to `references/lessons.md` (with numbers) and any new setting to the profile JSON before finishing, so the next series starts where this one ended.
