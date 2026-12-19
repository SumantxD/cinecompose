"""Turn one reel (approved voice + authored scene) into a cine-compose part of the Extra Period episode.

Usage:
  python to_cinecompose.py --timing reel-NN-timing.json --voice reel-NN-voice.wav --part NN \
      [--scene epNN_school.json] [--choices "Open the door|Ring the bell"] [--cc <cine-compose repo>]

Writes: per-line voice clips public/audio/extra-period/epNN_XX.wav (+ provenance) and voices.ts entries;
the Ink knot epNN in src/story/extra-period.ink (every line `# at # hold # vo # locked #exact`);
and, with --scene, src/scenes/school/epNN_school.json (shots + cues authored for the House-style school set).
"""
import argparse, hashlib, json, os, re, subprocess

def sh(*a): return subprocess.run(a, check=True, capture_output=True, text=True).stdout

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--timing", required=True); ap.add_argument("--voice", required=True); ap.add_argument("--scene", default=None, help="authored scene JSON (shots + cues) for the school environment")
    ap.add_argument("--part", required=True, type=int); ap.add_argument("--choices", default="")
    ap.add_argument("--final", action="store_true", help="the finale: no choices, the story ends here")
    ap.add_argument("--cc", default=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../..")))
    a = ap.parse_args()
    n = f"ep{a.part:02d}"; cc = a.cc
    if not a.choices and not a.final:
        raise SystemExit(f"{n}: no --choices. Every part but the finale ends on a choice (pass --final for the last part)")
    t = json.load(open(a.timing)); lines, total = t["lines"], t["duration"]
    # 1. per-line voice clips (the editor schedules one clip per caption line)
    adir = f"{cc}/public/audio/extra-period"; os.makedirs(adir, exist_ok=True)
    clips = []
    for i, l in enumerate(lines):
        cid = f"{n}_{i + 1:02d}"; f = f"{adir}/{cid}.wav"
        sh("ffmpeg", "-v", "error", "-y", "-ss", f"{max(0, l['start'] - .02):.3f}", "-to", f"{l['end'] + .06:.3f}", "-i", a.voice,
           "-af", "afade=t=in:d=0.01,areverse,afade=t=in:d=0.03,areverse", f)
        d = float(sh("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f))
        clips.append({"id": cid, "file": f"{cid}.wav", "durationSeconds": round(d, 4), "sha256": hashlib.sha256(open(f, "rb").read()).hexdigest(), "role": l["role"], "text": l["text"]})
    pf = f"{adir}/provenance.json"
    prov = json.load(open(pf)) if os.path.exists(pf) else {"synthetic": True, "referenceCloning": False, "clips": []}
    prov["clips"] = [c for c in prov.get("clips", []) if not c["id"].startswith(n + "_")] + clips
    json.dump(prov, open(pf, "w"), indent=1)
    v = f"{cc}/src/audio/voices.ts"; s = open(v).read()
    s = re.sub(rf'  "{n}_\d+": \{{[^}}]*\}},\n', "", s)
    entries = "".join(f'  "{c["id"]}": {{\n    "id": "{c["id"]}",\n    "src": "/audio/extra-period/{c["file"]}",\n    "duration": {c["durationSeconds"]},\n    "volume": 0.95\n  }},\n' for c in clips)
    s = s.replace('  "part1_opening_hi": {', entries + '  "part1_opening_hi": {', 1); open(v, "w").write(s)
    # 2. Ink knot: every line locked to its real time (unlocked lines get re-paced and drift)
    knot = [f"=== {n} ==="]
    for i, (l, c) in enumerate(zip(lines, clips)):
        nxt = lines[i + 1]["start"] if i + 1 < len(lines) else total
        at = round(max(0, l["start"] - .02), 3); hold = round(min(c["durationSeconds"] + .2, nxt - at - .01), 3)
        txt = l["text"].replace("…", "...").strip()
        if l["role"] != "NARRATOR": txt = f"“{txt}”"  # only NARRATOR/listed speakers are valid Ink speakers
        tags = f"# at:{at} # hold:{hold} # vo: {c['id']} # locked #exact"
        knot.append(f"{txt} {'# scene: ' + n + '_school ' if i == 0 else ''}{tags}")
    ink = f"{cc}/src/story/extra-period.ink"
    body = open(ink).read() if os.path.exists(ink) else "// Extra Period (built by horror-reel-script/scripts/to_cinecompose.py)\n-> ep01\n"
    nxt_knot = f"ep{a.part + 1:02d}"
    target = nxt_knot if f"=== {nxt_knot} ===" in body else "END"  # link forward once the next part exists
    for ch in [x for x in a.choices.split("|") if x]:
        knot.append(f"* [{ch}] -> {target}")
    if not a.choices: knot.append("-> END")
    body = re.sub(rf"=== {n} ===.*?(?=\n=== |\Z)", "", body, flags=re.S).rstrip() + "\n\n" + "\n".join(knot) + "\n"
    prev = f"ep{a.part - 1:02d}"  # both branches of the previous choice play in this part (losing first, then canon)
    body = re.sub(rf"(=== {prev} ===.*?)(?=\n=== |\Z)", lambda m: m.group(1).replace("] -> END", f"] -> {n}"), body, flags=re.S)
    open(ink, "w").write(body)
    # every part must be reachable from the start, or the Studio finds no lines for it and exports it silent
    knots = re.findall(r"^=== (ep\d+) ===", body, re.M)
    for k in knots[1:]:
        assert re.search(rf"-> {k}\b", body), f"{k} is unreachable: nothing links to it (a previous part ends without choices?)"
    # 3. scene: authored shots + cues (House-style school environment); only the id and voice-length are enforced here
    if a.scene:
        scene = json.load(open(a.scene))
        scene["sceneId"], scene["environment"] = f"{n}_school", scene.get("environment", "school")
        scene["duration"] = round(sum(x["duration"] for x in scene["shots"]), 3)
        assert abs(scene["duration"] - total) < .05, f"shots run {scene['duration']}s but the voice runs {total}s"
        os.makedirs(f"{cc}/src/scenes/school", exist_ok=True)
        json.dump(scene, open(f"{cc}/src/scenes/school/{n}_school.json", "w"), indent=1)
        body = open(ink).read().replace(f"# scene: {n}_main", f"# scene: {n}_school"); open(ink, "w").write(body)
    print(f"{n}: {len(clips)} clips" + (f", scene {n}_school" if a.scene else " (no scene yet: pass --scene)"))

if __name__ == "__main__":
    main()
