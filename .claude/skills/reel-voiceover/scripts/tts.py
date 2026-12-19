"""Generate one take through the local Aviary Qwen3-TTS CustomVoice engine (cine-compose's voice model)."""
import json, os, sys, time, urllib.request

ROOT = os.path.expanduser("~/.cache/cine-compose/voice-authoring")
TOKEN = open(f"{ROOT}/data/hub-token").read().strip()
ORIGIN = "http://127.0.0.1:5050"

def _req(path, body=None):
    r = urllib.request.Request(ORIGIN + path, data=json.dumps(body).encode() if body else None,
                               headers={"Authorization": f"Bearer {TOKEN}", "Origin": ORIGIN, "content-type": "application/json"})
    with urllib.request.urlopen(r, timeout=600) as resp:
        return resp.read()

def gen(text, speaker, control, out, seed=197, temperature=0.9):
    if os.path.exists(out):
        return out
    params = {"seed": seed, "temperature": temperature, "repetition_penalty": 1.05, "control": control, "language": "english", "speaker": speaker}
    job = json.loads(_req("/api/generate", {"engine": "qwen3_tts", "text": text, "params": params, "response_format": "wav"}))["job_id"]
    for _ in range(1200):
        st = json.loads(_req(f"/api/jobs/{job}"))
        if st["status"] in ("done", "error"):
            break
        time.sleep(0.5)
    if st["status"] != "done":
        raise RuntimeError(f"{out}: {st.get('error')}")
    wav = _req(f"/api/jobs/{job}/audio")
    assert wav[:4] == b"RIFF"
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "wb").write(wav)
    json.dump({"job": job, "text": text, "params": params}, open(out + ".json", "w"))
    return out

if __name__ == "__main__":
    text, speaker, control, out = sys.argv[1:5]
    print(gen(text, speaker, control, out))
