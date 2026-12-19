"""Part 4: close the register (losing: you stay in 1994) → rewind → run together into the 1994 corridor; stairs / staff room."""
from school import *  # noqa: F403

sc = school_scene("ep04", 97.45)
class_setup(sc, seated_class=False, crush=False)
for i, d in enumerate(SEATS):
    sc.entity(0, f"ep_s{i + 1}", position=seated(d), rotationY=PI, anim="idle")
SMUDGED = {"face": "smudged", "glow": 0}
BLOCKING = (4.3, 0, -7.55)
YOU_START, CRUSH_START = (8.5, 0, -7.4), (8.95, 0, -7.35)
YOU_OUT, CRUSH_OUT = (0.55, 0, -1.55), (0.6, 0, -.85)          # in the corridor, outside the 9B back door, facing -x
STAIRS, STAFF_DOOR = (0.0, .6, 6.6), (1.8, 1.4, -13.0)
for k, v in (("ep_chalk2", False), ("ep_chalk23", False), ("ep_wipe", True), ("ep_circle41", True), ("ep_backdoor", False), ("ep_1994", False), ("ep_gate", True)):
    sc.entity(0, k, v)
sc.entity(0, "ep_teacher", position=BLOCKING, rotationY=HALF, anim="idle", evil=SMUDGED)
sc.entity(0, "ep_register_hand", position=REGISTER_FRONT, rotationY=PI)
sc.entity(0, "ep_you", position=YOU_START, rotationY=PI, anim="idle", expression="worried")
sc.entity(0, "ep_crush", position=CRUSH_START, rotationY=-HALF, anim="hold", expression="fear")
sc.entity(0, "ep_door9b", rotationY=1.35).entity(0, "ep_peon", False)
sc.light(0, "corridor_tube_1", "off")
sc.fade(0, 0, .3)

# premise — the newcomer cold open over the strongest image so far
sc.premise_shot((5.3, 1.55, -7.55), (5.2, 1.55, -7.55), (4.3, 1.52, -7.55), fov=32, close=True)

# 0 — Part 3's last frame
sc.shot(0.0, (9.35, 2.95, -.45), (9.3, 2.9, -.7), (5.0, .7, -6.0), fov=50)
sc.tag(.3, "CLOSE THE REGISTER", "1", BLUE, REGISTER_FRONT, .3, .55, dock=3.0)
sc.tag(1.5, "RUN TOGETHER", "2", RED, BACK_DOOR, .68, .4, dock=3.0)

# 4 — losing: CLOSE THE REGISTER
sc.pill(4.0, 23.9, "CLOSE THE REGISTER", "2", RED)
sc.shot(4.01, (8.6, 1.7, -5.6), (8.5, 1.68, -5.75), (6.6, 1.0, -7.4), fov=40)
sc.entity(4.3, "ep_you", frm=YOU_START, position=(7.05, 0, -7.6), speed=3.2, anim="walk", expression="determined")
sc.shot(6.0, (7.35, 1.28, -6.65), (7.3, 1.24, -6.72), REGISTER_FRONT, fov=34)
sc.entity(6.6, "ep_register_hand", False).entity(6.6, "ep_register_shut_hand", position=(7.02, .77, -7.1), rotationY=PI)
sc.sfx(6.6, "capture_hit", .55).sfx(6.65, "house_paper", .5)
sc.entity(6.6, "ep_you", position=(7.05, 0, -7.6), rotationY=0, anim="hold")
# daylight; the fans; she walks away
sc.shot(8.38, (9.3, 2.55, -.6), (9.2, 2.5, -.85), (5.0, 1.0, -6.0), fov=48)
sc.light(8.6, "school_daylight", "on").light(8.6, "gate_sodium", "off").light(8.6, "corridor_tube_1", "on")
sc.entity(8.6, "ep_fans").sfx(8.7, "rc_bells", .45).sfx(8.9, "fan_ceiling", .4)
for i in range(len(SEATS)):
    sc.entity(8.6, f"ep_s{i + 1}", False)
