"""Author a cine-compose scene JSON from a compact, start-time-based shot list.

    from scene_builder import Scene
    sc = Scene("ep02", total=97.51)
    sc.shot(0.0, (-.9, 1.55, -5.2), (-.75, 1.55, -5.45), (1.6, 1.35, -6.6), fov=36)   # starts at 0.0 s
    sc.entity(0, "ep_you", position=(0.95, 0, -6.4), rotationY=1.5708)
    sc.tag(0.3, "OPEN THE DOOR", "1", "#3d8bff", anchor=(1.75, 1.0, -6.57), x=.3, y=.4, dock=3.4)
    sc.write("ep02_school.json")

Shot durations come from the next shot's start (the last runs to `total`), so cuts land on voice lines and the
scene always matches the voice length. `close=True` adds the shot-level face light (6 by day, 10 at night).
"""
import json, math

# Props that belong in a hand. A cue that parks one at hand height next to an actor is rewritten to `hold: <actor>`
# (the prop follows the hand bone) plus a gesture on the actor; inserts aimed at the old spot follow the hand.
HELD_PROPS = {"ep_bell_hand": "bell", "ep_phone": "phone", "ep_duster_hand": "duster", "ep_chalk_hand": "chalk", "ep_note_you": "note",
              "ep_note_crush": "note", "ep_register_hand": "register", "ep_register_shut_hand": "register"}  # ep_id41 hangs on a lanyard: not a hand prop
# hand anchor in actor space (x = actor's left, z = forward) for a 1.58 m actor, measured in cine-compose per gesture
HAND = {"idle": (.215, .79, .01), "hold": (.213, .98, .40), "ring": (.215, 1.42, .56), "wipe": (.338, 1.66, .43), "write": (.184, 1.51, .53),
        "phone": (.139, 1.24, .31), "mic": (.166, 1.29, .28), "offer": (.215, 1.19, .54), "cover": (.213, 1.36, .54), "carry": (.207, 1.06, .40)}
ACTOR_HEIGHT = {"ep_you": 1.58, "ep_you94": 1.58, "ep_crush": 1.5, "ep_teacher": 1.68, "ep_peon": 1.68}


def _gesture(kind, rel_y, prop_anim):
    return {"bell": "ring" if prop_anim == "ring" else "carry", "duster": "wipe" if rel_y > 1.45 else "carry", "chalk": "write" if rel_y > 1.45 else "offer",
            "phone": "phone", "register": "hold", "note": "offer"}[kind]


def _actor_track(cues, actor):
    """[(at, pos, rotY, visible, anim, from, speed)] for an actor, in time order."""
    return [c for c in sorted(cues, key=lambda c: c["at"]) if c.get("action") == "entity" and c.get("target") == actor]


def _actor_at(track, t):
    pos, rot, vis, anim = None, 0.0, False, None
    for c in track:
        if c["at"] > t + 1e-6: break
        if not c.get("keep"):
            vis = c.get("visible", True)
            if "position" in c:
                if c.get("speed") and c.get("from"):
                    f, p = c["from"], c["position"]; d = [p[i] - f[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in d)) or 1
                    k = min(1, max(0, (t - c["at"]) * c["speed"] / L)); pos = [f[i] + d[i] * k for i in range(3)]
                    rot = c.get("rotationY", math.atan2(d[0], d[2]))
                else:
                    pos, rot = c["position"], c.get("rotationY", rot)
        if "anim" in c: anim = c["anim"]
    return pos, rot, vis, anim


def hand_world(actor, pos, rot, gesture):
    hx, hy, hz = HAND[gesture]; k = ACTOR_HEIGHT.get(actor, 1.58) / 1.58
    return [pos[0] + (hx * math.cos(rot) + hz * math.sin(rot)) * k, pos[1] + hy * k, pos[2] + (-hx * math.sin(rot) + hz * math.cos(rot)) * k]


def attach_held(cues, starts, log=print):
    actors = [a for a in ACTOR_HEIGHT if any(c.get("target") == a for c in cues)]
    tracks = {a: _actor_track(cues, a) for a in actors}
    extra, held_until = [], {}
    for c in sorted([c for c in cues if c.get("target") in HELD_PROPS], key=lambda c: c["at"]):
        prop, t = c["target"], c["at"]
        if prop in held_until:  # the prop leaves the hand: the actor drops the gesture
            a, g = held_until.pop(prop)
            _, _, _, cur = _actor_at(tracks[a], t)
            if cur in (None, g): extra.append({"at": t, "action": "entity", "target": a, "visible": True, "keep": True, "anim": "idle"})
        if not c.get("visible", True) or "position" not in c: continue
        best = None
        for a in actors:
            pos, rot, vis, anim = _actor_at(tracks[a], t)
            if not vis or pos is None: continue
            d = math.hypot(c["position"][0] - pos[0], c["position"][2] - pos[2]); rel_y = c["position"][1] - pos[1]
            if d < .75 and .88 <= rel_y <= 2.3 and (best is None or d < best[0]): best = (d, a, pos, rot, rel_y, anim)
        if not best: continue
        _, a, pos, rot, rel_y, anim = best
        g = _gesture(HELD_PROPS[prop], rel_y, c.get("anim"))
        old = list(c["position"])
        for k in ("position", "rotationY", "from", "speed"): c.pop(k, None)
        c["hold"] = a
        if anim not in ("sit", "sit_mouth"):
            extra.append({"at": t, "action": "entity", "target": a, "visible": True, "keep": True, "anim": g}); held_until[prop] = (a, g)
        new = hand_world(a, pos, rot, g if anim not in ("sit", "sit_mouth") else "carry")
        for st, sh in starts:  # an insert framed on the prop's old spot follows it into the hand
            if not sh.get("_noaim") and st >= t - .05 and math.dist(sh["lookAt"], old) < .25 and math.dist(sh["from"], sh["lookAt"]) < .9:  # close inserts only
                dlt = [new[i] - old[i] for i in range(3)]
                sh["lookAt"] = [round(sh["lookAt"][i] + dlt[i], 3) for i in range(3)]
                sh["from"] = [round(sh["from"][i] + dlt[i], 3) for i in range(3)]; sh["to"] = [round(sh["to"][i] + dlt[i], 3) for i in range(3)]
        log(f"  hold {prop} -> {a} ({g}) at {t}")
    cues.extend(extra)


