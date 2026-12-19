"""Picture-in-picture "previously" during a part's cold-open premise: the previous part's ending, fast-forwarded.

  python recap_pip.py <export.mp4> <previous_part.mp4> <premise_seconds> <prev_part_number> <out.mp4>

The window plays the last ~4×W seconds of the previous part (minus its final 1.5 s) at 4× inside the premise
(0.5 s → premise − 0.3 s), above the captions, with a "PREVIOUSLY · PART N" strip. The export's own audio is kept.
"""
import subprocess, sys

src, prev, premise, n, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
dur = lambda f: float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout)
start, window = .5, premise - .8
speed = 4.0
clip = window * speed
seg0 = max(0.0, dur(prev) - 1.5 - clip)
font = "/System/Library/Fonts/Supplemental/Arial Black.ttf"
W, Y = 420, 110  # window width / top on a 1080×1920 frame: clear of the caption band (~62% down)
# the label is drawn with PIL (this ffmpeg build has no drawtext)
from PIL import Image, ImageDraw, ImageFont
import tempfile, os
label = os.path.join(tempfile.mkdtemp(), "label.png")
img = Image.new("RGBA", (W, 56), (0, 0, 0, 158)); d = ImageDraw.Draw(img); f = ImageFont.truetype(font, 26); t = f"PREVIOUSLY · PART {n}"
d.text(((W - d.textlength(t, font=f)) / 2, 12), t, font=f, fill=(255, 255, 255, 255)); img.save(label)
pip = (f"[1:v]trim=start={seg0:.3f}:duration={clip:.3f},setpts=(PTS-STARTPTS)/{speed}+{start}/TB,fps=30,scale={W}:-2[raw];"
       f"[raw][2:v]overlay=x=0:y=H-h[lab];[lab]"
       f"pad=iw+10:ih+10:5:5:color=white@0.92,format=yuva420p,"
       f"fade=t=in:st={start}:d=0.3:alpha=1,fade=t=out:st={start + window - .3:.3f}:d=0.3:alpha=1[p];"
       f"[0:v][p]overlay=x=(W-w)/2:y={Y}:eof_action=pass:enable='between(t,{start},{start + window:.3f})'[v]")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", prev, "-i", label, "-filter_complex", pip, "-map", "[v]", "-map", "0:a",
                "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", out], check=True)
print(f"{out}: previously window {start}–{start + window:.1f}s ← part {n} {seg0:.1f}–{seg0 + clip:.1f}s at {speed:g}×")
