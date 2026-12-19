# The Malo blueprint (measured)

Read when writing in Malo pace, planning a series, or producing the reel (shots, captions, UI, voice, sound). Everything here was measured from the play.malo **"Subway"** series: Parts 1–11 and 13 (Part 12 missing), screen-recorded from Instagram. Methods: 1 fps contact sheets, Whisper word timestamps, ffmpeg cut, loudness and silence detection, per-line pitch, spectrograms. Raw per-reel breakdowns are in `../research/subway/`.

**Contents:** 1 Numbers · 2 Series architecture · 3 Part templates (pilot, middle, late) · 4 The choice system · 5 Narration style · 6 Scene and visual spec · 7 Audio spec · 8 Engagement lessons · 9 Where we beat Malo

## 1. Numbers (all 12 parts)
| Measure | Value |
|---|---|
| Duration | 90–108 s (Parts 1–8, 10); 131–136 s (Parts 9, 11, 13: two-act or mythology-heavy parts) |
| Words per part | 257–363, average 298 |
| Words/s overall | 2.37–2.98, average 2.75 |
| Words/s while speaking | 3.6–4.2, average ~4.0 |
| Speech share of runtime | 66–74% (gaps are sub-second breaths, not silences) |
| Gap between sentences | median ~0.5 s; gaps > 1 s: 0–3 per reel |
| Sentence length | mean 6.8 words. 23% are 1–3 words, 32% 4–6, 27% 7–10, 13% 11–15, 4% 16+. Shortens across the series: 11.9 in P1 → ~5 in P9–P13 |
| "you/your" | ~10% of all words, 24–37 per part |
| Shots | a cut every ~2.2–3.0 s (detectors undercount; ~40 cuts per 100 s by eye) |
| Shot mix (P1) | ~35% ECU/CU/insert, ~30% MS/MCU, ~35% WS |
| VO starts | at 0.0 s, every part |
| Loudness | −14.2 to −14.5 LUFS integrated, loudness range only 2–4 LU |

The figures below describe the supplied recordings. Build an original episode around its immediate goal and cause-and-effect sequence first. See [the blind-entry pass](story-clarity.md).

