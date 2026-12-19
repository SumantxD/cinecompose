"""Part 8: tear the page (losing: 41 writes itself) → rewind → take the mic; the school folds in; your note, answered in chalk."""
from school import *  # noqa: F403

sc = school_scene("ep08", fog=.0025)
class_setup(sc, seated_class=False, crush=False)
SMUDGED = {"face": "smudged", "glow": 0}
for k, v in (("ep_1994", False), ("ep_scratch", True), ("ep_ground", True), ("ep_columns", False), ("ep_ink41", True), ("ep_note_open", False),
             ("ep_mic_on", False), ("ep_doors_bloom", False), ("ep_sky_ceiling", False), ("ep_gate_door", False), ("ep_office_over", False)):
    sc.entity(0, k, v)
assembly_setup(sc, 0)
crowd(sc, 0, kinds=("filler",), expression="guarded")
crowd_hide(sc, 0, ("path",))
sc.entity(0, "ep_notes").entity(0, "ep_stairdoor", rotationY=-1.35)
IN_YOU, IN_CRUSH = (-16.2, AY, 20.6), (-16.25, AY, 21.95)
DOOR_IN = (-15.0, AY, 21.0)                       # the teacher in the office doorway, facing in
CHALK = (-15.42, AY + 1.12, 21.0)
WINDOW = (-17.3, AY + 1.0, 24.55)
NOTE = (-17.55, AY + .77, 21.0)
sc.entity(0, "ep_you", position=IN_YOU, rotationY=-HALF, anim="idle", expression="shock")
sc.entity(0, "ep_crush", position=IN_CRUSH, rotationY=-HALF, anim="hold", expression="fear")
sc.entity(0, "ep_teacher", position=TEACHER_MIC, rotationY=HALF, anim="idle", evil=SMUDGED)
sc.fade(0, 0, .3)

sc.premise_shot((-16.95, AY + 1.45, 21.6), (-17.0, AY + 1.42, 21.6), (-17.58, AY + .775, 21.6), fov=40)

# 0 — Part 7's last frame
sc.shot(0.0, (-15.5, AY + 2.85, 18.4), (-15.55, AY + 2.82, 18.5), (-17.6, AY + .6, 21.6), fov=54)
sc.tag(.3, "TEAR THE PAGE", "1", BLUE, LOGBOOK, .32, .55, dock=3.3)
sc.tag(1.6, "TAKE THE MIC", "2", RED, OFFICE_MIC, .7, .42, dock=3.3)

# 4.3 — losing: TEAR THE PAGE
sc.pill(4.3, 21.9, "TEAR THE PAGE", "2", RED)
sc.shot(4.3, (-16.75, AY + 1.3, 21.2), (-16.85, AY + 1.25, 21.25), (-17.5, AY + .8, 21.5), fov=40)
sc.entity(4.3, "ep_you", position=(-16.75, AY, 21.3), rotationY=-HALF, anim="hold", expression="determined")
sc.sfx(5.2, "house_paper", .8)
sc.shot(8.38, (-17.17, AY + 1.2, 21.6), (-17.22, AY + 1.17, 21.6), (-17.58, AY + .775, 21.6), fov=38)
sc.sfx(8.6, "rc_scrape", .3)
sc.shot(12.38, (-17.15, AY + 1.15, 21.6), (-17.2, AY + 1.12, 21.6), (-17.54, AY + .775, 21.6), fov=34)
sc.sfx(12.5, "house_paper", .5).sfx(13.1, "house_paper", .5)
sc.entity(15.8, "ep_teacher", position=DOOR_IN, rotationY=-HALF, anim="hold", evil=SMUDGED)
sc.entity(15.8, "ep_note_you", position=(-15.4, AY + 1.12, 21.0), rotationY=-HALF)
sc.shot(16.0, (-18.0, AY + 1.5, 21.6), (-17.9, AY + 1.5, 21.55), (-15.14, AY + 1.3, 21.0), fov=38)
sc.sfx(16.0, "house_door_creak", .6)
sc.shot(17.74, (-15.85, AY + 1.55, 21.0), (-15.8, AY + 1.55, 21.0), (-15.0, AY + 1.52, 21.0), fov=32, close=True, light=14)
sc.fade(20.4, 1, .3).sfx(20.5, "capture_hit", .35)