sc.entity(8.6, "ep_teacher", False)
sc.shot(12.0, (8.55, 1.38, -6.75), (8.6, 1.38, -6.85), (8.95, 1.3, -7.35), fov=32, close=True, light=6)
sc.entity(12.0, "ep_crush", position=CRUSH_START, rotationY=-.6, anim="idle", expression="guarded")
sc.shot(14.0, (-1.55, 1.95, -6.0), (-1.6, 1.93, -6.1), (-12.0, -2.6, -8.0), fov=34)
sc.entity(14.0, "ep_gate", False)
sc.entity(14.0, "ep_crush", frm=(-6.0, -3.4, -7.0), position=(-17.5, -3.4, -8.0), speed=1.5, anim="walk", expression="guarded")
# you stay: 1994 uniform, your face in the photo, her roll call
sc.shot(17.18, (3.3, 1.15, -4.15), (3.55, 1.55, -5.0), (3.3, 1.0, -3.15), fov=36)
sc.light(17.18, "school_daylight", "off").light(17.18, "gate_sodium", "on")
sc.entity(17.18, "ep_fans", False).entity(17.18, "ep_you", False).entity(17.18, "ep_crush", False)
sc.entity(17.18, "ep_you94", position=seated((3.3, -3.6)), rotationY=PI, anim="sit", expression="dread")
for i, d in enumerate(SEATS):
    if d != (3.3, -3.6):
        sc.entity(17.18, f"ep_s{i + 1}", position=seated(d), rotationY=PI, anim="sit")
sc.entity(17.18, "ep_photo_you")
sc.entity(17.18, "ep_teacher", position=TEACHER_WRITE, rotationY=0, anim="hold", evil=SMUDGED)
sc.shot(19.2, (2.8, 2.0, -5.4), (2.7, 2.0, -5.4), (1.92, 2.0, -5.4), fov=32)
sc.shot(20.95, (6.65, 1.52, -6.95), (6.68, 1.52, -7.05), (6.75, 1.5, -7.95), fov=34, close=True)
sc.shot(23.31, (3.3, 1.02, -3.95), (3.3, 1.02, -3.88), (3.3, 1.0, -3.15), fov=32, close=True)
sc.entity(23.31, "ep_you94", position=seated((3.3, -3.6)), rotationY=PI, anim="sit_mouth", expression="dread")
sc.fade(23.9, 1, .3).sfx(24.0, "capture_hit", .35)

# 24.5 — rewind
sc.shot(24.4, (0.0, 1.62, 3.4), (0.0, 1.62, 2.4), (0.0, 1.2, -10.0), fov=40)
sc.rewind(24.4, 1.9).sfx(24.45, "cassette_click", .6).sfx(24.6, "cassette_hiss", .4, duration=1.5)
sc.fade(24.45, 0, .15)
sc.entity(24.4, "ep_you94", False).entity(24.4, "ep_photo_you", False).entity(24.4, "ep_register_shut_hand", False)
sc.entity(24.4, "ep_register_hand", position=REGISTER_FRONT, rotationY=PI)
for i, d in enumerate(SEATS):
    sc.entity(24.4, f"ep_s{i + 1}", position=seated(d), rotationY=PI, anim="idle")
sc.entity(24.4, "ep_teacher", position=BLOCKING, rotationY=HALF, anim="idle", evil=SMUDGED)
sc.entity(24.4, "ep_you", position=YOU_START, rotationY=PI, anim="idle", expression="determined")
sc.entity(24.4, "ep_crush", position=CRUSH_START, rotationY=-HALF, anim="hold", expression="fear")
sc.entity(24.4, "ep_gate").light(24.4, "corridor_tube_1", "off")