## 2. Series architecture
**Acts (13+ parts):**
- **Trap (P1–3):** mundane premise, one rule, quick deaths. Each part adds a location and a personal hook ("It's you." Your photo dated "Tomorrow").
- **Quest (P4–8):** a guide (the dead driver, by payphone) and a goal (the control room). Antagonists are heard before they're seen. **Midpoint (P8):** goal reached; the guide's recorded video explains the mythology. It's the only part ending on a printed rule instead of a question.
- **Fake finale (P9, 135 s):** full escape, home, colour floods back, the UI pill disappears. "You've been missing for months. For you, it only lasted one night." Then the first rule returns with family stakes: your sister's bag on an empty train.
- **Loop (P10–13):** copies, doubles, loops. Stakes climb from your life → your sister → your identity (the guards are your 121 dead selves) → the story itself (the narrator is a dead man's tape).

**How it sustains 13 parts:**
1. **Clues the protagonist encounters**, often as **found text or an overheard voice**: a note, a departure board, a game screen, a payphone, an engraving, guards through a door, a dossier, a VHS video, a voice message, a PA, scratch marks. The narrator never states a rule in its own voice until it becomes a character.
2. **Reveals repurpose earlier lines.** A throwaway line in a P3 death branch ("They'll be so happy to see you again") becomes P13 canon. "Let us explain" (P7 → P13). The box you hid in (P6 → P11 "You're always in the box" → P13 "The box, worn soft"). "Your two sisters" in P7's dossier → the P9 cliffhanger.
3. **Clocks stack:** phone 23:41 → 23:59 → 02:00 → "before 5am" → "Nobody reaches five." Countdowns ("Five seconds left", "Ten seconds… Twenty seconds…") pace scenes without screen time.
4. **The format becomes the plot.** "Let's rewind" is the branch pivot from P2; in P13 it's literal (a tape rewinding, the narrator asking "did you let me rewind"). Deaths become "takes" ("Take 123", "You've died 121 times").
5. **The narrator becomes a character:** neutral storyteller (P1–10) → takes sides ("the driver has never lied to you. Not once." P11) → is the dead driver's tape (P13) → dies (3.2 s of digital silence) and the sister takes over the telling.
6. **Losing branches evolve:** death (P1–3) → capture (P4–8, P10) → loop or loss (P9) → reset (P12→13). Length shrinks from ~40 s to ~16–25 s once the audience knows the format.
7. **Canon rewards curiosity over safety** (board the train, answer the payphone, take the truth corridor, open the door, follow your sister). The losing option is usually the "escape" or "obey" one. Viewers learn this meta-rule, which makes later picks feel earned rather than random.
8. **Recaps return late:** from P11, 2–3 fragment lines ("You missed the last train. Your sister went down to find you. Now there are two of her.") before the question, once mythology is dense.

**Mystery DNA (measured):** across all 12 parts no person is ever named. People are roles ("the driver", "your sister", "the guards", "they"); only places are named (Ashford Road, Station Zero, Platform 9, Corridor A). The hunters' motive is withheld for 7 parts ("you have no idea what he wants", "This train chose you for a reason. And you still don't know what that reason is."), and the P8 explanation answers *what* they do, not *why*. Absurd rules are stated deadpan: a game screen in a train, a silent train, your photo dated tomorrow, months passing in one night.

**Mysteries in Subway:** some plants take several parts to pay off. Left open after P13: the torn-off Rule 2 page.

## 3. Part templates
Budget ≈ 2.75 words per second of runtime (≈ 4 while speaking).

### Pilot (Part 1: 97 s, 265 words, 780K likes)
| t (s) | Beat | Picture | VO pattern (words) |
|---|---|---|---|
| 0–7 | **Premise + trap** | The mishap is already happening in shot 1 (train pulling out). Boy at open exit around 3.6 s. Gate across exit around 4.0 s. Station sign by 5.8 s. | "Imagine you [miss the last train home] and the second [it leaves], [the gates slam shut behind you]." (18) |
| 7–10 | Place + isolation | Sign insert with the place name; high wide, tiny figure | "[Ashford Road] station. You're completely alone." (6) |
| 10–24 | **No way out** | 2–3 readable inserts that each close an escape route: phone 3% + time, No Service, board "NEXT TRAIN 05:30". The board is visible in the establishing wide before he looks up | Wry list with numbers: "3% battery and, of course, no signal at all." → "so you have no choice but to [spend the night]." (40) |
| 24–43 | **The rules prop** | Found paper taped to glass; slow push. Rule 1 read aloud; **Rule 2 visible but not read** (it comes true later); the page torn | "But then you notice… It says, [header]. And right below, rule number one, [rule]. The rest of the page has been torn off." Then false reassurance: "You smile and think it's probably just a joke." (50) |
| 43–47 | **Calm, then drop** | The quietest second of the reel, then a clock insert (23:59) | "But then, exactly at midnight, every single light goes out." (10) |
| 47–68 | **The rule's object arrives** | Blackout grade; headlights; the empty train stops silently in front of you; doors open on an empty car | "…but something is wrong. It doesn't make a single sound… not a single passenger." (40) |
| 68–86 | **Second threat behind** | Rule insert again, now **circled red**. Legs → eyes in the dark → black figure at your shoulder; hero's face carries the fear in ECU | "You remember the note… you hear footsteps behind you. Slow. Incredibly slow… right behind your shoulder… Something is breathing, right behind you." (50) |
| 86–95 | **Clock + options as objects** | Doors start closing. Tags pop in with leader lines to the door (GET ON) and to the hero (STAY), then dock top | "The doors start to close. You have two choices. You get on the train, or you stay alone in the dark with whatever is standing right behind you." (40) |
| 95–97 | **Question** | ECU, shocked face | "So, what would you do?" (5) |

Both options break something the viewer was told. Music only here: a tonal bed swells from ~80 s into the question.

### Middle part (95–105 s, ~285 words, sentences 7–8 words)
| t (s) | Beat | Words |
|---|---|---|
| 0–4 | Open **on the previous part's last frame**, tags still on: "So, did you [A], or did you [B]?" | 10 |
| 4–20 (up to 45) | **Losing branch** (top pill names it): "If you chose [loser], …" brief false calm → threat → **cut on the act** ("it lunges at you", "They're back."). Optionally plant one line that becomes canon later | 45–110 |
| +1 | "Let's rewind." alone, over a VHS rewind effect, pill removed, ~1 s sound dropout | 2 |
| next 35–55 | **Canon branch** (pill switches): "If you [winner], …" Stealth action in short sentences. One diegetic info drop (overheard, a call, a screen) when a new fact changes the current problem | 120–150 |
| last 15 | Stage the binary **by eye** ("You look at the door. Then at the pile of papers.") + a deadline line ("they'll be back any minute") | 25 |
| last 3 | "So, what do you do?" (+ optionally "Do you [A] or [B]?" as the tags animate in) | 8 |

### Late part (130–135 s, ~330 words, sentences ~5 words)
| t (s) | Beat | Words |
|---|---|---|
| 0–5 | Recap in 2–3 fragments: "You [premise]. [Escalation]. Now [twist]." | 12–15 |
| 5–8 | "So, did you [A], or did you [B]?" | 10 |
| 8–28 | Losing branch that's **emotional, not physical** (a loss, a loop, a copy). Ends on an image that threatens someone else | 50 |
| ~29 | "Let's rewind." | 2 |
| 30–95 | Canon: descent to a new space; a callback that answers an old question ("You never asked who set it off."); a **counted** set piece ("Ten seconds… Twenty seconds…"); the narrator gives commands ("Go." "Get in the water.") | 170 |
| 95–120 | Reunion or reveal with a meta line ("You forget. I don't.") + a number that recasts the series (21 marks, 121 deaths) | 60 |
| 120–133 | Two voices pull opposite ways ("Don't answer it. Break the glass." / "But the driver has never lied to you."). End on a flat aphorism; the question may shrink to "So…" or vanish | 30 |

### Two-act part (fake finale, ~135 s)
Escape payoff (~65 s) → tonal reset (UI pill gone, bright colour, "months for them, one night for you") → new arc (~66 s) with a new voice → cliffhanger that turns the first rule against family.

## 4. The choice system
- **Resolution opener (every part from 2):** "So, did you X, or did you Y?" in past tense, over the previous end frame with both tags re-shown.
- **Losing branch first, always** (12/12), canon second, joined by **"Let's rewind."** Everyone sees what their vote did; the creator still picks canon. The canon tag letter varies (A, B, A…), so position never gives the answer away.
- **Deaths are never shown.** Threat close-up (the glowing grin) + one cruel line ("This is your home now.") → 0.6–1 s black → rewind. No gore, platform-safe.
- **Losing branches carry information** (P7's dossier, P3's "so happy to see you again"). Viewers who picked wrong are rewarded.
- **Options:** physical, binary, 1–3 words: GET ON / STAY · EXIT / ANSWER · SNEAK OUT / STAY HIDDEN · LISTEN / OPEN · YELLOW / BLUE · TAKE HER HAND / RUN · REWIND / STOP THE TAPE.
- **Prompt evolution:** "You have two choices." (P1 only) → "So, what do you do?" → dropped late ("So…", or an aphorism like "Every mistake is final.") once the audience knows the format.
- **Two-voice dilemmas** in late parts: "Two voices. Only one of them is your sister."

## 5. Narration style
- **Second person, present tense**; past tense only in "So, did you…". The narrator assigns actions *and* thoughts ("you smile and think it's probably just a joke", "Your heart stops."). The viewer chooses the action; the narrator owns the feeling.
- **Constructions (series counts):** "If you…" 28 · "Then…" 21 · sentence-initial "But…" 18 · "never" 17 · "Let's rewind." 11 · "Suddenly" 11 · "slowly" 11 · "right behind / in front of you" 12 · "You realise / know / remember…" 11 · "So, what do you do" 8 · "at that exact moment" / "exactly" · "every single" / "not a single".
- **Register:** plain spoken English, A2–B1 vocabulary, concrete nouns (last train, phone, battery, board, booth, note, footsteps). No gore words, no profanity, never more than two adjectives. The threat is "something" / "whatever" until named. Intensifiers: completely, every single, exactly, incredibly.
- **Fragments for impact:** "Hard." "Nobody." "Tomorrow." "It's you." "Warm. Real."
- **Wry warmth early, none after the turn:** "and of course, no signal at all", "probably just a joke between co-workers".
- **Repetition with escalation:** "Slow. Incredibly slow. Coming closer." / "It's her voice. Exactly her voice." → (two parts later) "That's your voice. Exactly your voice."
- **Numbers are specific and odd:** 3%, 5:30am, 1998, Platform 9, 121. Said aloud and shown.
- **Triple redundancy:** every fact is spoken, captioned *and* readable on a prop. Leave **one** visible-but-unspoken detail per part (P1's Rule 2) for rewatchers.

## 6. Scene and visual spec (for generating shots)
- **Hero:** a glossy white artist's mannequin (sphere head, ball joints), ungendered. **2D black line decal face**; the face does the acting, the body barely moves. Six expressions: neutral dot eyes · angry brows · sad droop · contented smile · worried wavy mouth · **shock: target-ring eyes + O mouth**. A reaction ECU follows every reveal.
- **Face grammar (frame study, 2026-11-24):** the emotion lives in **brow angle + eye shape**, not the mouth: V brows = determined/angry, raised inner brows = worried, closed arcs = dread or calm, target-ring eyes = shock. Brows are thick strokes, readable at phone size. **The expression changes on the cut, never mid-shot**: one reaction ECU per emotional beat, each with a new face. The cast (you, crush, villain) keep one fixed design so the face change is the only variable.
- **Render quality (what makes it look expensive):** clean, mostly-unweathered surfaces (white tile with one colour stripe, painted walls), real modelled fixtures (tube fittings, benches, payphones), **glossy specular** on characters (a bright highlight on every head), one strong coloured key per scene with deep but readable shadows, shallow DOF on inserts and ECUs, faces always lit. Grime is a story beat, not a default texture.
- **Entity:** the same rig in glossy black, glowing white dot eyes; later a glowing toothy grin (jagged teeth = angrier). **Measured villain ladder:** glowing dot eyes alone in the dark → red dots (it sees you) → dots + thin crescent smile ("not yet") → wide block-toothed grin (the reveal) → ^ ^ closed eyes + grin (gleeful) → slanted bar eyes + zigzag shark-tooth grin (top menace) → gaping open mouth (the lunge). Red rim light and red eyes mark capture. In cine-compose this is the `evil` cue (see `cine-compose-video.md`). Seen in fragments first (legs, eyes in the dark, half a head). Upgrades are cheap add-ons (grin decal, knife, driver's cap). Copies are given away by the grin.
- **Sets:** real, mundane, readable: tiled platform, exit stair with folding gate, staff booth, tunnel mouth, train car, corridors, control room, archive, lockers. **A sign insert names every new location.**
- **Readable props carry the plot:** phone lock screens with time + battery, LED boards, clocks, the rules note, maps, dossiers, screens, scratch tallies. Inserts are tilted, shallow depth of field, slowly pushed.
- **Palette as state:** neutral cold fluorescent (normal) → blue-black (blackout) → sepia (searching) → green (hope, exit, control room) → red (alarm, capture) → saturated colour (false escape). **Saturated red only on danger objects** (bag, keys, axe, payphone, grins).
- **Camera:** slow push-ins on everything; tracking beside trains; low angles for threats, boards and legs; high wides for isolation; the hero from behind when facing the unknown; POV inserts rare (a keyhole matte, once).
- **Captions:** heavy geometric sans (Montserrat/Poppins ExtraBold-like), **ALL CAPS, white, soft dark shadow**, 1–3 words (usually 2), punctuation kept, **centred at ~62% height**, dropped to ~75% when a prop needs the centre. Cards change every phrase (2–3 per second) and fade up grey → white.
- **Choice UI:**
  - **Tags:** dark rounded pill, thin white outline, white bold caps label, a coloured number or letter badge on the left (1/A blue or green, 2/B red or amber; recoloured to match the objects, e.g. yellow/blue buttons).
  - **Leader lines:** thin white lines to a **glowing dot on the real object** (door, hand, button, tape key). Tag A pops in, B fades in, as each option is spoken; then they dock to a top row (~15% height).
  - **Branch pill:** a white pill top-centre names the branch now playing ("A REWIND"); it vanishes on black frames, rewinds and false endings.
  - **Rewind:** "◀◀", VHS tear bands, a 1.5–2 s reverse micro-montage (7–10 cuts).
  - No timer, no end card, no logo. The reel ends on the question and a shocked face.

## 7. Audio spec (for generating voice and sound)
- **One narrator:** a calm, deep male storyteller. Measured over 435 sentences: median 92 Hz; ~3.7 words/s per sentence, the same on short and long lines, ~5% faster in the last third; pitch falls ~3.3 st across each sentence and 92% of endings fall (questions too); emphasis front-loaded; pauses comma 0.34 s, full stop 0.56 s, before "But/Then/So" 0.76 s, before "So, did you…" 0.9 s; "Let's rewind." slow (~2.6 w/s). AI TTS is fine (Malo discloses AI narration). Generate it with the **reel-voiceover** skill (full profile: its `references/malo-voice-profile.json`).
- **Character lines:** the narrator voices them in Parts 1–8, often **filtered** (phone band-pass, through-a-door muffle, inside-a-box, underwater). A second voice (the sister, ~200–250 Hz) arrives only in Part 9, when a character has earned it. Swapping narrators is a story event (P13).
- **Bed:** a continuous sub-bass rumble (< 200 Hz), no melody. The pilot alone adds a tonal pad at 0–4 s, a power-down hit + falling sweep at the blackout, and a tonal tension bed swelling for the last ~17 s into the question.
- **Master:** −14 LUFS integrated, loudness range 2–4 LU (heavily compressed, phone-ready). **No stingers.** The loudest second lands on information (the rule, the stakes, the photo), never on a scare.
- **Silence is an event:** ~1 s dropouts at rewinds; the quietest second just before the first drop ("just a joke…" → "But then, exactly at midnight"); one 3.2 s digital silence per series, when the narrator dies and time freezes.
- **Diegetic sound as clock:** a ringing payphone, a PA alarm ("Intruder spotted. Platform 9."), counting aloud.

## 8. Engagement lessons
| Part | Likes | Sends | Sends ÷ likes |
|---|---|---|---|
| 1 | 780K | 176K | 22.6% |
| 2 | 441K | 64.8K | 14.7% |
| 3 | 208K | 28.4K | 13.7% |
| 4–6 | 166K → 144K | ~20K | ~12% |
| 7–9 | 139K → 157K | — | — |
| 10 / 11 / 13 | 105K / 95K / 73K | — / — / 10K | — |

- **The pilot does the sharing.** A universal "Imagine you…" premise earns sends; sequels retain. Spend the most craft on Part 1 and its first 7 seconds.
- **Decay is ~45% per part early, then a plateau** around parts 4–9 (the loyal audience), then a slide as mythology gets dense. Recaps and a fake finale (P9) bump it.
- **Sends beat comments ~10–20×.** Write for "send this to a friend", not for comment counts.

## 9. Where we beat Malo
Malo's own weak spots, from the breakdowns. Keep the format; fix these:
- **Blind choices** (yellow vs blue) and "trust me" picks aren't fair. Keep our fair-death contract (`choices.md`): a tell on screen before every lethal option.
- **Telling the reveal** ("this man is a psychopath"). Show it with an action instead.
- **Repeated beats:** P3's losing branch repeats P2's almost line for line. Vary the death grammar every part.
- **Mannequins cap fear** and read cute-creepy. Fine for the brand; for KAALI RAAT keep humans at medium or wide distance.
- **Rewatch detail.** Keep important facts audible and visible. An optional extra detail can reward a second viewing.
- **Generic Western setting.** A specific folk rule (`folk-rules.md`) gives Indian viewers a rulebook they already own.
