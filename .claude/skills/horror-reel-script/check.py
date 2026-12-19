#!/usr/bin/env python3
"""Check a horror reel script against the skill's hard budgets.

Usage: python3 check.py script.md
Reads the beat table (| t | picture | sound | vo | text |, t like 0-2 or 12.5-20)
and CHOICE: lines (CHOICE: ANSWER / STAY SILENT).
"""
import os, re, sys

PACES = {  # per-beat wps max, words/s of runtime (min, max), silent beats min, max length s
    "malo": (4.5, (2.3, 3.1), 0, 140),  # measured: 2.4-3.0 overall, ~4 while speaking, 90-136 s
    "film": (2.6, (0.8, 1.9), 3, 95),
}

def main(path):
    rows, choices, errs, warns, pace = [], [], [], [], "malo"
    finale = has_outcome = has_map = False
    for line in open(path, encoding="utf-8"):
        finale |= bool(re.search(r"\bmode:\s*finale\b", line, re.I))
        has_outcome |= bool(re.match(r"^FINAL:\s*\S", line))
        has_map |= bool(re.search(r"\*\*Map:?\*\*|^-?\s*Map:", line))
        pm = re.search(r"\bPace:\**\s*(malo|film)", line, re.I)
        if pm:
            pace = pm.group(1).lower()
        m = re.match(r"\|\s*([\d.]+)\s*[-–]\s*([\d.]+)\s*\|(.*)\|\s*$", line)
        if m:
            cells = [c.strip() for c in m.group(3).split("|")]
            cells += [""] * (4 - len(cells))
            rows.append((float(m.group(1)), float(m.group(2)), *cells[:4]))
        c = re.match(r"\s*\**CHOICE\**\s*:\s*(.+)", line)
        if c:
            choices.append([o.strip(" *") for o in c.group(1).split("/")])

    WPS_MAX, (rate_lo, rate_hi), SILENCES_MIN, LEN_MAX = PACES[pace]
    length = rows[-1][1] if rows else 0
    WORDS_MIN, WORDS_MAX = round(rate_lo * length), round(rate_hi * length)
    if not rows:
        sys.exit("no beat rows found (expected | 0-2 | picture | sound | vo | text |)")
    vo_words = lambda vo: len(re.findall(r"[\w'’-]+", re.sub(r"\(.*?\)|\[.*?\]", "", vo)))

    total, silences, prev_end = 0, 0, 0.0
    for start, end, picture, sound, vo, text in rows:
        span, words = end - start, vo_words(vo)
        total += words
        if start != prev_end:
            warns.append(f"{start:g}s: gap or overlap after {prev_end:g}s")
        prev_end = end
        if words == 0 and span >= 1:
            silences += 1
        if span > 0 and words / span > WPS_MAX:
            errs.append(f"{start:g}-{end:g}s: {words} words in {span:g}s ({words/span:.1f} w/s > {WPS_MAX})")
        if span > 10:
            warns.append(f"{start:g}-{end:g}s: {span:g}s with no new beat (aim for new information every 5-8s)")
        if re.search(r"\[.*?\]", sound) and not (text or re.search(r"\[.*?\]", picture + vo)):
            warns.append(f"{start:g}s: sound-only beat has no caption/visual twin")

    if rows[0][0] != 0:
        errs.append("script must start at 0s")
    if not rows[0][2] or re.search(r"black|fade.?in|logo|title card", rows[0][2], re.I):
        errs.append("frame 1 must show the anomaly: no black, fade-in, logo or title card")
    if pace == "malo" and not rows[0][4]:
        errs.append("malo pace: narration starts at 0s")
    part = re.search(r"\*\*Part:\*\*\s*(\d+)", open(path, encoding="utf-8").read())
    if part and int(part.group(1)) > 1 and re.match(r"\s*So,? did you", rows[0][4], re.I):
        errs.append("next part opens on 'So, did you…': a cold viewer is lost. Lead with a premise line (who, what's after you, what's at stake now)")
    if rows[-1][1] > LEN_MAX:
        errs.append(f"runs {rows[-1][1]:g}s (> {LEN_MAX}s)")
    if total > WORDS_MAX:
        errs.append(f"narration is {total} words (> {WORDS_MAX} for {length:g}s at {pace} pace)")
    elif total < WORDS_MIN:
        warns.append(f"narration is {total} words (< {WORDS_MIN} for {length:g}s at {pace} pace)")
    if silences < SILENCES_MIN:
        errs.append(f"{silences} silent beats ≥1s (want ≥{SILENCES_MIN})")
    if not has_map:
        warns.append("no **Map:** in the card (room spots, distances, where everyone starts)")
    if finale and not has_outcome:
        errs.append("finale needs a FINAL: outcome")
    if not choices and not finale:
        errs.append("no CHOICE: line")
    for opts in choices:
        if not 2 <= len(opts) <= 3:
            errs.append(f"choice {opts}: need 2-3 options")
        for o in opts:
            if len(o.split()) > 3:
                errs.append(f"option '{o}' is over 3 words")
            if re.fullmatch(r"[AB12]", o):
                errs.append(f"option '{o}': label by action, not letter")
        a, b = (len(o) for o in opts[:2])
        if len(opts) >= 2 and max(a, b) > 2 * min(a, b):
            warns.append(f"choice {opts}: options differ a lot in length; the longer one reads as the answer")
    slop_md = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "references", "slop.md"), encoding="utf-8").read()
    slop = [l for l in slop_md.split("```")[1].splitlines() if l.strip()]
    for start, _, _, _, vo, text in rows:
        for pat in slop:
            hit = re.search(pat, f"{vo} {text}", re.I)
            if hit:
                errs.append(f"{start:g}s: slop '{hit.group(0)}' (see references/slop.md)")
    bait = re.compile(r"comment (a|b|below|your)|vote (a|b)|like if|link in bio", re.I)
    if any(bait.search(r[4] + r[5]) for r in rows):
        errs.append("vote-bait wording in VO/text (ask in-story; use the poll sticker)")

    print(f"{pace} pace · {len(rows)} beats · {rows[-1][1]:g}s · {total} words · {silences} silences · {len(choices)} choice(s)")
    for w in warns: print("WARN ", w)
    for e in errs: print("FAIL ", e)
    sys.exit(1 if errs else 0)

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__))
