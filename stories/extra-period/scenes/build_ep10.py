"""Part 10: keep walking (losing: every house has the 9B door) → rewind → look back; she's in the 9B window; back inside; 23 and a 4."""
from school import *  # noqa: F403

sc = school_scene("ep10", fog=.0025)
class_setup(sc, seated_class=False, crush=False)
SMUDGED = {"face": "smudged", "glow": 0}
sc.light(0, "school_daylight", "on").light(0, "gate_sodium", "off")
for i in range(1, 9): sc.light(0, f"sodium_{i}", "off")
for k, v in (("ep_1994", False), ("ep_scratch", False), ("ep_ground", True), ("ep_columns", True), ("ep_chalk2", False), ("ep_chalk23", False),
             ("ep_chalk4", False), ("ep_street", True), ("ep_window_room", False), ("ep_main_gate", False), ("ep_clock300", False), ("ep_fans", True)):
    sc.entity(0, k, v)
sc.entity(0, "ep_assembly").entity(0, "ep_stairdoor", rotationY=-1.35)
crowd_hide(sc, 0, ("line", "path", "filler"))
for i in range(29): sc.entity(0, f"ep_s{i + 1}", False)
YOU_GATE, CRUSH_OUT, PEON = (0.3, AY, 61.9), (1.0, AY, 65.2), (-.9, AY, 61.4)
WINDOW_9B = (5.0, AY + 4.3, 14.0)
sc.entity(0, "ep_you", position=YOU_GATE, rotationY=0, anim="idle", expression="worried")
sc.entity(0, "ep_crush", position=CRUSH_OUT, rotationY=PI, anim="idle", expression="trust", smile=True)
sc.entity(0, "ep_peon", position=PEON, rotationY=PI, anim="idle")
sc.entity(0, "ep_teacher", False)
sc.fade(0, 0, .3)

sc.premise_shot((0.4, AY + 1.5, 64.0), (0.4, AY + 1.6, 63.6), (0.0, AY + 3.5, 14.0), fov=34)

# 0 — Part 9's last frame
sc.shot(0.0, (5.0, AY + 4.5, 67.0), (4.8, AY + 4.4, 66.6), (0.0, AY + 1.0, 60.0), fov=50)
sc.tag(.3, "LOOK BACK", "1", BLUE, (0.0, AY + 3.5, 14.0), .3, .3, dock=3.0)
sc.tag(1.4, "KEEP WALKING", "2", RED, (1.0, AY + 1.3, 65.2), .7, .5, dock=3.0)

# 4 — losing: KEEP WALKING
sc.pill(4.0, 19.9, "KEEP WALKING", "2", RED)
sc.shot(4.0, (0.6, AY + 1.6, 59.0), (0.6, AY + 1.6, 59.6), (0.8, AY + 1.2, 70.0), fov=40)
sc.entity(4.2, "ep_you", frm=YOU_GATE, position=(0.5, AY, 72.0), speed=1.4, anim="walk", expression="trust")
sc.entity(4.2, "ep_crush", frm=CRUSH_OUT, position=(1.1, AY, 73.0), speed=1.0, anim="walk", expression="trust")
sc.shot(8.66, (0.0, AY + 1.7, 67.0), (0.0, AY + 1.7, 67.6), (0.0, AY + 1.0, 130.0), fov=38)
sc.shot(12.0, (-3.0, AY + 1.6, 76.0), (-3.1, AY + 1.6, 76.6), (-6.5, AY + 1.3, 82.0), fov=40)
sc.entity(15.9, "ep_crush", frm=(1.1, AY, 79.0), position=(5.95, AY, 82.0), speed=1.4, anim="walk", expression="guarded")
sc.entity(15.9, "ep_you", position=(0.5, AY, 79.0), rotationY=0, anim="idle", expression="worried")
sc.shot(16.0, (-.4, AY + 1.6, 76.8), (-.35, AY + 1.6, 77.0), (5.6, AY + 1.2, 82.0), fov=38)
sc.entity(19.0, "ep_crush", False).sfx(19.0, "house_door_latch", .7)
sc.fade(19.3, 1, .3)

