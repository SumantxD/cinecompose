// THE HOUSE THAT CHOOSES — Episode 1: THE HOUSE IN THE RAIN
// Separate English series. Canon: docs/house/story.md. Not KAALI RAAT.
VAR next_episode = ""
VAR ending = ""

-> arrival

=== arrival ===
You are driving alone on a lonely forest road. # scene: house_arrival # at:0.80 # hold:4.00 # vo: house_001 #exact
At midnight, your engine dies. # at:5.20 # hold:3.10 # vo: house_002 #exact
You try to start it again. Nothing happens. # at:8.80 # hold:3.46 # vo: house_003 #exact
Your phone has no network. # at:12.60 # hold:2.80 # vo: house_004 #exact
You step outside. There is only rain, and a dark forest. # at:15.80 # hold:5.21 # vo: house_005 #exact
At a nearby house, a woman waves to you. Two children stand beside her. # at: 19.4 # hold: 2.6 #exact
MOTHER: Come inside. It is not safe outside. # at:22.10 # hold:2.60 # vo: house_007 #exact
You slowly walk towards the house. # at: 24.8 # hold: 0.9 #exact
-> warning

=== warning ===
The little girl is crying. The little boy is smiling. Neither of them moves. # scene: house_warning # at: 0.8 # hold: 4.2 #exact
MOTHER: Don't worry. They are always like this with strangers. # at:5.50 # hold:3.90 # vo: house_010 #exact
The girl looks directly into your eyes. # at:10.30 # hold:3.61 # vo: house_011 #exact
GIRL: Don't enter. # at: 14.1 # hold: 2.3 # mime: house_033 #exact
You stop walking. # at:17.40 # hold:2.06 # vo: house_012 #exact
* [Ignore the girl and enter the house # dir: ahead] -> trap
* [Listen to the girl and refuse to enter # dir: behind] -> refuse

=== trap ===
The little girl is just scared, you tell yourself. You enter the house. # scene: house_trap # at: 0.5 # hold: 3.8 #exact
The mother smiles and closes the door. # at:4.70 # hold:3.44 # vo: house_014 #exact
The lights go out. The little boy starts laughing. # at: 8.1 # hold: 2.6 #exact
You turn around. She is right behind you. Her eyes are completely black. # at:11.40 # hold:5.51 # vo: house_016 #exact
MOTHER: I told you to come inside. I never said you could leave. # at:16.89 # hold:4.05 # vo: house_017 #exact
Hands rise through the floor and seize your legs. The floor pulls you down. # at:20.92 # hold:4.58 # vo: house_018 #exact
The house has chosen you. # dead -> END

=== refuse ===
You step backwards. The mother's smile disappears. # scene: house_refuse # at: 0.5 # hold: 3.4 #exact
MOTHER: GET INSIDE! NOW! # at:4.30 # hold:2.50 # vo: house_020 #exact
The girl runs towards you and throws a small piece of paper. # at: 7.7 # hold: 3.5 #exact
GIRL: RUN! AND DON'T LOOK BACK! # at:12.00 # hold:2.60 # vo: house_022 #exact
You start running towards your car. # at: 15.5 # hold: 2.4 #exact
BOY: Wait! You need to know something! # at:18.50 # hold:2.50 # vo: house_024 #exact
You stop, even though she told you not to look back. # at: 21.6 # hold: 2.3 #exact
Slowly, you turn around. # at: 24.2 # hold: 0.7 #exact
-> reveal

=== reveal ===
The boy is outside the house, holding a photograph. # scene: house_reveal # at:0.40 # hold:4.41 # vo: house_027 #exact
You are in the photograph. Inside this same house. The colours are twenty years old. # at:4.79 # hold:6.30 # vo: house_028 #exact
BOY: Welcome back. # at:11.07 # hold:1.20 # vo: house_029 #exact
-> cliffhanger

=== cliffhanger ===
There are four people in the photograph. The mother. The girl. The boy. And you. # scene: house_cliffhanger # at:0.40 # hold:9.77 # vo: house_030 #exact
On the back, six words are waiting. # at:10.15 # hold:3.67 # vo: house_031 #exact
INSCRIPTION: ONE OF THEM IS NOT ALIVE. # at: 7.8 # hold: 1.6 #exact
-> next_choice

=== next_choice ===
The house is waiting for your answer. Episode 2 will remember it. # scene: house_decision # at: 0.5 # hold: 3.5 #exact
* [Run away with the photograph] -> next_run
* [Go inside and ask about the fourth person] -> next_return

=== next_run ===
~ next_episode = "run_with_photograph"
~ ending = "flee_with_photograph"
Your choice is saved for Episode 2. # scene: house_episode_end #exact
-> END

=== next_return ===
~ next_episode = "return_to_mother"
~ ending = "return_to_mother"
Your choice is saved for Episode 2. # scene: house_episode_end #exact
-> END
