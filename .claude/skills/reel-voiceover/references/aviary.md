# Aviary + Qwen3-TTS (cine-compose's voice model)

Read when starting the voice server, choosing speakers, or calling the API directly.

## What it is
- cine-compose (`~/orca/workspaces/cinecompose/cine-compose-first-story`) voices its films with **Qwen3-TTS 1.7B CustomVoice, bfloat16, through MLX**, served by a local **Aviary** hub. See that repo's `docs/pipeline.md` ("Qwen3 CustomVoice follow-up", "House Voice Director") and `scripts/house-voice-controls.json`.
- Checkout: `~/.cache/cine-compose/voice-authoring/aviary`. Model: `~/.cache/cine-compose/voice-authoring/models/qwen3-tts-custom-voice-bf16`, offline (`HF_HUB_OFFLINE=1`). Engine config: `aviary/config.toml` → `[engines.qwen3_tts] enabled = true`.
- Hindi is not supported by this model; English only.

## Start / check
```sh
cd ~/.cache/cine-compose/voice-authoring/aviary && ./scripts/hub.sh start   # status | stop | logs
```
Loopback only: `http://127.0.0.1:5050`. Auth: `Authorization: Bearer $(cat ~/.cache/cine-compose/voice-authoring/data/hub-token)` plus `Origin: http://127.0.0.1:5050`. The engine shows `status: stopped` until the first request loads the model (slow the first time).

## API
- `GET /api/engines` → find `id == "qwen3_tts"`; `capabilities.params` lists `speaker` choices, `language`, `control`, `seed`, `temperature`, `repetition_penalty`.
- `POST /api/generate` `{"engine": "qwen3_tts", "text": "...", "params": {"speaker": "ryan", "language": "english", "control": "<acting direction>", "seed": 197, "temperature": 0.9, "repetition_penalty": 1.05}, "response_format": "wav"}` → `{"job_id"}`
- Poll `GET /api/jobs/{id}` until `status` is `done`/`error`, then `GET /api/jobs/{id}/audio` (24 kHz mono WAV). `GET /api/history/{id}` returns the exact params used.
- `scripts/tts.py` wraps this and caches by output path.

## Speakers (CustomVoice built-ins)
ryan · aiden · serena · vivian · eric · dylan · uncle_fu · ono_anna · sohee. Measured on one Malo-style direction (raw, before processing):

| Speaker | Median pitch | Range | Pace | Note |
|---|---|---|---|---|
| ryan | 118–134 Hz | 8.2 st | 2.9 w/s | closest intonation to Malo; the narrator default |
| eric | 123 Hz | 10.1 st | 2.7 w/s | slower, more theatrical |
| aiden | 142 Hz | 11.9 st | 3.6 w/s | young male; good "you" lines |
| dylan | 188 Hz | 14.7 st | 3.0 w/s | |
| uncle_fu | 213 Hz | 6.3 st | 3.7 w/s | |
| vivian | — | — | — | adult woman (cine-compose's mother) |
| serena | — | — | — | young woman/girl |

## Directions
The `control` text is acting direction, kept separate from the spoken text. It moves mood and register, not tempo or pitch (see `lessons.md`). Say "Say every word exactly as written." to stop the model adding or repeating words.
