"""Part 11: call her (losing: she answers your phone) → rewind → go back in with the bell; forty notes; the roll call again."""
from school import *  # noqa: F403

sc = school_scene("ep11")
class_setup(sc, crush=True)
SMUDGED = {"face": "smudged", "glow": 0}
for k, v in (("ep_1994", True), ("ep_columns", True), ("ep_chalk23", True), ("ep_chalk4", True), ("ep_period9", True), ("ep_handbell", True),
             ("ep_desk_notes", False), ("ep_phone_desk", False), ("ep_assembly", False), ("ep_street", False), ("ep_window_room", False), ("ep_clock300", True)):
    sc.entity(0, k, v)
sc.entity(0, "ep_door9b", rotationY=0)
sc.entity(0, "ep_crush", position=CRUSH_SEAT, rotationY=PI, anim="sit", expression="dread")
sc.entity(0, "ep_you", position=OUTSIDE, rotationY=HALF, anim="idle", expression="fear")
sc.entity(0, "ep_teacher", position=(0.0, 0, -16.0), rotationY=0, anim="hold", evil=SMUDGED)
KNEEL = (9.15, -.32, -4.45)                      # beside her desk, by the window
YOU_KNEEL_FACE = (9.15, 1.0, -4.45)
BELL_KNEEL = (8.95, .62, -4.3)
TEACHER_DESK = (3.95, 0, -8.0)
sc.fade(0, 0, .3)

sc.premise_shot((4.3, 2.4, -8.15), (4.4, 2.35, -8.0), (6.0, .7, -3.0), fov=44)

# 0 — Part 10's last frame
sc.shot(0.0, (-1.2, 2.9, -1.0), (-1.15, 2.85, -1.3), (0.6, 1.0, -8.5), fov=50)
sc.tag(.3, "GO BACK IN", "1", BLUE, DOOR_KNOB, .3, .5, dock=3.0)
sc.tag(1.4, "CALL HER", "2", RED, (0.85, 1.2, -6.3), .7, .4, dock=3.0)

# 4 — losing: CALL HER
sc.pill(4.02, 17.9, "CALL HER", "2", RED)
sc.entity(4.0, "ep_phone", position=(0.75, 1.22, -6.2), rotationY=-HALF, anim="call")
sc.shot(4.02, (0.45, 1.36, -6.0), (0.47, 1.34, -6.05), (0.75, 1.22, -6.2), fov=30)
sc.sfx(4.5, "house_phone", .5)
sc.entity(7.8, "ep_phone_desk").entity(7.8, "ep_phone", False)
sc.shot(8.0, (1.4, 1.55, -6.95), (1.55, 1.55, -6.98), (8.4, .9, -4.3), fov=26)
sc.entity(11.9, "ep_teacher", position=(8.95, 0, -5.1), rotationY=PI, anim="hold", evil=SMUDGED).entity(11.9, "ep_phone_desk", False)
sc.shot(12.07, (8.95, 1.55, -6.0), (8.95, 1.55, -5.9), (8.95, 1.5, -5.1), fov=32, close=True, light=14)
sc.shot(14.17, (1.4, 1.55, -6.95), (1.55, 1.55, -6.98), (8.9, 1.2, -5.0), fov=28)
sc.entity(15.9, "ep_phone", position=(0.75, 1.22, -6.2), rotationY=-HALF, anim="dead")
sc.shot(16.0, (0.45, 1.36, -6.0), (0.47, 1.34, -6.05), (0.75, 1.22, -6.2), fov=30)
sc.fade(17.0, 1, .3).sfx(17.1, "house_light_cut", .5)

# 18 — rewind
sc.shot(17.9, (-1.2, 2.9, -1.0), (-1.15, 2.85, -1.3), (0.6, 1.0, -8.5), fov=50)
sc.consequence(16.35, 17.85, "Your call made her answer. She's marked present.")
sc.rewind(17.9, 1.9).sfx(17.95, "cassette_click", .6).sfx(18.1, "cassette_hiss", .4, duration=1.5)
sc.fade(17.95, 0, .15)
sc.entity(17.9, "ep_phone", False).entity(17.9, "ep_teacher", position=(0.0, 0, -16.0), rotationY=0, anim="hold", evil=SMUDGED)

