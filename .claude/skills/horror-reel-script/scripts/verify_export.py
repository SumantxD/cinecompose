"""verify_export.py <export.mp4> <expected sceneId> <voice.wav> -> exit 0 only if the export rendered that scene and its voice is in sync (corr ≥ .9 everywhere)."""
import json, os, re, subprocess, sys
mp4, scene, voice = sys.argv[1:4]
meta = json.load(open(mp4[:-4] + ".json"))
if meta.get("sceneId") != scene: print(f"WRONG SCENE {meta.get('sceneId')} != {scene}"); sys.exit(1)
out = subprocess.run(["python3", os.path.join(os.path.dirname(__file__), "offset.py"), mp4, voice], capture_output=True, text=True).stdout
corr = [float(c) for c in re.findall(r"corr ([\d.]+)", out)]; offs = [abs(int(o)) for o in re.findall(r"export is ([+-]?\d+) ms", out)]
ok = corr and min(corr) >= .9 and max(offs) <= 40
print(("SYNC OK " if ok else "SYNC FAIL ") + " ".join(out.split()))
sys.exit(0 if ok else 1)
