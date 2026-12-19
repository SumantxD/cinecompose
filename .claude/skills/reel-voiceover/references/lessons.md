# Lessons (what failed, with numbers)

Read when a take sounds wrong, before changing the pipeline. From building *Extra Period* Reel 1, 2026-11-24.

| # | Symptom | Cause | Fix | Evidence |
|---|---|---|---|---|
| 1 | Voice too slow and too high | Qwen ignores tempo/pitch in the direction | Fix in post (rules 1–2 in SKILL.md) | "about four words per second" → 2.9 w/s; 118 Hz |
| 2 | Stronger direction sounded *worse* | "Brisk, deep chest voice" made delivery more theatrical | Keep the calm v1 direction; fix pace in post | range 8.2 → 10.0 st, pace barely moved |
| 3 | Slight unnatural, "big" timbre | Resample pitch drop (asetrate) moves formants with pitch | One Rubber Band pass via pedalboard, `preserve_formants=True` | HNR raw 14.1 · old 10.0 · new 11.5 dB (same length) |
| 4 | Smeared consonants | Stacked atempo (base ×1.66, then ×1.35 per line) | One stretch per line, computed after pause capping | — |
| 5 | Reel drifted 25 s off the picture | Uneven model pacing (1.2–4.7 w/s per line) + fixed 0.35 s gaps × 26 lines | Cap pauses, even each line to target pace, pause grammar | 119 s → 100 s for a 96 s script; drift 25.6 → 7.7 s |
| 6 | Pivots felt rushed | A 0.30 s pause cap everywhere flattened Malo's long pause before But/Then/So | Pause grammar: comma 0.34, full stop 0.56, pivot 0.76, resolution 0.9 | measured over 12 parts |
| 7 | "7.8% word errors" | Whisper writes digits ("2 %", "9th") | Normalise numbers before WER, or read the transcript | every word was intelligible |
| 8 | Deeper isn't free | Each extra semitone of formant-preserving shift costs clarity | Settle around −4.5 st (≈106 Hz) and prefer natural over the exact hertz | −3.5 st 11.5 dB · −4.5 st 11.0 · −5.5 st 10.3 |
| 9 | Batch would have failed | Disk had 121 MB free; brew couldn't install Rubber Band | Check `df -h` first; pedalboard bundles Rubber Band via pip (~30 MB) | — |
| 10 | Reference videos "missing" | The user had moved them to `~/Downloads/trash/` | Search with `mdfind -name` before asking | — |
| 11 | zsh loops broke | zsh doesn't word-split `$var`; `set -- $spec` failed | Do multi-value loops in Python | — |
| 12 | Direction changes didn't take effect | Cache keyed only by text | Hash the direction into the cached filename | — |
| 13 | "Dramatic" short lines still slow after fixes | The model reads some lines at ~1.5 w/s; capping at 1.6× stretch can't reach pace | **Retakes:** regenerate with new seeds (≤3) and keep the take needing the least stretch | 19 retakes; drift 8.9 → 5.2 s; pitch 101 → 97 Hz |
| 14 | Profiling our own track found 1 "sentence" | Whisper sometimes drops all punctuation on long audio | Pass a punctuated `initial_prompt` | 1 → 40 narrator sentences |
| 15 | Arc ran backwards (fast start, slow end) | Per-line pacing ignored where the line sits | Pace curve over thirds (`arc_factors`) | 4.03 → 3.64 became 3.95 → 3.86; Malo 3.61 → 3.82 (still a small gap) |

| 16 | "Worse, metallic, robotic" (take 3) | Phase-vocoder stretch/pitch (Rubber Band) adds phasiness; HNR rose so the metric said "cleaner" | Back to resample pitch + one atempo pass, chosen by A/B listening | user verdict; HNR take 2 ≈ 10 dB vs take 3 ≈ 11.5 dB, yet take 2 sounded better |
| 17 | "Sometimes so fast I can't hear" | Pace matched Malo, including its fast tail (top quarter > 4.2 w/s, max 4.7) | Target 3.5, ceiling 3.9 per line, plus articulation ≤ 4.4 measured on the *output* | max 4.70 → 3.62 w/s per line; articulation p90 4.88 → 4.39 |
| 18 | Ceiling didn't bite | Articulation was measured on the raw take inside the chain, the check on the processed take, with different levels | Measure the rendered output and re-render once if it's over | max 4.95 → 4.42 |
| 19 | Whisper said B was faster than take 3 | Per-sentence rates depend on how Whisper segments each track | Compare tracks on per-line timing and voiced-time articulation | B 4.02 vs take 3 4.25 articulation |
| 20 | A/B picked the lighter voice | Less pitch processing (−3 st) sounded more natural than deeper (−4 st) | Default −3 st | user A/B, 2026-11-24 |

| 21 | In the video, captions and voice drifted 25 s behind the cuts | cine-compose re-paces unlocked Ink lines (min hold + 0.5 s pad) | Tag every line `# locked #exact`; one clip per line cut from the mastered track | speech onsets then matched timing.json to the millisecond |

## Known gaps (approved narrator vs Malo)
- Emphasis is less front-loaded than Malo's: Qwen doesn't follow stress directions.
- The build-up into the choice is gentle, not as clear as Malo's.
- Slower and a bit higher than Malo: deliberate (clarity and naturalness), not a defect.
