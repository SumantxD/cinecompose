# THE HOUSE THAT CHOOSES

Separate English horror series. It does not share KAALI RAAT's characters, folklore, dialogue or casting.

## Episode 1 — The House in the Rain

Target: about 90 seconds on the surviving route, excluding the time spent making choices. The first voiced cut is approximately 97 seconds of film before the final choice; the fatal route is approximately 71 seconds. Playable from `?episode=house-in-rain`; production needs no inference service.

The unnamed player drives alone at midnight. Their car stops on a deserted forest road, their phone has no network, and an old house offers shelter. A mother and two children wait at the door. The girl silently warns the player not to enter.

### Casting and character rules

- **You / the player:** an ordinary stranded adult, seen in film coverage as well as occasional phone/photograph inserts. Not Aarav. Face casting is deliberately generic until this series chooses a recurring protagonist.
- **The mother:** courteous until crossed. Her pale face and completely black eyes appear only on the fatal interior route. She is not the Woman from KAALI RAAT and does not inherit her history, costs or movement rules.
- **The girl:** initially still and frightened. She looks directly at the player and mouths `DON'T ENTER`. On refusal she acts to save them. **The warning is silent in playback:** her subtitle and saved visemes remain, while `# mime: house_033` deliberately excludes spoken audio. The archived voice study is not assigned or approved.
- **The boy:** initially still and smiling. He later offers a photograph of the player inside the house, taken at least twenty years earlier.
- The children's proportions must be purpose-built child proportions, not a stretched adult or KAALI RAAT's Meera. Voice casting is provisional until listened to; no real child's voice is cloned.
- `ONE OF THEM IS NOT ALIVE` does not identify which person. Episode 1 never explains the photograph, the family or the house's mechanism.

### Outcomes

1. **Enter:** the lights fail, the mother appears behind the player, and hands pull the player through the floor. `YOU DIED`, with a return to the door decision.
2. **Refuse:** the girl throws a warning note; the boy interrupts the escape with the old photograph. The surviving route reaches the four-person image, its written warning and its choice hook.

The last two options are for Episode 2: flee with the photograph, or return and ask who the fourth person is. Episode 1 records the selected hook only. It does not pretend Episode 2 has been built or reveal its outcome.

### Timing

| Beat | Scene id | Target |
|---|---|---|
| 0:00–0:25 | `house_arrival` | car failure, phone, house and invitation |
| 0:25–0:45 | `house_warning` | the girl's silent warning and decision |
| 0:45–1:05 | `house_trap` | wrong choice and death |
| 0:45–1:10 | `house_refuse` | refusal, note and interrupted escape |
| 1:10–1:20 | `house_reveal` | photograph and `Welcome back` |
| 1:20–1:30 | `house_cliffhanger` | four people and the written warning |

## Visual and sound direction

Rain, wet asphalt, dense forest, a large weathered house and a warm readable porch. The camera observes the player more often than it borrows their eyes. Portrait is composed deliberately, not cropped from landscape. Warmth belongs to the invitation; cold headlights and moonlight are the abandoned outside world.

English voices are locally generated, explicit per-line audio—not browser speech synthesis. Keep the mother's invitation inviting, the girl frightened rather than theatrical, the boy unsettlingly calm, and narration restrained. Descriptive actions can remain captioned rather than over-narrated. The provisional cut uses 23 recorded speech/effect cues from 33 preserved takes, with pitch-preserving narration/mother timing edits. All 23 have deterministic viseme tracks derived from their published WAVs. No take constitutes approved acting or casting, and no real child's voice is cloned. Source, controls and hashes: `public/audio/house/provenance.json`.

Outdoor scenes use `house_rain`; the hallway trap uses `house_rain_indoor` with the fresh `indoor_rain_soft.wav` SFX-model take (not a filter on an older rain recording). Native game-loop processing produces 22.8s stereo 48kHz/24-bit PCM with a 1.2-second crossfade. House generated beds do not trigger the legacy synthetic drip scheduler; the previous `drip_tin` contributor could otherwise persist even after replacing the rain WAV. Both new candidates and the old asset are preserved. Sources and hashes: `public/audio/house/indoor-rain-soft-provenance.json`. The existing KAALI RAAT rain IDs and immutable sound bank are unchanged.

House beds and score use a shared 0.65 background level and duck to 0.28 during speech, in both live playback and offline export. `src/audio/voiceMix.ts` gives each recorded line an authored emotional gain, restrained for quiet/cold delivery and stronger for fear/urgent lines. Spoken recordings, lip-sync, timing, dialogue and pitch are unchanged. Thirty-three story-timed spatial detail cues use 19 local Stereo MCP-generated assets for engine idle/stop and failed ignition, contact/cloth/paper/breath, restrained crying, door/electrical/floor details and deterministic wet/wood footsteps. Sources: `src/voice/sfx-direction.json`, `public/audio/house/details/` and its provenance. These add detail, not final sound-design approval. Naturalness, acting and subjective listening/mix approval remain separate.

The separate restrained score is generated through Audio Studio MCP and exported through its native game-loop workflow. Do not reuse the KAALI RAAT three-note/payal identity. One fatal impact is the episode's loudest beat. The entry click explicitly enables sound; KAALI RAAT's sound-default remains unchanged. The family uses the shared film facial library through `scene.props.acting`, with bounded head motion, expressions, seeded blinking and gaze. The same controls are available in Studio → Face; the signals are not hardcoded to the House. Characters without a facial profile keep their existing behavior.

The added hair-proxy attachment was rejected and is **no longer attached to the House family**. Their original materials, head shapes, peripheral details and facial animation are restored. The Quaternius-derived asset, source hashes and licensing remain preserved in `public/models/head-proxies/` as an inert optional study; it is not a photorealistic face replacement and does not change Meera or KAALI RAAT actors. Prototype casting, subjective listening/mix approval and photorealistic close-up acting remain unapproved.

The development **Voice Director** at `/?voice-director` carries the complete House branch context, emotional scene phases, per-beat directions and fixed speaker identities. Twenty-six spoken emotional beats each have three preserved local CustomVoice candidates (78 actual WAVs), auditionable with A/B and editable directions. Revisions use new request fingerprints and never discard prior takes. Candidates remain outside film assignment pending listening/casting approval; the mimed warning is excluded. This is an acting workflow, not runtime inference or automatic voice promotion.

The decision Reel reuses the real warning → enter choice, stops the early trap before the blackout/death, reverses that footage with nonverbal sound at 2×, then actually selects the refusal branch and ends on a question. It is an editorial rewind, not negative game-clock playback or a replacement for the complete fatal branch. Completed source clips and verification frames are retained; the Reel has no credits or administrative save card.