# 26 — canon: RUN TOGETHER
sc.pill(26.04, 90.0, "RUN TOGETHER", "1", BLUE)
sc.shot(26.04, (9.3, 1.5, -.25), (9.3, 1.48, -.5), (9.2, 1.1, -6.0), fov=40)
sc.entity(26.3, "ep_crush", frm=CRUSH_START, position=(9.35, 0, -.55), speed=3.1, anim="walk")
sc.entity(26.3, "ep_you", frm=(8.75, 0, -7.0), position=(9.05, 0, -.45), speed=3.1, anim="walk")
sc.sfx(26.5, "rc_scrape", .5)
sc.shot(28.6, (5.2, 1.45, -2.7), (5.0, 1.45, -2.6), (2.0, 1.1, -.9), fov=38)
sc.entity(28.6, "ep_crush", frm=(9.0, 0, -.55), position=(1.0, 0, -.9), speed=3.0)
sc.entity(28.6, "ep_you", frm=(8.7, 0, -.4), position=(1.2, 0, -1.4), speed=3.0)
sc.shot(31.58, (.1, 1.0, -.1), (.12, 1.0, -.25), (.6, 1.0, -1.25), fov=40)
sc.fade(31.4, .86, .3)
sc.light(31.4, "corridor_tube_2", "off").light(31.4, "corridor_tube_3", "off")
sc.entity(31.5, "ep_you", frm=(1.2, 0, -1.4), position=(.7, 0, -1.5), speed=.8).entity(31.5, "ep_crush", frm=(1.0, 0, -.9), position=(.7, 0, -.95), speed=.8)
sc.sfx(31.7, "breath_tense", .6)
sc.entity(32.5, "ep_backdoor", rotationY=0)
# 1994: the corridor that keeps going
sc.shot(34.28, (0.0, 1.75, -.4), (0.0, 1.72, -1.2), (0.0, 1.3, -50.0), fov=40)
sc.fade(34.3, 0, .35).entity(34.3, "ep_1994")
for t in ("corridor_tube_1", "corridor_tube_2", "corridor_tube_3"): sc.light(34.3, t, "on")
sc.entity(34.3, "ep_you", position=YOU_OUT, rotationY=PI, anim="idle", expression="shock")
sc.entity(34.3, "ep_crush", position=CRUSH_OUT, rotationY=PI, anim="idle", expression="fear")
for i in range(len(SEATS)): sc.entity(34.3, f"ep_s{i + 1}", False)
sc.entity(34.3, "ep_teacher", position=(3.2, 0, -1.0), rotationY=-HALF, anim="idle", evil=SMUDGED)
sc.shot(36.8, (-1.3, 2.3, -3.0), (-1.3, 2.3, -3.8), (1.7, 2.35, -14.0), fov=30)
sc.shot(39.22, (-1.2, .75, -5.0), (-1.25, .75, -5.4), (-1.79, .6, -6.8), fov=36)
sc.shot(40.8, (1.12, 1.68, -5.85), (1.18, 1.66, -5.92), (1.7, 1.58, -6.2), fov=32)
sc.shot(42.4, (1.15, 1.72, -2.5), (1.25, 1.72, -2.5), (1.79, 1.72, -2.5), fov=32)
# her hand is warm
sc.shot(44.01, (-.2, 1.0, -1.15), (-.15, 1.0, -1.2), (.55, .95, -1.2), fov=36)
sc.entity(44.0, "ep_you", position=YOU_OUT, rotationY=0, anim="hold").entity(44.0, "ep_crush", position=CRUSH_OUT, rotationY=PI, anim="hold")
sc.shot(46.2, (.6, 1.35, -.2), (.6, 1.35, -.28), (.6, 1.3, -.85), fov=32, close=True)
sc.entity(46.2, "ep_crush", position=CRUSH_OUT, rotationY=0, anim="mouth", expression="fear")
# the untorn page
sc.shot(48.49, (-.7, 1.6, -2.6), (-.6, 1.6, -2.75), (1.79, 1.55, -4.1), fov=38)
sc.entity(48.5, "ep_crush", position=CRUSH_OUT, rotationY=PI, anim="idle", expression="fear")
sc.shot(52.46, (1.33, 1.52, -3.74), (1.4, 1.5, -3.74), (1.79, 1.5, -3.74), fov=28)
sc.shot(58.0, (1.4, 1.37, -3.74), (1.45, 1.35, -3.74), (1.79, 1.34, -3.74), fov=28)
sc.shot(63.0, (.55, 1.47, -2.2), (.55, 1.47, -2.12), (.55, 1.45, -1.55), fov=30, close=True)
sc.entity(63.0, "ep_you", position=YOU_OUT, rotationY=PI, anim="idle", expression="shock")
# behind the door
sc.shot(67.0, (.95, .3, -.95), (1.02, .29, -.96), (1.8, .1, -1.0), fov=32)
sc.entity(67.0, "ep_dust_door")
sc.shot(69.36, (-1.35, 1.45, .7), (-1.25, 1.45, .55), (1.8, 1.15, -1.0), fov=40)
sc.entity(69.4, "ep_you", position=YOU_OUT, rotationY=HALF, anim="idle", expression="worried").entity(69.4, "ep_crush", position=CRUSH_OUT, rotationY=HALF, anim="hold")
sc.shot(72.89, (1.3, 1.06, -.42), (1.35, 1.05, -.48), (1.75, 1.0, -.57), fov=30)
sc.entity(73.4, "ep_backdoor", rotationY=.035).sfx(73.4, "house_door_latch", .6)
sc.entity(74.2, "ep_backdoor", rotationY=0)
# left: the stairs; right: the staff room
sc.shot(75.08, (0.0, 1.6, -.4), (0.0, 1.6, .2), (0.0, .7, 9.0), fov=38)
sc.shot(77.5, (0.0, 1.75, 5.3), (0.0, 1.7, 5.7), (0.0, -.7, 12.5), fov=40)
sc.shot(79.88, (-1.2, 1.6, -3.0), (-1.18, 1.6, -3.4), (1.8, 1.3, -13.0), fov=26)
sc.sfx(79.9, "radio_static", .35, duration=3.0)
sc.shot(81.7, (.4, 1.62, -11.9), (.55, 1.62, -12.0), (5.5, 1.5, -13.4), fov=36)
sc.shot(83.44, (5.95, 1.66, -12.25), (6.05, 1.64, -12.3), (6.7, 1.55, -12.4), fov=30)
sc.shot(85.8, (2.9, 1.8, -12.4), (3.05, 1.8, -12.5), (6.87, 1.85, -13.2), fov=38)
# the door of 9B opens a crack: a grey sari hem
sc.shot(88.06, (.7, .55, -.4), (.76, .53, -.43), (1.85, .45, -.7), fov=32)
sc.entity(88.06, "ep_teacher", position=(2.25, 0, -1.05), rotationY=-HALF, anim="idle", evil=SMUDGED)
sc.entity(88.3, "ep_backdoor", rotationY=.38).sfx(88.3, "house_door_creak", .6)
# choice
sc.shot(90.54, (-1.2, 2.9, -15.5), (-1.15, 2.85, -15.2), (0.4, .8, -1.0), fov=42)
sc.tag(91.1, "TAKE THE STAIRS", "1", BLUE, STAIRS, .32, .32, dock=94.9)
sc.tag(93.0, "STAFF ROOM", "2", RED, STAFF_DOOR, .7, .5, dock=94.9)
sc.shot(95.47, (.55, 1.47, -2.2), (.55, 1.47, -2.12), (.55, 1.45, -1.55), fov=30, close=True)
sc.entity(95.47, "ep_you", position=YOU_OUT, rotationY=PI, anim="idle", expression="shock")
fit_text_shots([x for _, x in sc.starts])
sc.write("ep04_school.json")