# 22 — rewind
sc.shot(21.9, (-15.5, AY + 2.85, 18.4), (-15.55, AY + 2.82, 18.5), (-17.6, AY + .6, 21.6), fov=54)
sc.consequence(20.15, 21.85, "You can't tear your name out. She keeps the page.")
sc.rewind(21.9, 2.0).sfx(21.95, "cassette_click", .6).sfx(22.1, "cassette_hiss", .4, duration=1.6)
sc.fade(21.95, 0, .15)
sc.entity(21.9, "ep_teacher", position=TEACHER_MIC, rotationY=HALF, anim="idle", evil=SMUDGED).entity(21.9, "ep_note_you", False)
sc.entity(21.9, "ep_you", position=(-16.85, AY, 22.05), rotationY=-HALF, anim="hold", expression="determined")

# 24 — canon: TAKE THE MIC
sc.pill(24.0, 87.0, "TAKE THE MIC", "1", BLUE)
sc.shot(24.0, (-17.05, AY + 1.15, 22.25), (-17.1, AY + 1.12, 22.2), (-17.4, AY + .85, 22.0), fov=32)
sc.entity(25.6, "ep_mic_on").sfx(25.6, "radio_static", .45, duration=1.2)
sc.entity(28.6, "ep_crush", position=(-16.45, AY, 22.4), rotationY=-2.2, anim="mouth", expression="determined")
sc.shot(28.79, (-17.2, AY + 1.42, 22.3), (-17.15, AY + 1.41, 22.31), (-16.45, AY + 1.35, 22.4), fov=34, close=True, noaim=True)
sc.entity(30.4, "ep_crush", position=(-16.45, AY, 22.4), rotationY=-2.2, anim="hold", expression="determined")
sc.shot(30.5, (-15.7, AY + 1.6, 23.3), (-15.75, AY + 1.58, 23.2), (-16.6, AY + 1.3, 22.2), fov=38)
sc.shot(32.79, (-17.45, AY + 1.45, 22.05), (-17.4, AY + 1.45, 22.05), (-16.85, AY + 1.43, 22.05), fov=30, close=True)
sc.keep(32.79, "ep_you", expression="determined")
sc.shot(35.19, (10.0, AY + 7.0, 15.2), (9.6, AY + 6.8, 15.6), (-3.5, AY, 21.0), fov=46)
# they listen; they walk inside
sc.shot(38.24, (-9.0, AY + 2.2, 28.0), (-8.8, AY + 2.15, 27.7), (-3.0, AY + 1.2, 19.5), fov=42)
crowd(sc, 38.5, kinds=("line", "filler"), rotationY=HALF, expression="guarded", headYaw=0)
sc.sfx(38.5, "footstep", .3)
for a in ASSEMBLY:
    if a["kind"] in ("line", "filler"):
        sc.entity(41.2, a["id"], frm=(a["x"], AY, a["z"]), position=(max(-10.5, min(10.5, a["x"] * 1.3)), AY, 14.4), speed=1.6, anim="walk")