class Scene:
    def __init__(self, part, total, environment="school", night_from=None, base=None, premise=0.0):
        self.part, self.total, self.night_from = part, total, night_from
        # premise: seconds of newcomer cold open spliced before the recap; every time given after this is shifted by it,
        # except state cues at 0 (they hold through the premise). Add the premise shot with .premise_shot().
        self.offset = premise
        self.starts, self.cues, self.reel = [], [], {"pills": [], "rewinds": [], "tags": [], "notes": []}
        self.base = base or {}
        self.environment = environment

    def T(self, t):
        return t if t == 0 else round(t + self.offset, 3)

    def premise_shot(self, frm, to, look, fov=40, **k):
        """The cold-open image under the premise line (0 → premise); not shifted."""
        off, self.offset = self.offset, 0
        self.shot(0.0, frm, to, look, fov=fov, **k)
        self.starts[-1] = (-1, self.starts[-1][1])  # sorts first; becomes 0 in build()
        self.offset = off
        return self

    def shot(self, start, frm, to, look, fov=36, portrait=None, close=False, kind="slow_push", light=None, noaim=False):
        """noaim: a hand-framed shot the held-prop pass must not re-aim."""
        start = start + self.offset
        s = {"type": kind, "from": list(frm), "to": list(to), "lookAt": list(look), "fov": fov, "fovPortrait": portrait or round(fov * 1.18)}
        if noaim: s["_noaim"] = True
        if close or light is not None:
            s["eyeLight"] = light if light is not None else (10 if self.night_from is not None and start >= self.night_from else 6)
        self.starts.append((round(start, 3), s))
        return self

    def entity(self, at, target, visible=True, **k):
        c = {"at": self.T(at), "action": "entity", "target": target, "visible": visible}
        for key, v in k.items():
            c["from" if key == "frm" else key] = list(v) if isinstance(v, tuple) else v
        self.cues.append(c); return self

    def keep(self, at, target, **k):
        return self.entity(at, target, keep=True, **k)

    def light(self, at, target, mode): self.cues.append({"at": self.T(at), "action": "light", "target": target, "mode": mode}); return self
    def sfx(self, at, sound, volume=.6, **k): self.cues.append({"at": self.T(at), "action": "sfx", "sound": sound, "volume": volume, **k}); return self
    def fade(self, at, to, duration): self.cues.append({"at": self.T(at), "action": "fade", "to": to, "duration": duration}); return self
    def pill(self, frm, to, text, badge, color): self.reel["pills"].append({"from": self.T(frm), "to": self.T(to), "text": text, "badge": badge, "color": color}); return self
    def rewind(self, at, duration=1.8): self.reel["rewinds"].append({"at": self.T(at), "duration": duration}); return self
    def end(self, at, text="THE END"): self.reel["end"] = {"at": self.T(at), "text": text}; return self
    def consequence(self, frm, to, text):
        """Spell out a losing outcome on a darkened frame — only when the picture alone leaves a newcomer unsure what went wrong."""
        self.reel.setdefault("notes", []).append({"from": self.T(frm), "to": self.T(to), "text": text}); return self

    def tag(self, frm, label, badge, color, anchor, x, y, dock=None, to=None):
        t = {"from": self.T(frm), "label": label, "badge": badge, "color": color, "anchor": list(anchor), "x": x, "y": y}
        if dock is not None: t["dock"] = self.T(dock)
        if to is not None: t["to"] = self.T(to)
        self.reel["tags"].append(t); return self

    def build(self):
        attach_held(self.cues, self.starts)
        starts = sorted(self.starts, key=lambda p: p[0])
        starts = [(max(t, 0), s) for t, s in starts]
        assert starts and starts[0][0] == 0, "the first shot must start at 0"
        shots = []
        for i, (start, s) in enumerate(starts):
            end = starts[i + 1][0] if i + 1 < len(starts) else self.total
            assert end - start >= .4, f"shot at {start}s is {end - start:.2f}s long"
            shots.append({"id": f"{self.part}-{i + 1:02d}", **{k: v for k, v in s.items() if k != "_noaim"}, "duration": round(end - start, 3)})
        drift = self.total - sum(s["duration"] for s in shots)
        shots[-1]["duration"] = round(shots[-1]["duration"] + drift, 3)
        scene = {"sceneId": f"{self.part}_{self.environment}", "environment": self.environment, "duration": self.total,
                 **self.base, "shots": shots, "cues": sorted(self.cues, key=lambda c: c["at"])}
        reel = {k: v for k, v in self.reel.items() if v}
        if reel: scene.setdefault("props", {})["reel"] = reel
        return scene

    def write(self, path):
        scene = self.build()
        json.dump(scene, open(path, "w"), indent=1)
        print(f"{path}: {len(scene['shots'])} shots, avg {self.total / len(scene['shots']):.2f}s, {len(scene['cues'])} cues")
        return scene
