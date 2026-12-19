"""Extra Period set positions (cine-compose SchoolEnv) shared by the part builders."""
import sys, os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.claude/skills/horror-reel-script/scripts")))
from scene_builder import Scene  # noqa: E402

PI, HALF = 3.14159, 1.5708
BASE = {
    "lighting": {"ambientIntensity": 0.85, "fogDensity": 0.008, "exposure": 1.0},
    "audio": {"ambience": [{"sound": "hum", "volume": 0.06}], "music": None},
    "rendering": {"profile": "performance", "renderScale": 1.25, "antialias": "smaa", "shadowMapSize": 1024,
                  "bloom": {"enabled": True, "intensity": 0.22, "threshold": 1}, "grain": {"opacity": 0.1},
                  "grade": {"saturation": -0.05, "contrast": 0.1}},
}
BLUE, RED = "#3d8bff", "#e0453a"

CRUSH_DESK = (8.5, -4.7)
SEATS = [(x, z) for x in (3.3, 4.6, 5.9, 7.2, 8.5) for z in (-6.9, -5.8, -4.7, -3.6, -2.5, -1.4) if (x, z) != CRUSH_DESK]
seated = lambda d: (d[0], 0, round(d[1] + .5, 2))
CRUSH_SEAT = seated(CRUSH_DESK)                       # facing the board: rotationY PI
CRUSH_FACE = (8.5, 1.08, -4.28)
DOORWAY = (2.15, 0, -7.0)                             # you, in the 9B front doorway, facing +x
YOU_FACE_DOOR = (2.15, 1.45, -7.0)
OUTSIDE = (0.95, 0, -6.4)                             # you in the corridor at the front door
TEACHER_ROLL = (3.9, 0, -8.05)                         # back to the class, register in hand, facing the board
TEACHER_WRITE = (6.75, 0, -7.95)                      # writing in the STAYS column
DUSTER = (2.78, .79, -7.82)
REGISTER = (3.12, .78, -7.98)
REGISTER_FRONT = (7.02, .752, -7.1)                   # set down on the front desk at her elbow
ROLL_REGISTER = (3.9, 1.12, -8.3)                    # held in front of her, back to the class
HANDBELL = (1.7, 1.6, -6.2)
BEHIND_HER = (6.5, 0, -7.4)                          # you, after stepping up behind her
DOOR_KNOB = (1.75, 1.0, -6.57)
BACK_DOOR = (1.92, 1.1, -1.0)
NEW_NUMBER = (6.9, 1.85, -8.33)                       # where the new "2"/"23" is written
STAYS_41 = (6.32, 1.10, -8.33)
OLDER_WRITING = (6.95, 1.5, -8.33)


def school_scene(part, total=None, night_from=0, fog=None):
    """Length and the newcomer-premise shift come from the part's voice timing (the voice drives the cut)."""
    import copy, json
    t = json.load(open(os.path.join(os.path.dirname(__file__), "..", "voice", f"reel-{part[2:]}-timing.json")))
    base = copy.deepcopy(BASE)
    if fog is not None: base["lighting"]["fogDensity"] = fog  # outdoors: corridor fog swallows a 40 m view
    return Scene(part, t["duration"], night_from=night_from, base=base, premise=t.get("premise_shift", 0.0))


def class_setup(sc, at=0, seated_class=True, crush=True):
    """Night, the 1994 class at their desks, your crush frozen in row 3."""
    sc.light(at, "school_daylight", "off").light(at, "gate_sodium", "on")
    for k, v in (("ep_fans", False), ("ep_handbell", True), ("ep_phone", False), ("ep_chat", False), ("ep_columns", True), ("ep_dust", False)):
        sc.entity(at, k, v)
    if seated_class:
        for i, d in enumerate(SEATS):
            sc.entity(at, f"ep_s{i + 1}", position=seated(d), rotationY=PI, anim="sit")
    if crush:
        sc.entity(at, "ep_crush", position=CRUSH_SEAT, rotationY=PI, anim="sit", expression="fear")


def heads(sc, at, yaw):
    for i in range(len(SEATS)):
        sc.keep(at + (i % 5) * .03, f"ep_s{i + 1}", headYaw=yaw)


# Readable props: (centre, text width in m, facing normal). Inserts that look at one are refitted so the whole text
# fits a 9:16 phone frame with a margin (a text insert that crops its words reads as a mistake, not a style).
TEXTS = {
    "timetable_row": ((1.766, .70, -7.0), .40, (-1, 0, 0)),
    "timetable": ((1.77, .98, -7.0), .40, (-1, 0, 0)),
    "class_sign": ((1.78, 2.38, -7.0), .78, (-1, 0, 0)),
    "notice": ((1.77, 1.73, -4.43), .64, (-1, 0, 0)),
    "rules": ((1.77, 1.42, -3.74), .56, (-1, 0, 0)),
    "rules_full": ((1.77, 1.45, -3.74), .56, (-1, 0, 0)),
    "calendar": ((1.78, 1.72, -2.5), .40, (-1, 0, 0)),
    "photo": ((1.93, 2.0, -5.4), .92, (1, 0, 0)),
    "columns": ((5.64, 2.05, -8.33), 1.95, (0, 0, 1)),
    "stays": ((6.14, 1.55, -8.33), .70, (0, 0, 1)),
    "new_number": ((6.9, 1.85, -8.33), .45, (0, 0, 1)),
    "older_writing": ((6.95, 1.5, -8.33), .90, (0, 0, 1)),
    "stays_41": ((6.32, 1.1, -8.33), .45, (0, 0, 1)),
    "id23": ((8.55, .742, -4.8), .18, (0, 1, 0)),
    "id41": ((6.45, 1.08, -7.39), .12, (0, 0, -1)),
}