# 20 — canon: GO BACK IN
sc.pill(20.0, 82.9, "GO BACK IN", "1", BLUE)
sc.shot(20.0, (0.7, 1.6, -5.6), (0.78, 1.58, -5.68), (1.2, 1.4, -6.4), fov=34)
sc.entity(21.6, "ep_handbell", False).entity(21.6, "ep_bell_hand", position=(1.15, 1.35, -6.4), rotationY=0)
sc.entity(21.6, "ep_teacher", False)
sc.shot(25.54, (4.6, 1.6, -7.7), (4.5, 1.6, -7.65), (2.0, 1.3, -7.0), fov=40)
sc.entity(25.7, "ep_door9b", rotationY=1.35).sfx(25.7, "house_door_creak", .6)
sc.entity(26.0, "ep_you", frm=OUTSIDE, position=DOORWAY, speed=1.6, anim="walk", expression="determined")
sc.entity(26.0, "ep_bell_hand", frm=(1.15, 1.35, -6.4), position=(2.3, 1.0, -7.2), speed=1.6)
# down the aisle to her; kneel
sc.shot(28.72, (4.0, 2.1, -8.0), (4.15, 2.05, -7.9), (8.0, .9, -5.0), fov=42)
sc.entity(28.8, "ep_you", frm=DOORWAY, position=(9.3, 0, -7.35), speed=3.0, anim="walk")
sc.entity(28.8, "ep_bell_hand", frm=(2.3, 1.0, -7.2), position=(9.3, 1.0, -7.3), speed=3.0)
sc.entity(31.3, "ep_you", frm=(9.3, 0, -7.35), position=(9.2, 0, -4.5), speed=2.2, anim="walk")
sc.entity(31.3, "ep_bell_hand", frm=(9.3, 1.0, -7.3), position=BELL_KNEEL, speed=2.2)
sc.entity(32.6, "ep_you", position=KNEEL, rotationY=-HALF, anim="sit", expression="worried")
sc.shot(33.05, (8.5, 1.12, -5.05), (8.5, 1.12, -4.95), CRUSH_FACE, fov=30, close=True)
sc.entity(33.2, "ep_crush", position=CRUSH_SEAT, rotationY=PI, anim="sit", expression="fear", headYaw=-.55)
# forty notes
sc.entity(36.2, "ep_desk_notes")
sc.shot(36.44, (4.3, 2.4, -8.15), (4.4, 2.35, -8.0), (6.0, .7, -3.0), fov=44)
sc.shot(41.0, (5.9, 1.12, -4.92), (5.9, 1.1, -4.86), (5.9, .75, -4.68), fov=34)
sc.shot(43.0, (4.6, 1.05, -6.0), (4.6, 1.03, -5.95), (4.6, .75, -5.78), fov=34)
sc.shot(44.0, (7.2, 1.05, -3.8), (7.2, 1.03, -3.75), (7.2, .75, -3.58), fov=34)
sc.shot(45.6, (7.75, 1.2, -1.95), (7.72, 1.18, -1.9), (7.2, .75, -1.4), fov=34, noaim=True)
# she walks in, sees the bell, opens the register
sc.entity(47.7, "ep_teacher", frm=(0.9, 0, -7.0), position=(2.6, 0, -7.4), speed=1.0, anim="walk", evil=SMUDGED)
sc.shot(48.0, (7.0, 1.4, -6.2), (6.9, 1.4, -6.25), (2.4, 1.4, -7.3), fov=36)
sc.entity(50.0, "ep_teacher", position=(2.6, 0, -7.4), rotationY=1.2, anim="idle", evil=SMUDGED)
sc.shot(50.5, (8.6, 1.15, -3.75), (8.62, 1.13, -3.8), BELL_KNEEL, fov=30)
sc.entity(52.0, "ep_teacher", position=TEACHER_DESK, rotationY=0, anim="hold", evil=SMUDGED)
sc.entity(52.0, "ep_register_hand", position=(3.95, 1.12, -7.72), rotationY=PI)
sc.shot(52.25, (4.2, 1.6, -6.3), (4.15, 1.58, -6.4), (3.95, 1.3, -7.9), fov=38)
sc.sfx(54.5, "house_paper", .6)
# the roll call again
sc.shot(56.5, (3.95, 1.55, -7.1), (3.95, 1.55, -7.15), (3.95, 1.52, -8.0), fov=32, close=True, light=14)
sc.shot(58.42, (4.3, 2.4, -8.15), (4.4, 2.35, -8.0), (6.0, .7, -3.0), fov=44)
sc.shot(60.22, (8.6, 2.3, -.5), (8.5, 2.25, -.8), (3.6, 1.0, -7.8), fov=42)
sc.shot(63.61, (4.25, 1.55, -7.2), (4.22, 1.52, -7.28), (3.95, 1.12, -7.72), fov=34)
sc.entity(67.2, "ep_crush", position=CRUSH_SEAT, rotationY=PI, anim="sit_mouth", expression="fear", headYaw=0)
sc.shot(67.38, (8.5, 1.12, -5.05), (8.5, 1.12, -4.97), CRUSH_FACE, fov=28, close=True)
sc.shot(70.78, (8.85, 1.3, -3.4), (8.87, 1.28, -3.45), (9.1, .95, -4.45), fov=32, close=True)
sc.shot(74.42, (8.6, 1.15, -3.75), (8.62, 1.13, -3.8), BELL_KNEEL, fov=28)
sc.shot(78.29, (3.95, 1.55, -7.1), (3.95, 1.55, -7.15), (3.95, 1.52, -8.0), fov=32, close=True, light=14)
sc.shot(80.86, (4.25, 1.55, -7.2), (4.22, 1.52, -7.28), (3.95, 1.12, -7.72), fov=32)
# choice
sc.shot(82.94, (4.3, 2.6, -8.15), (4.4, 2.55, -8.0), (7.6, .7, -4.2), fov=46)
sc.tag(83.5, "ANSWER FOR HER", "1", BLUE, YOU_KNEEL_FACE, .3, .5, dock=86.6)
sc.tag(85.1, "RING THE BELL", "2", RED, BELL_KNEEL, .7, .38, dock=86.6)
sc.shot(87.04, (8.85, 1.3, -3.4), (8.87, 1.28, -3.45), (9.1, .95, -4.45), fov=30, close=True)
sc.keep(87.0, "ep_you", expression="shock")
TEXTS["clock"] = ((1.79, 2.55, -9.6), .4, (-1, 0, 0))
fit_text_shots([x for _, x in sc.starts])
sc.write("ep11_school.json")
