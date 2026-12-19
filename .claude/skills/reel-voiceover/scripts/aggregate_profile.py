"""Aggregate malo_voice.py output (many reels) into one narrator profile.
Usage: python aggregate_profile.py <malo-voice.json>"""
import json, re, sys, numpy as np

R = json.load(open(sys.argv[1]))
S = [s for r in R for s in r["sentences"] if s["speaker"] == "narrator"]
O = [s for r in R for s in r["sentences"] if s["speaker"] != "narrator"]
med = lambda v: round(float(np.median([x for x in v if x is not None])), 3) if [x for x in v if x is not None] else None
pct = lambda v, q: round(float(np.percentile([x for x in v if x is not None], q)), 3)

def by_len(lo, hi):
    v = [s["wps"] for s in S if lo <= s["n_words"] <= hi and s["dur"] > 0.4]
    return {"n": len(v), "wps_median": med(v)}

stmts = [s for s in S if not s["is_question"] and s["final_contour_st"] is not None]
qs = [s for s in S if s["is_question"] and s["final_contour_st"] is not None]
emph_pos = [s["emphasis_pos"] for s in S if s["emphasis_pos"] is not None and s["n_words"] >= 4]
emph_words = [s["emphasis_word"].lower().strip(",.?!") for s in S if s["emphasis_word"]]
numbers = sum(bool(re.search(r"\d|one|two|three|four|five|six|seven|eight|nine|ten|twenty|hundred", w)) for w in emph_words)
arc = np.array([[t["wps"] for t in r["summary"]["arc_thirds"]] for r in R if len(r["summary"]["arc_thirds"]) == 3])
arcf = np.array([[t["f0"] for t in r["summary"]["arc_thirds"]] for r in R if len(r["summary"]["arc_thirds"]) == 3])
sig = {}
for r in R:
    for k, v in r["summary"]["signature"].items():
        sig.setdefault(k, []).extend(v)
summ = lambda key: med([r["summary"][key] for r in R])
first = {}
for s in S: first[s["first_word"]] = first.get(s["first_word"], 0) + 1

profile = {
    "corpus": {"reels": [r["label"] for r in R], "narrator_sentences": len(S), "other_voice_sentences": len(O)},
    "pitch": {"f0_median_hz": med([s["f0_median"] for s in S]), "f0_p10_hz": pct([s["f0_median"] for s in S], 10), "f0_p90_hz": pct([s["f0_median"] for s in S], 90),
              "within_sentence_range_st": med([s["f0_range_st"] for s in S]), "declination_st": med([s["declination_st"] for s in S])},
    "contours": {"statement_final_st": med([s["final_contour_st"] for s in stmts]), "statement_falling_share": round(np.mean([s["final_contour_st"] < 0 for s in stmts]), 2),
                 "question_final_st": med([s["final_contour_st"] for s in qs]), "question_rising_share": round(np.mean([s["final_contour_st"] > 0 for s in qs]), 2) if qs else None, "n_questions": len(qs)},
    "pace": {"sentence_wps_median": med([s["wps"] for s in S]), "sentence_wps_p25": pct([s["wps"] for s in S], 25), "sentence_wps_p75": pct([s["wps"] for s in S], 75),
             "by_length": {"1-3 words": by_len(1, 3), "4-6": by_len(4, 6), "7-10": by_len(7, 10), "11+": by_len(11, 99)},
             "arc_thirds_wps": [round(float(x), 2) for x in arc.mean(axis=0)] if len(arc) else None,
             "arc_thirds_f0": [round(float(x), 1) for x in arcf.mean(axis=0)] if len(arcf) else None},
    "pauses": {"after_comma_s": summ("pause_after_comma_med"), "after_period_s": summ("pause_after_period_med"),
               "before_pivot_word_s": summ("gap_before_pivot_med"), "before_other_sentence_s": summ("gap_before_other_med")},
    "emphasis": {"position_median_0to1": med(emph_pos), "in_last_third_share": round(np.mean([p >= 0.66 for p in emph_pos]), 2),
                 "in_first_third_share": round(np.mean([p <= 0.33 for p in emph_pos]), 2), "number_words_share": round(numbers / max(1, len(emph_words)), 2)},
    "voice_quality": {"hnr_db": summ("hnr_db"), "jitter": summ("jitter"), "shimmer": summ("shimmer"),
                      "tilt_mid_vs_low_db": summ("tilt_mid_vs_low_db"), "sibilance_hi_vs_low_db": summ("sibilance_hi_vs_low_db"),
                      "bed_in_gaps_db": summ("bed_db_in_gaps"), "speech_db": summ("speech_db")},
    "openers": dict(sorted(first.items(), key=lambda kv: -kv[1])[:12]),
    "signature_lines": {k: {"n": len(v), "wps_median": med([x["wps"] for x in v]), "f0_median": med([x["f0"] for x in v]),
                            "final_contour_st": med([x["final"] for x in v]), "gap_before_s": med([x["gap_before"] for x in v])} for k, v in sig.items()},
}
print(json.dumps(profile, indent=1))
