"""Build a reel's voice track from a horror-reel-script markdown file.
Parses the beat table (vo + quoted character lines in the sound column), generates every line with the
cast voice (Aviary · Qwen3-TTS CustomVoice), applies the natural narrator chain and context filters,
lays lines on the beat clock with Malo's pause grammar, and masters to the measured profile.

Usage: python build.py <reel.md> [...]      env: OUT=<dir> (default ./voice-out), CAST=<cast.json>
Outputs per reel: <name>-voice.wav (mastered), <name>-timing.json (real start/end of every line)."""
import hashlib, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tts import gen
from voice_fx import narrator, narrator_wsola, cap_pauses_file

PROFILE = json.load(open(os.path.join(HERE, "..", "references", "malo-voice-profile.json")))["build"]
PROFILE.update(json.loads(os.environ.get("BUILD_OVERRIDE", "{}")))  # A/B: BUILD_OVERRIDE='{"narrator_fx": {...}}' 
CAST = json.load(open(os.environ.get("CAST", os.path.join(HERE, "cast.json"))))
SR = 48000
PIVOTS = ("but", "then", "so", "suddenly", "and", "if", "imagine", "let's")

FILTERS = {  # context filters for character lines
    "none": None,
    "glass": "highpass=f=180,lowpass=f=1600,volume=-5dB",
    "pa": "highpass=f=300,lowpass=f=3400,aecho=0.8:0.55:70|140:0.35|0.2,volume=-2dB",
    "phone": "highpass=f=400,lowpass=f=3200,asoftclip=type=tanh,volume=-3dB",
    "distant": "lowpass=f=2800,aecho=0.8:0.6:180:0.3,volume=-7dB",
}

def role_of(label):
    """Map a sound-column label ('Teacher, muffled by the glass') to (role, filter, manner)."""
    l = label.lower(); filt = "none"
    if any(k in l for k in ("muffled", "through the glass", "through the door")): filt = "glass"
    if " pa" in f" {l}" or l.startswith("pa"): filt = "pa"
    if any(k in l for k in ("radio", "on your phone", "on the phone", "voice message")): filt = "phone"
    if "from the stairs" in l or ", far" in l: filt = "distant"
    for role, keys in CAST.get("_labels", {}).items():
        if any(l == k or re.match(re.escape(k) + r"\b", l) for k in keys):
            manner = next((m for m in CAST[role].get("manners", {}) if m in l), "plain")
            return role, filt, manner
    return "NARRATOR", filt, "plain"

def parse(path):
    beats = []
    for line in open(path, encoding="utf-8"):
        m = re.match(r"\|\s*([\d.]+)\s*[-–]\s*([\d.]+)\s*\|(.*)\|\s*$", line)
        if not m: continue
        cells = [c.strip() for c in m.group(3).split("|")] + ["", "", ""]
        chars = [(lab.strip(), txt) for lab, txt in re.findall(r"([A-Z][^:\"|]{0,45}?):\s*\"([^\"]+)\"", cells[1])]
        beats.append({"t0": float(m.group(1)), "t1": float(m.group(2)), "chars": chars, "vo": cells[2]})
    return beats

def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                                capture_output=True, text=True).stdout)

def ff(src, af, dst):
    if not os.path.exists(dst):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", af, dst], check=True)
    return dst

def take(role, manner, text, outdir, frac=0.0):
    c = CAST[role]
    ctrl = c["control"] + (" " + c["manners"][manner] if manner in c.get("manners", {}) else "")
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower())[:40] + "-" + hashlib.sha1(ctrl.encode()).hexdigest()[:6]
    speakers = c["speaker"] if isinstance(c["speaker"], list) else [c["speaker"]]
    outs = []
    for sp in speakers:
        raw = gen(text, sp, ctrl, f"{outdir}/lines/{role}-{sp}-{slug}.wav", seed=c.get("seed", 197))
        if role == "NARRATOR":
            raw = best_take(raw, text, sp, ctrl, f"{outdir}/lines/{role}-{sp}-{slug}", c.get("seed", 197))
            done = raw.replace(".wav", ".natural.wav")
            fx = dict(PROFILE["narrator_fx"])
            for o in PROFILE.get("line_overrides", []):
                if re.match(o["match"], text.lower()): fx["target_wps"] = o["target_wps"]
            fx["target_wps"] *= PROFILE.get("arc_factors", [1, 1, 1])[min(2, int(frac * 3))]  # calm start, build into the choice
            chain = PROFILE.get("narrator_chain", "wsola")
            done = raw.replace(".wav", f".{chain}-{hashlib.sha1(json.dumps(fx, sort_keys=True).encode()).hexdigest()[:8]}.wav")
            if not os.path.exists(done):
                (narrator_wsola if chain == "wsola" else narrator)(raw, done, text, **fx)
        else:
            done = cap_pauses_file(raw, raw.replace(".wav", ".capped.wav"), PROFILE["pause_cap_s"])
            if c.get("post"): done = ff(done, c["post"], done.replace(".wav", ".post.wav"))
        outs.append(done)
    if len(outs) == 1: return outs[0]
    mixed = f"{outdir}/lines/{role}-mix-{slug}.wav"
    if not os.path.exists(mixed):
        subprocess.run(["ffmpeg", "-v", "error", "-y"] + sum([["-i", o] for o in outs], []) +
                       ["-filter_complex", f"amix=inputs={len(outs)}:normalize=1", mixed], check=True)
    return mixed

