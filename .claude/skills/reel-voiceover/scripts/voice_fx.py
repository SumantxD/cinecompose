"""Natural narrator processing: cap long pauses, then ONE formant-preserving pitch+tempo pass (Rubber Band via pedalboard)."""
import re, subprocess, numpy as np, pedalboard
from pedalboard import Pedalboard, HighpassFilter, PeakFilter, HighShelfFilter
from pedalboard.io import AudioFile

def cap_pauses(x, sr, max_pause=0.30, keep=0.26, thresh_db=-42, fade=0.02):
    """Shorten silences longer than max_pause to `keep`, with short crossfades; trim the head/tail."""
    hop = int(0.01 * sr); n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop] ** 2) + 1e-12) for i in range(n)])
    loud = 20 * np.log10(rms) > thresh_db
    if not loud.any(): return x
    first, last = np.argmax(loud), n - np.argmax(loud[::-1])
    pieces, i, f = [], first, int(fade * sr)
    while i < last:
        j = i
        while j < last and loud[j] == loud[i]: j += 1
        seg = x[i*hop:j*hop]
        if not loud[i] and (j - i) * 0.01 > max_pause:
            k = int(keep * sr); seg = np.concatenate([seg[:k // 2], seg[-(k - k // 2):]])
        pieces.append(seg); i = j
    out = pieces[0]
    for p in pieces[1:]:
        if len(out) > f and len(p) > f:
            ramp = np.linspace(0, 1, f)
            out = np.concatenate([out[:-f], out[-f:] * (1 - ramp) + p[:f] * ramp, p[f:]])
        else:
            out = np.concatenate([out, p])
    return out

def cap_pauses_file(src, dst, max_pause):
    """Pause-cap a character line without changing its pitch or tempo."""
    import os
    if os.path.exists(dst): return dst
    with AudioFile(src) as f:
        sr = f.samplerate; x = f.read(f.frames).mean(axis=0).astype(np.float32)
    y = np.ascontiguousarray(cap_pauses(x, sr, max_pause=max_pause, keep=max_pause * 0.85), dtype=np.float32)
    with AudioFile(dst, "w", sr, 1) as f:
        f.write(y[None, :])
    return dst

def narrator(src, dst, text, target_wps=3.7, pitch_st=-4.5, base=1.18, max_stretch=1.6, max_pause=0.30, keep=0.26):
    """Formant-preserving pitch + pace in ONE Rubber Band pass; stacking resample/atempo passes sounds synthetic."""
    with AudioFile(src) as f:
        sr = f.samplerate; x = f.read(f.frames).mean(axis=0).astype(np.float32)
    x = np.ascontiguousarray(cap_pauses(x, sr, max_pause=max_pause, keep=keep), dtype=np.float32)
    words = len(re.findall(r"[\w'’-]+", text))
    wps = words / max(len(x) / sr, 0.3)
    stretch = float(np.clip(max(base, target_wps / wps), 1.0, max_stretch))
    y = pedalboard.time_stretch(x[None, :], sr, stretch_factor=stretch, pitch_shift_in_semitones=pitch_st,
                                high_quality=True, transient_mode="smooth", preserve_formants=True)[0]
    eq = Pedalboard([HighpassFilter(75), PeakFilter(2200, 2.0, 0.9), HighShelfFilter(6500, 2.0, 0.7)])
    y = eq(y[None, :], sr)[0]
    with AudioFile(dst, "w", sr, 1) as f:
        f.write(y[None, :].astype(np.float32))
    return stretch


def articulation(path, words):
    """Words per voiced second of a file: what "too fast to hear" is about."""
    with AudioFile(path) as f:
        sr = f.samplerate; x = f.read(f.frames).mean(axis=0)
    hop = int(0.01 * sr); rms = np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop] ** 2) + 1e-12) for i in range(len(x) // hop)])
    voiced = max((20 * np.log10(rms) > 20 * np.log10(rms.max()) - 35).sum() * 0.01, 0.2)
    return words / voiced, words / (len(x) / sr)

def narrator_wsola(src, dst, text, target_wps=3.5, ceiling_wps=3.9, art_ceiling=4.4, pitch_st=-3.0, max_pause=0.40, keep=0.34,
                   eq="highpass=f=80,equalizer=f=1800:t=q:w=1.2:g=5,equalizer=f=3500:t=q:w=1:g=4,treble=g=5:f=6000", **_):
    """Default narrator chain (picked by ear in an A/B): resample pitch drop + ONE atempo (WSOLA) pass.
    Phase-vocoder stretching (Rubber Band) scored better on HNR but sounded metallic.
    Pace: aim at target_wps overall, never above ceiling_wps overall or art_ceiling inside the words."""
    import subprocess, tempfile
    with AudioFile(src) as f:
        sr = f.samplerate; x = f.read(f.frames).mean(axis=0).astype(np.float32)
    x = np.ascontiguousarray(cap_pauses(x, sr, max_pause=max_pause, keep=keep), dtype=np.float32)
    tmp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False).name
    with AudioFile(tmp, "w", sr, 1) as f:
        f.write(x[None, :])
    words = len(re.findall(r"[\w'’-]+", text))
    p = 2 ** (pitch_st / 12)
    def render(speed):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af",
                        f"asetrate={sr * p:.1f},aresample={sr},atempo={speed / p:.4f},{eq}", dst], check=True)
        return articulation(dst, words)
    art, overall = articulation(tmp, words)
    speed = max(0.85, min(target_wps / overall, ceiling_wps / overall))
    art, overall = render(speed)
    if art > art_ceiling * 1.02:  # measured on the output, so the ceiling actually holds
        speed = max(0.8, speed * art_ceiling / art)
        art, overall = render(speed)
    return speed