def fit_text_shots(shots, radius=.16):
    """Refit shots (dicts with from/to/lookAt/fov) whose lookAt sits on a readable prop."""
    import math
    for s in shots:
        look = s["lookAt"]
        name, best = None, radius
        for k, (c, w, n, *_) in TEXTS.items():
            d = math.dist(look, c)
            if d < best: name, best = k, d
        if not name: continue
        c, w, n, *cap = TEXTS[name]
        v = math.radians(s.get("fovPortrait", s["fov"] * 1.18))
        dist = (w * 1.12 / 2) / (math.tan(v / 2) * 9 / 16)
        if cap and dist > cap[0]:  # room too small: keep the camera inside and open the lens instead
            dist = cap[0]; v = 2 * math.atan((w * 1.12 / 2) / (dist * 9 / 16))
            s["fovPortrait"] = round(math.degrees(v), 1); s["fov"] = round(s["fovPortrait"] / 1.18, 1)
        tilt = (0, .35, 0) if n[1] == 0 else (0, 0, .18)  # slight angle off the surface, like a hand-held insert
        s["from"] = [round(c[i] + n[i] * dist * 1.04 + tilt[i] * .1, 3) for i in range(3)]
        s["to"] = [round(c[i] + n[i] * dist * .96 + tilt[i] * .1, 3) for i in range(3)]
        s["lookAt"] = list(c)
        s.pop("eyeLight", None)
    return shots


# --- Stairwell (beyond the corridor's +z end) and the assembly ground (behind the school, y -3.4) ---
AY = -3.4
STAIR_TOP = (0.3, 0, 5.7)                # top of the first flight
LANDING1 = (0.3, -1.6, 9.4)
LANDING2 = (0.3, -3.2, 13.1)             # bottom; the door out is at z 13.8
STAIR_SIGN1, STAIR_SIGN2 = (0, 2.2, 9.42), (0, .6, 13.22)
SCRATCH = (-.895, -.4, 9.42)             # the warning scratched into the landing wall (faces +x)
STAIR_DOOR_OUT = (0.0, AY, 14.6)         # just outside the stair door
GAP = ((-3.0, AY, 19.0), (-2.0, AY, 19.0))   # the two empty places in line 3 (everyone faces the stage, -x)
STAGE_MIC = (-10.35, AY + 2.42, 21.0)
TEACHER_MIC = (-10.75, AY + 1, 21.0)     # on the stage at the mic, facing the lines (+x)
STAGE_REGISTER = (-11.35, AY + 1.78, 23.4)
BANNER = (-13.9, AY + 3.0, 21.0)
MAIN_GATE = (0.0, AY + 1.2, 62.0)
WALL_EDGE = (17.0, AY + 1.0, 30.0)       # the dark perimeter wall, the long way round
OFFICE_DOOR = (-15.14, AY, 21.0)
LOGBOOK = (-17.55, AY + .77, 21.4)
OFFICE_MIC = (-17.4, AY + .99, 22.0)
OFFICE_PHOTO = (-19.77, AY + 1.97, 21.4)
TEXTS.update({
    "scratch": ((-.89, -.4, 9.42), .76, (1, 0, 0), 1.55),  # the stairwell is 1.8 m wide: widen the lens, never back through the wall
    "banner": ((-13.88, AY + 3.0, 21.0), 8.2, (1, 0, 0)),
    "office_photo": ((-19.76, AY + 1.99, 21.4), .5, (1, 0, 0)),
    "stair_sign": ((0, .6, 13.21), 1.4, (0, 0, -1)),
})


# Same order as ASSEMBLY_SLOTS in SchoolEnv.tsx: ids ep_a1.. (line places, the line-3 "path" places, then fillers).
ASSEMBLY = [dict(x=-8 + i, z=17 + k, kind="path" if k == 2 and i <= 4 else "line") for k in range(6) for i in range(10)
            if not (k == 2 and i in (5, 6))] + [dict(x=x, z=17.5, kind="filler") for x in (-6, -4, 0, 1)]
for n, a in enumerate(ASSEMBLY): a["id"] = f"ep_a{n + 1}"


def crowd(sc, at, kinds=("line", "path"), anim="idle", rotationY=-HALF, **k):
    """Show / pose the assembly members of these kinds (by default facing the stage, -x)."""
    for a in ASSEMBLY:
        if a["kind"] in kinds:
            sc.entity(at, a["id"], position=(a["x"], AY, a["z"]), rotationY=rotationY, anim=anim, **k)


def crowd_hide(sc, at, kinds):
    for a in ASSEMBLY:
        if a["kind"] in kinds: sc.entity(at, a["id"], False)


def assembly_setup(sc, at, lights=True):
    sc.entity(at, "ep_assembly").entity(at, "ep_crowd", anim="idle").entity(at, "ep_notes", False).entity(at, "ep_main_gate", False)
    crowd(sc, at, expression="guarded")
    crowd_hide(sc, at, ("filler",))
    for i in range(29): sc.entity(at, f"ep_s{i + 1}", False)
    if lights:
        for i in range(1, 9): sc.light(at, f"sodium_{i}", "on")
