"""Deep narrator-voice analysis of the Malo Subway recordings.
Per sentence: pace, pitch contour, pauses, emphasis, loudness; per reel: voice quality, tilt, sibilance, bed, arc.
Usage: python malo_voice.py <out.json> <label>=<file> ..."""
import json, re, subprocess, sys
import numpy as np, parselmouth
from parselmouth.praat import call
from faster_whisper import WhisperModel

SR = 16000
model = WhisperModel("small.en", device="cpu", compute_type="int8")
PIVOTS = ("but", "then", "so", "suddenly", "and", "if", "imagine", "let's")

def load(f):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()

def st(a, ref): return 12 * np.log2(a / ref)

def analyse(label, f):
    x = load(f)
    snd = parselmouth.Sound(x.astype(np.float64), SR)
    pitch = snd.to_pitch(time_step=0.01, pitch_floor=60, pitch_ceiling=400)
    pt = pitch.xs(); pf = pitch.selected_array["frequency"]
    inten = snd.to_intensity(minimum_pitch=60)
    def f0(t0, t1):
        m = (pt >= t0) & (pt < t1) & (pf > 0); return pf[m]
    def db(t0, t1):
        v = [inten.get_value(t) for t in np.arange(t0, t1, 0.02)]; v = [a for a in v if a == a]
        return float(np.mean(v)) if v else None
    segs, _ = model.transcribe(x, word_timestamps=True, initial_prompt="Imagine you miss the last train home. Then, you hear it. So, what do you do?")
    words = [(w.word.strip(), w.start, w.end) for s in segs for w in (s.words or [])]
    # sentences by terminal punctuation
    sents, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r"[.?!]$", w[0]): sents.append(cur); cur = []
    if cur: sents.append(cur)
    out = []
    for i, s in enumerate(sents):
        t0, t1 = s[0][1], s[-1][2]
        ff = f0(t0, t1)
        if len(ff) < 8: continue
        med = float(np.median(ff))
        speaker = "narrator" if med < 160 else "other"
        n = len(ff); a, b = ff[: max(2, n // 3)], ff[-max(2, n // 3):]
        tail = f0(max(t0, t1 - 0.35), t1)
        # emphasis: word with the highest loudness + pitch
        scores = []
        for j, (w, ws, we) in enumerate(s):
            fw = f0(ws, we); d = db(ws, we)
            if d is not None and len(fw): scores.append((d + 0.5 * st(np.median(fw), med), j, w))
        emph = max(scores) if scores else None
        prev_gap = round(t0 - sents[i - 1][-1][2], 3) if i else None
        out.append({
            "text": " ".join(w for w, _, _ in s), "speaker": speaker, "n_words": len(s),
            "dur": round(t1 - t0, 2), "wps": round(len(s) / max(t1 - t0, 0.2), 2),
            "f0_median": round(med, 1), "f0_range_st": round(float(st(np.percentile(ff, 95), np.percentile(ff, 5))), 2),
            "declination_st": round(float(st(np.median(b), np.median(a))), 2),
            "final_contour_st": round(float(st(tail[-1], tail[0])), 2) if len(tail) > 3 else None,
            "is_question": s[-1][0].endswith("?"), "first_word": s[0][0].lower().strip(",."),
            "pivot": s[0][0].lower().strip(",.") in PIVOTS,
            "gap_before": prev_gap, "loud_db": db(t0, t1),
            "emphasis_word": emph[2] if emph else None, "emphasis_pos": round(emph[1] / max(1, len(s) - 1), 2) if emph else None,
            "start": round(t0, 2),
        })
    # intra-sentence pauses by punctuation of preceding word
    comma, period = [], []
    for (w, _, e), (_, s2, _) in zip(words, words[1:]):
        g = s2 - e
        if w.endswith(","): comma.append(g)
        elif re.search(r"[.?!]$", w): period.append(g)
    # voice quality on narrator sentences
    narr = [s for s in out if s["speaker"] == "narrator"]
    hnr, jit, shim, tilt, sib = [], [], [], [], []
    for s in narr[:40]:
        part = snd.extract_part(s["start"], s["start"] + s["dur"], preserve_times=False)
        try:
            pp = call(part, "To PointProcess (periodic, cc)", 60, 300)
            jit.append(call(pp, "Get jitter (local)", 0, 0, 0.0001, 0.02, 1.3))
            shim.append(call([part, pp], "Get shimmer (local)", 0, 0, 0.0001, 0.02, 1.3, 1.6))
            hnr.append(call(part.to_harmonicity_cc(0.01, 75, 0.1, 1.0), "Get mean", 0, 0))
        except Exception:
            pass
        seg = part.values[0]
        spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))) ** 2; fr = np.fft.rfftfreq(len(seg), 1 / SR)
        lo, mid, hi = spec[(fr > 80) & (fr < 1000)].sum(), spec[(fr > 1000) & (fr < 4000)].sum(), spec[(fr > 4000) & (fr < 8000)].sum()
        tilt.append(10 * np.log10(mid / lo)); sib.append(10 * np.log10(hi / lo))
    # bed level in gaps
    gaps_db = [db(e, s2) for (_, _, e), (_, s2, _) in zip(words, words[1:]) if s2 - e > 0.25]
    thirds = np.array_split(narr, 3) if len(narr) >= 3 else [narr]
    arc = [{"wps": round(float(np.mean([s["wps"] for s in t])), 2), "f0": round(float(np.mean([s["f0_median"] for s in t])), 1)} for t in thirds if len(t)]
    sig = {k: [s for s in out if s["text"].lower().startswith(k)] for k in ("imagine you", "so, did you", "let's rewind", "so, what", "if you")}
    return {
        "label": label, "file": f, "sentences": out,
        "summary": {
            "narrator_sentences": len(narr), "other_sentences": len(out) - len(narr),
            "pause_after_comma_med": round(float(np.median(comma)), 3) if comma else None,
            "pause_after_period_med": round(float(np.median(period)), 3) if period else None,
            "gap_before_pivot_med": round(float(np.median([s["gap_before"] for s in narr if s["pivot"] and s["gap_before"] is not None] or [0])), 3),
            "gap_before_other_med": round(float(np.median([s["gap_before"] for s in narr if not s["pivot"] and s["gap_before"] is not None] or [0])), 3),
            "hnr_db": round(float(np.nanmean(hnr)), 2) if hnr else None, "jitter": round(float(np.nanmean(jit)), 4) if jit else None,
            "shimmer": round(float(np.nanmean(shim)), 4) if shim else None,
            "tilt_mid_vs_low_db": round(float(np.mean(tilt)), 2) if tilt else None, "sibilance_hi_vs_low_db": round(float(np.mean(sib)), 2) if sib else None,
            "bed_db_in_gaps": round(float(np.median([g for g in gaps_db if g])), 1) if gaps_db else None,
            "speech_db": round(float(np.median([s["loud_db"] for s in narr if s["loud_db"]])), 1) if narr else None,
            "arc_thirds": arc,
            "signature": {k: [{"text": s["text"], "wps": s["wps"], "f0": s["f0_median"], "final": s["final_contour_st"], "gap_before": s["gap_before"]} for s in v[:3]] for k, v in sig.items()},
        },
    }

if __name__ == "__main__":
    res = []
    for arg in sys.argv[2:]:
        label, f = arg.split("=", 1)
        r = analyse(label, f); res.append(r)
        print(label, json.dumps(r["summary"]), flush=True)
    json.dump(res, open(sys.argv[1], "w"), indent=1)