# 20 — rewind
sc.shot(19.9, (5.0, AY + 4.5, 67.0), (4.8, AY + 4.4, 66.6), (0.0, AY + 1.0, 60.0), fov=50)
sc.rewind(19.9, 1.9).sfx(19.95, "cassette_click", .6).sfx(20.1, "cassette_hiss", .4, duration=1.5)
sc.fade(19.95, 0, .15)
sc.entity(19.9, "ep_street", False)
sc.entity(19.9, "ep_you", position=YOU_GATE, rotationY=0, anim="idle", expression="worried")
sc.entity(19.9, "ep_crush", position=CRUSH_OUT, rotationY=PI, anim="idle", expression="trust", smile=True)

# 22 — canon: LOOK BACK
sc.pill(22.0, 84.2, "LOOK BACK", "1", BLUE)
sc.entity(22.4, "ep_you", position=YOU_GATE, rotationY=PI, anim="idle", expression="worried")
sc.shot(22.0, (0.55, AY + 1.35, 63.4), (0.55, AY + 1.4, 63.2), (0.0, AY + 3.2, 14.0), fov=36)
# in the window of 9B: your crush, cleaning the board; a grey sari edge beside her
sc.entity(25.9, "ep_window_room").entity(25.9, "ep_crush", position=(5.3, 0, 10.55), rotationY=PI, anim="wipe", expression="dread")
sc.entity(25.9, "ep_duster_hand", hold="ep_crush")
sc.entity(45.9, "ep_duster_hand", False)
sc.entity(25.9, "ep_teacher", position=(4.05, 0, 10.75), rotationY=PI, anim="idle", evil=SMUDGED)
sc.shot(26.07, (1.2, AY + 1.6, 58.0), (1.2, AY + 1.6, 57.6), WINDOW_9B, fov=6)
sc.shot(30.0, (0.3, AY + 1.47, 61.25), (0.3, AY + 1.47, 61.32), (0.3, AY + 1.45, 61.9), fov=30, close=True)
sc.keep(30.0, "ep_you", expression="shock")
sc.shot(31.6, (1.0, AY + 1.6, 58.0), (1.0, AY + 1.6, 57.8), (5.25, .9, 11.0), fov=3.5)
# beside you, nobody; the gate is chained
sc.entity(33.8, "ep_peon", False).entity(33.8, "ep_main_gate").sfx(34.2, "rc_key", .6).sfx(34.6, "iron_creak", .5)
sc.entity(33.8, "ep_you", position=YOU_GATE, rotationY=0, anim="idle", expression="fear")
sc.shot(34.0, (-1.6, AY + 1.6, 60.0), (-1.5, AY + 1.6, 60.2), (0.6, AY + 1.3, 62.0), fov=40)
sc.shot(38.83, (1.8, AY + 1.5, 60.2), (1.75, AY + 1.5, 60.3), (0.9, AY + 1.1, 62.6), fov=40)
# dark in seconds; 2:59
sc.light(42.2, "school_daylight", "off").light(42.2, "gate_sodium", "on").entity(42.2, "ep_fans", False)
for i in range(1, 9): sc.light(42.2, f"sodium_{i}", "on")
sc.shot(42.0, (3.0, AY + 2.5, 58.5), (2.9, AY + 2.4, 58.0), (0.0, AY + 3.0, 14.0), fov=44)
sc.entity(43.4, "ep_phone", position=(0.55, AY + 1.15, 62.15), rotationY=PI, anim="259")
sc.shot(43.6, (0.35, AY + 1.3, 61.85), (0.37, AY + 1.28, 61.9), (0.55, AY + 1.15, 62.15), fov=30)
sc.entity(45.9, "ep_phone", False).entity(45.9, "ep_window_room", False).entity(45.9, "ep_ground", False)
# up the stairs, the same flight twice
sc.entity(46.0, "ep_you", frm=(0.2, -3.2, 13.2), position=(0.2, -1.6, 9.5), speed=2.2, anim="walk", expression="fear")
sc.shot(46.0, (0.3, -.6, 8.6), (0.3, -.62, 8.7), (0.2, -2.6, 12.6), fov=40)
sc.entity(48.0, "ep_you", frm=(0.2, -3.2, 13.2), position=(0.2, -1.6, 9.5), speed=2.2, anim="walk")
sc.shot(48.0, (0.0, 2.15, 8.3), (0.0, 2.17, 8.4), (0, 2.2, 9.41), fov=36)
# the corridor, longer than it should be; through the glass, every desk full
sc.entity(50.0, "ep_1994").light(50.0, "corridor_tube_1", "on")
for i, d in enumerate(SEATS):
    sc.entity(50.0, f"ep_s{i + 1}", position=seated(d), rotationY=PI, anim="sit")
