"""Measure narration style: pitch, intonation range, pace, pauses, brightness, loudness, intelligibility.
Usage: python measure.py <audio> [--from S --to S] [--script "expected text"]
"""
import argparse, json, re, subprocess, numpy as np
from faster_whisper import WhisperModel

ap = argparse.ArgumentParser()
ap.add_argument("audio"); ap.add_argument("--from", dest="t0", type=float, default=0)
ap.add_argument("--to", dest="t1", type=float, default=None); ap.add_argument("--script", default=None)
ap.add_argument("--json", action="store_true")
a = ap.parse_args()
SR = 16000
cmd = ["ffmpeg", "-v", "error", "-ss", str(a.t0)] + (["-to", str(a.t1)] if a.t1 else []) + ["-i", a.audio, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
x = np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32)

_model = WhisperModel("small.en", device="cpu", compute_type="int8")
segs, _ = _model.transcribe(x, word_timestamps=True)
words = [w for s in segs for w in (s.words or [])]
text = " ".join(w.word.strip() for w in words)

def yin(fr, lo=60, hi=400):
    fr = fr - fr.mean(); N = len(fr) // 2
    d = np.array([np.sum((fr[:N] - fr[t:t + N]) ** 2) for t in range(SR // hi, SR // lo)])
    c = d / (np.cumsum(d) / np.arange(1, len(d) + 1) + 1e-9)
    k = np.argmin(c); return SR / (k + SR // hi) if c[k] < 0.25 else None

f0 = []
for w in words:
    for t in np.arange(w.start, w.end, 0.04):
        fr = x[int(t * SR):int(t * SR) + 1024]
        if len(fr) == 1024 and np.sqrt((fr ** 2).mean()) > 0.02:
            p = yin(fr)
            if p: f0.append(p)
f0 = np.array(f0)
st = 12 * np.log2(f0 / np.median(f0)) if len(f0) else np.array([0])

speech = sum(w.end - w.start for w in words)
gaps = np.array([b.start - a_.end for a_, b in zip(words, words[1:])])
sent_gaps = [g for g, w in zip(gaps, words) if re.search(r"[.?!]$", w.word.strip())]

# brightness: spectral centroid over voiced frames
cents = []
for w in words[::2]:
    fr = x[int(w.start * SR):int(w.start * SR) + 2048]
    if len(fr) == 2048:
        m = np.abs(np.fft.rfft(fr * np.hanning(2048))); f = np.fft.rfftfreq(2048, 1 / SR)
        if m.sum() > 0: cents.append((m * f).sum() / m.sum())

lufs = subprocess.run(["ffmpeg", "-ss", str(a.t0)] + (["-to", str(a.t1)] if a.t1 else []) + ["-i", a.audio, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
I = re.findall(r"I:\s+(-?[\d.]+) LUFS", lufs); LRA = re.findall(r"LRA:\s+([\d.]+) LU", lufs)

wer = None
if a.script:
    norm = lambda s: re.findall(r"[a-z0-9']+", s.lower())
    r, h = norm(a.script), norm(text)
    d = np.arange(len(h) + 1)
    for i, rw in enumerate(r, 1):
        prev, d = d, np.zeros(len(h) + 1, int); d[0] = i
        for j, hw in enumerate(h, 1): d[j] = min(prev[j] + 1, d[j - 1] + 1, prev[j - 1] + (rw != hw))
    wer = round(d[-1] / max(1, len(r)), 3)

out = {
    "dur_s": round(len(x) / SR, 2), "words": len(words),
    "wps_overall": round(len(words) / (len(x) / SR), 2),
    "wps_speaking": round(len(words) / max(speech, 1e-6), 2),
    "f0_median_hz": round(float(np.median(f0)), 1) if len(f0) else None,
    "pitch_range_st_p10_p90": round(float(np.percentile(st, 90) - np.percentile(st, 10)), 2),
    "word_gap_median_s": round(float(np.median(gaps)), 3) if len(gaps) else None,
    "sentence_gap_median_s": round(float(np.median(sent_gaps)), 3) if sent_gaps else None,
    "centroid_hz": round(float(np.median(cents)), 0) if cents else None,
    "lufs": float(I[-1]) if I else None, "lra": float(LRA[-1]) if LRA else None,
    "wer": wer, "transcript": text[:300],
}
print(json.dumps(out, indent=None if a.json else 2))