sc.shot(41.0, (6.0, AY + 5.5, 30.0), (5.8, AY + 5.4, 29.6), (-2.0, AY + .8, 16.0), fov=46)
for t in (41.4, 42.0, 42.6, 43.2): sc.sfx(t, "footstep", .3)
crowd_hide(sc, 44.9, ("line", "filler"))
sc.entity(44.9, "ep_notes", False)
# the school changes
sc.entity(45.3, "ep_doors_bloom").entity(45.3, "ep_gate_door").sfx(45.3, "hum", .35, duration=4)
sc.shot(45.0, (10.0, AY + 7.0, 15.2), (9.7, AY + 6.9, 15.5), (-3.0, AY, 32.0), fov=50)
sc.entity(50.2, "ep_sky_ceiling").sfx(50.3, "fan_ceiling", .45)
sc.shot(50.0, (0.0, AY + 1.5, 22.0), (0.0, AY + 1.5, 22.6), (0.0, AY + 6.5, 40.0), fov=66)
# your note, answered
sc.entity(53.6, "ep_note_open")
sc.entity(53.6, "ep_you", position=IN_YOU, rotationY=-HALF, anim="idle", expression="worried")
sc.entity(53.6, "ep_crush", position=IN_CRUSH, rotationY=-HALF, anim="hold", expression="guarded")
sc.entity(53.6, "ep_teacher", False)
sc.shot(54.0, (-16.95, AY + 1.3, 21.0), (-17.0, AY + 1.25, 21.0), NOTE, fov=36)
sc.shot(58.24, (-17.15, AY + 1.08, 21.0), (-17.18, AY + 1.05, 21.0), NOTE, fov=34)
sc.shot(62.0, (-16.85, AY + 1.38, 21.95), (-16.8, AY + 1.38, 21.95), (-16.25, AY + 1.35, 21.95), fov=32, close=True)
# for the first time she talks to you
sc.entity(65.8, "ep_teacher", position=DOOR_IN, rotationY=-HALF, anim="hold", evil=SMUDGED)
sc.entity(65.8, "ep_chalk_hand", position=CHALK, rotationY=-HALF)
sc.shot(66.0, (-15.85, AY + 1.55, 21.0), (-15.8, AY + 1.55, 21.0), (-15.0, AY + 1.52, 21.0), fov=32, close=True, light=14)
sc.shot(67.97, (-18.6, AY + 1.5, 21.9), (-18.5, AY + 1.5, 21.85), (-15.3, AY + 1.25, 21.0), fov=42)
sc.sfx(68.0, "house_door_creak", .5)
sc.shot(71.55, (-15.95, AY + 1.25, 20.7), (-15.9, AY + 1.23, 20.75), CHALK, fov=30)
sc.shot(74.57, (-17.5, AY + 1.6, 19.4), (-17.5, AY + 1.6, 19.3), (-17.5, AY + 1.6, 18.13), fov=40)
# the window and the gate
sc.entity(77.8, "ep_crush", position=(-17.1, AY, 23.9), rotationY=2.36, anim="mouth", expression="fear")
sc.shot(78.0, (-16.55, AY + 1.38, 23.35), (-16.6, AY + 1.38, 23.4), (-17.1, AY + 1.35, 23.9), fov=32, close=True)
sc.entity(79.6, "ep_crush", position=(-17.1, AY, 23.9), rotationY=0, anim="hold", expression="fear")
sc.shot(79.72, (-16.5, AY + 1.5, 22.9), (-16.56, AY + 1.5, 22.97), (-17.3, AY + 1.55, 24.55), fov=40)
sc.shot(83.81, (-15.8, AY + 1.18, 20.75), (-15.75, AY + 1.17, 20.8), CHALK, fov=26)
# choice
sc.shot(87.11, (-15.5, AY + 2.85, 18.4), (-15.55, AY + 2.82, 18.5), (-16.4, AY + .8, 22.4), fov=56)
sc.tag(87.7, "TAKE THE CHALK", "1", BLUE, CHALK, .3, .52, dock=91.6)
sc.tag(89.5, "RUN WITH HER", "2", RED, WINDOW, .7, .4, dock=91.6)
sc.shot(92.0, (-16.82, AY + 1.47, 20.6), (-16.76, AY + 1.47, 20.6), (-16.2, AY + 1.45, 20.6), fov=30, close=True)
sc.entity(92.0, "ep_you", position=IN_YOU, rotationY=-HALF, anim="idle", expression="shock")
TEXTS["office_board"] = ((-17.5, AY + 1.6, 18.13), 1.5, (0, 0, 1))
fit_text_shots([x for _, x in sc.starts])
sc.write("ep08_school.json")