sc.entity(50.0, "ep_crush", position=CRUSH_SEAT, rotationY=PI, anim="sit", expression="dread").entity(50.0, "ep_teacher", False)
sc.entity(50.0, "ep_you", position=OUTSIDE, rotationY=HALF, anim="idle", expression="fear")
sc.entity(50.0, "ep_chalk23").entity(50.0, "ep_period9").entity(50.0, "ep_handbell").entity(50.0, "ep_door9b", rotationY=0)
sc.shot(50.53, (1.35, 1.55, -6.95), (1.5, 1.55, -6.98), (6.5, 1.0, -4.0), fov=36)
sc.shot(55.49, (7.3, 1.85, -7.6), (7.25, 1.85, -7.66), NEW_NUMBER, fov=36)
sc.entity(60.9, "ep_chalk4").sfx(60.9, "rc_squeak", .5)
sc.shot(60.0, (7.3, 1.85, -7.55), (7.28, 1.85, -7.62), (7.05, 1.8, -8.33), fov=34)
sc.shot(64.0, (1.2, .95, -6.95), (1.32, .9, -6.98), (1.77, .72, -7.0), fov=30)
# she's walking toward you
sc.entity(67.5, "ep_teacher", frm=(0.0, 0, -30.0), position=(0.0, 0, -16.0), speed=.9, anim="walk", evil=SMUDGED)
sc.entity(67.5, "ep_register_hand", False)
sc.shot(68.0, (0.65, 1.55, -5.6), (0.6, 1.55, -5.7), (0.0, 1.3, -24.0), fov=30)
sc.entity(71.8, "ep_phone", position=(0.75, 1.22, -6.2), rotationY=-HALF, anim="call")
sc.shot(72.0, (0.45, 1.36, -6.0), (0.47, 1.34, -6.05), (0.75, 1.22, -6.2), fov=30)
sc.entity(75.8, "ep_phone", False)
sc.shot(76.0, (0.9, 1.7, -5.5), (0.98, 1.7, -5.58), (1.7, 1.75, -6.2), fov=30)
sc.entity(80.5, "ep_clock300")
sc.shot(80.62, (1.05, 2.55, -9.6), (1.15, 2.55, -9.6), (1.79, 2.55, -9.6), fov=30)
sc.entity(82.2, "ep_bell", anim="ring").sfx(82.2, "rc_bells", .6)
sc.shot(82.2, (0.55, 1.85, -6.15), (0.8, 1.98, -6.5), (1.74, 2.62, -7.0), fov=32)
# choice
sc.shot(84.38, (-1.2, 2.9, -1.0), (-1.15, 2.85, -1.3), (0.6, 1.0, -8.5), fov=50)
sc.entity(84.3, "ep_teacher", position=(0.0, 0, -16.0), rotationY=0, anim="hold", evil=SMUDGED)
sc.tag(84.9, "GO BACK IN", "1", BLUE, DOOR_KNOB, .3, .5, dock=89.6)
sc.tag(86.7, "CALL HER", "2", RED, (0.85, 1.2, -6.3), .7, .4, dock=89.6)
sc.shot(90.0, (1.45, 1.47, -6.42), (1.4, 1.47, -6.42), (0.95, 1.45, -6.4), fov=30, close=True)
sc.entity(89.9, "ep_you", position=OUTSIDE, rotationY=HALF, anim="idle", expression="shock").entity(89.9, "ep_bell", anim="idle")
TEXTS["clock"] = ((1.79, 2.55, -9.6), .4, (-1, 0, 0))
fit_text_shots([x for _, x in sc.starts])
sc.write("ep10_school.json")