def needed_stretch(raw, text):
    """Stretch this take needs to reach the narrator pace after pause capping (lower = more natural)."""
    from voice_fx import cap_pauses
    from pedalboard.io import AudioFile
    with AudioFile(raw) as f:
        sr = f.samplerate; x = f.read(f.frames).mean(axis=0)
    fx = PROFILE["narrator_fx"]
    secs = len(cap_pauses(x, sr, max_pause=fx["max_pause"], keep=fx["keep"])) / sr
    return fx["target_wps"] / (len(re.findall(r"[\w'’-]+", text)) / max(secs, 0.3))

def best_take(raw, text, sp, ctrl, stem, seed, tries=3):
    """Retake slow 'dramatic' reads with new seeds instead of over-stretching them."""
    takes = [(needed_stretch(raw, text), raw)]
    for k in range(1, tries):
        if min(t[0] for t in takes) <= PROFILE["narrator_fx"]["max_stretch"]:
            break
        alt = gen(text, sp, ctrl, f"{stem}-s{seed + k}.wav", seed=seed + k)
        takes.append((needed_stretch(alt, text), alt))
    return min(takes)[1]

def gap_before(text, same_beat):
    first = re.sub(r"[^a-z']", "", text.split()[0].lower()) if text.split() else ""
    if text.lower().startswith("so, did you"): return PROFILE["gap_before_resolution_s"]
    if first in PIVOTS: return PROFILE["gap_before_pivot_s"]
    return PROFILE["gap_within_beat_s"] if same_beat else PROFILE["gap_between_sentences_s"]

def build(path, outroot):
    name = os.path.splitext(os.path.basename(path))[0]
    outdir = f"{outroot}/{name}"; os.makedirs(f"{outdir}/lines", exist_ok=True)
    placed, cursor = [], 0.0
    beats = parse(path); script_dur = max(b["t1"] for b in beats)
    for b in beats:
        items = [role_of(lab) + (txt,) for lab, txt in b["chars"]]
        if b["vo"]: items.append(("NARRATOR", "none", "plain", b["vo"]))
        start, first = b["t0"], True
        for role, filt, manner, txt in items:
            if role == "BOTH":  # two characters in unison
                parts = [take(r, manner, txt, outdir) for r in CAST["BOTH"]["roles"]]
                src = f"{outdir}/lines/both-{os.path.basename(parts[0])}"
                if not os.path.exists(src):
                    subprocess.run(["ffmpeg", "-v", "error", "-y"] + sum([["-i", p] for p in parts], []) +
                                   ["-filter_complex", f"amix=inputs={len(parts)}:normalize=1", src], check=True)
            else:
                src = take(role, manner, txt, outdir, frac=b["t0"] / script_dur)
            if FILTERS[filt]: src = ff(src, FILTERS[filt], src.replace(".wav", f".{filt}.wav"))
            start = max(start, cursor + (gap_before(txt, not first) if placed else 0))
            d = dur(src)
            placed.append({"start": round(start, 2), "end": round(start + d, 2), "role": role, "filter": filt, "text": txt,
                           "beat": [b["t0"], b["t1"]], "late_by": round(max(0, start - b["t0"]), 2), "file": src})
            cursor = start + d; start = cursor; first = False
    total = max(p["end"] for p in placed) + 0.6
    inputs = sum([["-i", p["file"]] for p in placed], [])
    delays = ";".join(f"[{i}:a]aresample={SR},aformat=channel_layouts=mono,adelay={int(p['start']*1000)}:all=1[a{i}]" for i, p in enumerate(placed))
    raw = f"{outdir}/{name}-voice-raw.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y"] + inputs + ["-filter_complex",
                    f"{delays};anoisesrc=color=pink:amplitude=1:sample_rate={SR}:duration={total},volume={PROFILE.get('room_tone_db', -60)}dB,lowpass=f=4000[room];"
                    f"{''.join(f'[a{i}]' for i in range(len(placed)))}[room]amix=inputs={len(placed) + 1}:normalize=0:duration=longest,apad=whole_dur={total}[m]",
                    "-map", "[m]", "-ar", str(SR), raw], check=True)
    final = f"{outdir}/{name}-voice.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", PROFILE["master_af"], "-ar", str(SR), "-ac", "1", final], check=True)
    json.dump({"reel": name, "duration": round(total, 2), "script_duration": max(b["t1"] for b in parse(path)), "lines": placed},
              open(f"{outdir}/{name}-timing.json", "w"), indent=1)
    print(f"{name}: {len(placed)} lines, {total:.1f}s (script {max(b['t1'] for b in parse(path)):.0f}s), max drift {max(p['late_by'] for p in placed):.1f}s -> {final}", flush=True)

if __name__ == "__main__":
    for p in sys.argv[1:]:
        build(p, os.environ.get("OUT", "voice-out"))
