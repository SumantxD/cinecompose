// After the Last Bell — Roll Call
VAR ending = ""
VAR chose_whistle = false
-> roll_01

=== roll_01 ===
-> rc01_main

=== rc01_main ===
Imagine your ball rolls under a door after school. # scene: rc01_main # at:0 # hold:3 # vo: rc01_01 # locked #exact
Somebody rolls it back. # at:3 # hold:1.542 # vo: rc01_02 # locked #exact
You look up. There's a padlock. On your side. # at:4.542 # hold:2.75 # vo: rc01_03 # locked #exact
Fingers poke through the vent. Two quick taps. One slow. You know that knock. # at:7.292 # hold:4.792 # vo: rc01_04 # locked #exact
Kabir. That's how he asks for answers in maths. “Mate. Open up.” # at:12.083 # hold:6 # vo: rc01_05 # locked #exact
You pull. No give. “Where's Coach?” “Gone. I fell getting the bats. I can't stand up.” # at:18.083 # hold:6.792 # vo: rc01_06 # locked #exact
You can see the street through the school gate. You'd fit between those bars. Kabir wouldn't. # at:24.875 # hold:6.458 # vo: rc01_07 # locked #exact
A sticker above the lock. SPARE KEY IN SCHOOL OFFICE. Across the court, one square of light. # at:31.333 # hold:5.292 # vo: rc01_08 # locked #exact
“I'll be right back.” He catches your cuff. “Look under the bench.” # at:36.625 # hold:4.667 # vo: rc01_09 # locked #exact
Black shoes. A blue sash. The school prefect. You nearly wave. Then you see his eyes. # at:41.292 # hold:5.25 # vo: rc01_10 # locked #exact
Shut. Both of them. Your shoe catches the ball. It rolls off the step. # at:46.542 # hold:5.458 # vo: rc01_11 # locked #exact
One bounce. His head snaps round. Two. His shoe comes down on the ball. # at:52 # hold:4.708 # vo: rc01_12 # locked #exact
He puts a finger to his lips. “Shh.” He's facing you now. His eyes are still shut. # at:56.708 # hold:5.958 # vo: rc01_13 # locked #exact
Kabir shifts against the door. The padlock swings. You catch it. One little tick against your nail. # at:62.667 # hold:6.208 # vo: rc01_14 # locked #exact
Shoes stop beside the doorframe. You see his ear first. He's listening for a second tick. # at:68.875 # hold:6 # vo: rc01_15 # locked #exact
Kabir steadies the lock through the vent. You slip your hand free. There's the office light. # at:74.875 # hold:5.417 # vo: rc01_16 # locked #exact
The hall is bright. You can see every step. But there's a brass bell over the door. Could you catch it? # at:80.292 # hold:6.083 # vo: rc01_17 # locked #exact
The dark court has no bell. You put one foot out. A loose ball touches your shoe. # at:86.375 # hold:6.5 # vo: rc01_18 # locked #exact
The prefect lifts his foot. Kabir whispers, “Go.” The hall or the court? What do you do? # at:92.875 # hold:5.5 # vo: rc01_19 # locked #exact
* [Take the hall] -> roll_02
* [Cross the court] -> rc02_main

=== roll_02 ===
-> rc02_alternate

=== rc02_alternate ===
Your friend is locked in the sports room. To get his key, did you take the hall or cross the court? # scene: rc02_alternate # at:0 # hold:8.542 # vo: rc02_01 # locked #exact
Take the hall. You slip one hand round the bell. The door opens without a sound. # at:8.542 # hold:6.75 # vo: rc02_02 # locked #exact
Then the little metal tongue falls out into your palm. You catch it. The door swings shut behind you. # at:15.292 # hold:7.833 # vo: rc02_03 # locked #exact
The empty bell hits the glass. One little tink. The prefect opens the door again. His eyes are still shut. His hand finds yours. # at:23.125 # hold:9.625 # vo: rc02_04 # locked #exact
-> rc02_rewind

=== rc02_rewind ===
Let's rewind. # scene: rc02_rewind # at:0 # hold:2 # vo: rc02_05 # locked #exact
-> rc02_main

=== rc02_main ===
Cross the games court instead. Your friend Kabir needs the office key. You can see the office straight ahead. # scene: rc02_main # at:0 # hold:7.792 # vo: rc02_06 # locked #exact
In daylight you run this way every lunch break. Tonight you feel for the white line with the toe of your shoe. # at:7.792 # hold:8.875 # vo: rc02_07 # locked #exact
Halfway across you stop. A pair of shoes is sticking out from under the net. The prefect is standing perfectly still. # at:16.667 # hold:8.542 # vo: rc02_08 # locked #exact
You get down low. Your phone slips from your blazer pocket, skids across the floor and stops under a bench. # at:25.208 # hold:8.167 # vo: rc02_09 # locked #exact
The screen lights up. DAD CALLING. Then it starts to ring. # at:33.375 # hold:4.917 # vo: rc02_10 # locked #exact
The prefect turns away from you. He kneels beside the bench with one ear against the wood. # at:38.292 # hold:7.083 # vo: rc02_11 # locked #exact
Dad's the only person who knows you're still at school. If you can answer, he can get help for Kabir. # at:45.375 # hold:8.167 # vo: rc02_12 # locked #exact
Your fingers would fit under from this side. On the other side, the prefect's fingers are creeping in too. # at:53.542 # hold:7.792 # vo: rc02_13 # locked #exact
The office door is clear. You could leave the phone ringing and get that key. Its screen has started going dim. # at:61.333 # hold:8.542 # vo: rc02_14 # locked #exact
Dad will hang up in a second. Do you reach under the bench or go? # at:69.875 # hold:6.375 # vo: rc02_15 # locked #exact
* [Leave it ringing] -> rc03_main
* [Grab the phone] -> roll_03

=== roll_03 ===
-> rc03_alternate

=== rc03_alternate ===
Your dad's calling. Your phone is under a bench beside a prefect who follows sound. Did you grab it or leave it? # scene: rc03_alternate # at:0 # hold:8.708 # vo: rc03_01 # locked #exact
Grab it. You get your thumb on the screen just in time. The ringing stops. The hand on the other side goes still. # at:8.708 # hold:9.042 # vo: rc03_02 # locked #exact
Dad answers before you can turn the volume down. “Vihaan? Where are you?” His voice comes out loud and clear. # at:17.75 # hold:8 # vo: rc03_03 # locked #exact
A blue sleeve slides under the bench. The prefect puts the phone against your cheek. Dad hears the bench tip over. # at:25.75 # hold:8.333 # vo: rc03_04 # locked #exact
-> rc03_rewind

=== rc03_rewind ===
Let's rewind. # scene: rc03_rewind # at:0 # hold:2 # vo: rc03_05 # locked #exact
-> rc03_main

=== rc03_main ===
Leave the phone. While the prefect listens to it, you slip into the school office. Somewhere in here is the key to Kabir's door. # scene: rc03_main # at:0 # hold:9.375 # vo: rc03_06 # locked #exact
There. On a hook above the desk. A silver key on the red ribbon your team won at sports day. # at:9.375 # hold:8 # vo: rc03_07 # locked #exact
You remember Kabir tying it on. He's the one who kept losing the key. # at:17.375 # hold:5.875 # vo: rc03_08 # locked #exact
You stand on tiptoe. Your fingers brush the ribbon. The key is just out of reach. # at:23.25 # hold:6.583 # vo: rc03_09 # locked #exact
Outside, your phone stops ringing. The prefect begins opening doors. One. Then the next. # at:29.833 # hold:5.875 # vo: rc03_10 # locked #exact
Directly under the key is a metal tray. You pull a corner of your blazer over it. The cloth won't cover the whole thing. # at:35.708 # hold:9.375 # vo: rc03_11 # locked #exact
There's also a wooden chair. You press down on the seat with both hands. One leg gives a little squeak. # at:45.083 # hold:8 # vo: rc03_12 # locked #exact
Kabir knocks from across the court. Two quick. One slow. A door opens much closer this time. # at:53.083 # hold:6.917 # vo: rc03_13 # locked #exact
You could pull the ribbon and try to catch the key. Or climb the chair and lift it off the hook. # at:60 # hold:8.333 # vo: rc03_14 # locked #exact
The handle of the office door starts to turn. What do you trust to stay quiet? # at:68.333 # hold:6.583 # vo: rc03_15 # locked #exact
* [Pull the ribbon] -> roll_04
* [Climb the chair] -> rc04_main

=== roll_04 ===
-> rc04_alternate

=== rc04_alternate ===
Your best friend is locked in the gym. His key hangs over a metal tray. Did you pull the ribbon or climb the chair? # scene: rc04_alternate # at:0 # hold:8.792 # vo: rc04_01 # locked #exact
Pull the ribbon. It comes away in your fist. For a second you think you caught the key as well. # at:8.792 # hold:7.5 # vo: rc04_02 # locked #exact
Then it hits the bare corner of the tray. It spins round and round. You put your hand down to stop it. # at:16.292 # hold:8.125 # vo: rc04_03 # locked #exact
Another hand lands on top of yours. On the other side of the wall Kabir knocks again. You can't knock back. # at:24.417 # hold:7.792 # vo: rc04_04 # locked #exact
-> rc04_rewind

=== rc04_rewind ===
Let's rewind. # scene: rc04_rewind # at:0 # hold:2 # vo: rc04_05 # locked #exact
-> rc04_main

=== rc04_main ===
Climb the chair. Put your heel over the short leg so it can't rock. This time it holds. # scene: rc04_main # at:0 # hold:6.833 # vo: rc04_06 # locked #exact
You lift the sports room key off its hook. Wrap the ribbon round it so it won't knock against anything. # at:6.833 # hold:7.5 # vo: rc04_07 # locked #exact
Back across the court. One turn of the key and the padlock comes away in your hand. “Told you I'd come back.” # at:14.333 # hold:8.125 # vo: rc04_08 # locked #exact
Kabir's on the floor. He tries a joke about missing cricket tomorrow. Then he tries to stand and has to sit straight back down. # at:22.458 # hold:8.792 # vo: rc04_09 # locked #exact
His right ankle has swollen over his shoe. He's still wearing the little team whistle on its red cord. # at:31.25 # hold:7.167 # vo: rc04_10 # locked #exact
“Coach said I could keep it.” You tuck it under his shirt so it won't hit the door. # at:38.417 # hold:6.833 # vo: rc04_11 # locked #exact
The gate's across the yard. You could carry him on your back. You did it when your team won the cup. That day he could bend both legs. # at:45.25 # hold:10.125 # vo: rc04_12 # locked #exact
Or take the ball trolley. It's wide enough to sit in. You push it one turn. Three wheels are quiet. The fourth squeaks. # at:55.375 # hold:8.458 # vo: rc04_13 # locked #exact
At the office the prefect comes out holding your phone. He puts it against his ear like he's waiting for Dad to call again. # at:63.833 # hold:8.792 # vo: rc04_14 # locked #exact
Kabir holds his arms up. “Your back or the trolley. Pick one before he gets here.” # at:72.625 # hold:6.167 # vo: rc04_15 # locked #exact
* [Take the trolley] -> rc05_main
* [Carry Kabir] -> roll_05

=== roll_05 ===
-> rc05_alternate

=== rc05_alternate ===
Kabir can't walk. A prefect who hunts by sound is coming to the gym. Did you carry your friend or take the trolley? # scene: rc05_alternate # at:0 # hold:8.958 # vo: rc05_01 # locked #exact
Carry him. He gets his arms round your neck and you make it all the way to the door. # at:8.958 # hold:7.542 # vo: rc05_02 # locked #exact
His good shoe clears the frame. His bad ankle catches it. A little cry slips out before he can bite his sleeve. # at:16.5 # hold:8.583 # vo: rc05_03 # locked #exact
The prefect walks straight toward the sound. You try to turn with Kabir on your back. The doorway is only wide enough for one. # at:25.083 # hold:9.292 # vo: rc05_04 # locked #exact
-> rc05_rewind

=== rc05_rewind ===
Let's rewind. # scene: rc05_rewind # at:0 # hold:2 # vo: rc05_05 # locked #exact
-> rc05_main

=== rc05_main ===
Take the trolley. Kabir sits where the footballs go, with his bad foot stretched out in front of him. # scene: rc05_main # at:0 # hold:7.542 # vo: rc05_06 # locked #exact
That squeaky wheel has a pebble jammed against it. You pick it out. Kabir gives the wheel a spin. Quiet. # at:7.542 # hold:7.875 # vo: rc05_07 # locked #exact
You roll him outside. There's the front gate. Beyond it a car flashes its headlights twice. Dad. # at:15.417 # hold:6.833 # vo: rc05_08 # locked #exact
He sees your face between the bars. He stops halfway through calling your name when he sees you put a finger to your lips. # at:22.25 # hold:9.292 # vo: rc05_09 # locked #exact
Dad pulls on the chain. The gap opens as wide as your shoulders. You could get out if you turned sideways. # at:31.542 # hold:8.25 # vo: rc05_10 # locked #exact
Kabir might fit too, but you'd have to take him off the trolley and turn that ankle to get his shoe through. # at:39.792 # hold:8.583 # vo: rc05_11 # locked #exact
Kabir points along the wall. The old school bus has stopped halfway out of the bus bay. Its back door is in the yard. # at:48.375 # hold:9.292 # vo: rc05_12 # locked #exact
Its front door is out on the street. You can see the yellow step on the far side of the fence. # at:57.667 # hold:8.25 # vo: rc05_13 # locked #exact
Dad has both hands on the chain. The gap is as wide as he can make it. # at:65.917 # hold:6.833 # vo: rc05_14 # locked #exact
Take Kabir through here, one shoulder at a time? Or wheel him to the bus and find a way through? # at:72.75 # hold:7.875 # vo: rc05_15 # locked #exact
* [Use the bus] -> rc06_main
* [Try the gap] -> roll_06

=== roll_06 ===
-> rc06_alternate

=== rc06_alternate ===
Your friend has a bad ankle. Dad is outside your locked school. Did you squeeze through the gate or try the bus? # scene: rc06_alternate # at:0 # hold:8.708 # vo: rc06_01 # locked #exact
Try the gap. Dad holds it open. You slip one shoulder through, then the other. You're out. Now it's Kabir's turn. # at:8.708 # hold:8.333 # vo: rc06_02 # locked #exact
His jacket fits. His bad shoe doesn't. Dad has to let the chain out a little to get his foot free. # at:17.042 # hold:8.333 # vo: rc06_03 # locked #exact
The loose end rattles against the bars. Kabir looks back into the yard. The prefect has one hand on his trolley. # at:25.375 # hold:8.333 # vo: rc06_04 # locked #exact
-> rc06_rewind

=== rc06_rewind ===
Let's rewind. # scene: rc06_rewind # at:0 # hold:2 # vo: rc06_05 # locked #exact
-> rc06_main

=== rc06_main ===
Try the bus. You wheel Kabir up to its back door. If you can get inside, the aisle runs straight out to Dad. # scene: rc06_main # at:0 # hold:9.042 # vo: rc06_06 # locked #exact
The back door won't budge. Above the window there's a red handle marked EMERGENCY RELEASE. # at:9.042 # hold:6.25 # vo: rc06_07 # locked #exact
The small print says the handle sounds an alarm. With Kabir on wheels, you might make it down the aisle before the prefect gets here. # at:15.292 # hold:9.75 # vo: rc06_08 # locked #exact
“Wait,” says Kabir. A little circle of fog has appeared low on the inside of the glass. Somebody's breathing there. # at:25.042 # hold:8 # vo: rc06_09 # locked #exact
A finger draws a line in the fog. Then another across it. A game of noughts and crosses. # at:33.042 # hold:7.292 # vo: rc06_10 # locked #exact
You draw a circle on your side. The finger draws an X. Whoever's in there is awake. # at:40.333 # hold:6.958 # vo: rc06_11 # locked #exact
Across the yard the blue prefect has stopped under a lamp. He's turning his head from one side to the other, listening. # at:47.292 # hold:8.708 # vo: rc06_12 # locked #exact
You need the person inside to look up and see the latch. A tap on the glass might do it. The prefect might hear it too. # at:56 # hold:10.125 # vo: rc06_13 # locked #exact
The red handle will open the door for certain. The finger in the fog is waiting for your next move. # at:66.125 # hold:8 # vo: rc06_14 # locked #exact
Kabir whispers, “Please don't leave me on this side.” Handle or glass? # at:74.125 # hold:5.167 # vo: rc06_15 # locked #exact
* [Pull the handle] -> roll_07
* [Tap the glass] -> rc07_main

=== roll_07 ===
-> rc07_alternate

=== rc07_alternate ===
You're trying to get your injured friend out through a school bus. Did you pull the red handle or tap on the glass? # scene: rc07_alternate # at:0 # hold:8.708 # vo: rc07_01 # locked #exact
Pull the handle. The door opens wide enough for the trolley. Then a bell starts right over your head. # at:8.708 # hold:7.333 # vo: rc07_02 # locked #exact
You get the front wheels over the step. The back wheels catch. You bend down to lift them over. # at:16.042 # hold:7.333 # vo: rc07_03 # locked #exact
A blue sleeve reaches past your shoulder and switches off the bell. For a second you wish it were still ringing. # at:23.375 # hold:8 # vo: rc07_04 # locked #exact
-> rc07_rewind

=== rc07_rewind ===
Let's rewind. # scene: rc07_rewind # at:0 # hold:2 # vo: rc07_05 # locked #exact
-> rc07_main

=== rc07_main ===
Tap the glass instead. Two quick knocks and a slow one. A small girl pops up and turns the latch with both hands. # scene: rc07_main # at:0 # hold:8.708 # vo: rc07_06 # locked #exact
Between the three of you, you lift Kabir and his trolley over the low step. The girl shuts the door behind you. # at:8.708 # hold:8.375 # vo: rc07_07 # locked #exact
She's been hiding in row three since dance practice. She's carrying her shoes. Little bells are stitched round each ankle strap. # at:17.083 # hold:8 # vo: rc07_08 # locked #exact
From inside the bus you can see the whole way out. Five rows of seats, the front steps, then your dad on the pavement. # at:25.083 # hold:9.042 # vo: rc07_09 # locked #exact
You try the front door. The lower corner has bent against the kerb. It opens the width of your hand and sticks. # at:34.125 # hold:8.375 # vo: rc07_10 # locked #exact
Dad can see you through the windscreen. He can't see which corner is stuck. He keeps pulling on the middle. # at:42.5 # hold:7.667 # vo: rc07_11 # locked #exact
The side window above row three slides open. The girl puts her shoulders through. She's small enough to get out onto the street. # at:50.167 # hold:8.708 # vo: rc07_12 # locked #exact
But she'd have to drop her dance shoes first. Dad is looking at the front door. He might miss them. # at:58.875 # hold:7.667 # vo: rc07_13 # locked #exact
Kabir says if you both lean on the front door, it ought to move. It makes an ugly scrape when you try. # at:66.542 # hold:8.375 # vo: rc07_14 # locked #exact
The girl waits with one leg on the seat. Force the front door together, or send her through the window to show Dad where to lift? # at:74.917 # hold:9.708 # vo: rc07_15 # locked #exact
* [Open front door] -> roll_08
* [Send her out] -> rc08_main

=== roll_08 ===
-> rc08_alternate

=== rc08_alternate ===
You're on a school bus with a hurt friend and a little girl. The front door is jammed. Do you force it or send her out? # scene: rc08_alternate # at:0 # hold:9.625 # vo: rc08_01 # locked #exact
Force the door. You lean on the top. Kabir pushes low with his good foot. It opens another inch. # at:9.625 # hold:7.25 # vo: rc08_02 # locked #exact
Metal scrapes along the kerb. Somewhere behind row five you hear the same scrape back. The back door has opened. # at:16.875 # hold:7.583 # vo: rc08_03 # locked #exact
In the mirror above the driver, a blue sash moves up the aisle. Dad is still pulling from the wrong side. # at:24.458 # hold:7.917 # vo: rc08_04 # locked #exact
-> rc08_rewind

=== rc08_rewind ===
Let's rewind. # scene: rc08_rewind # at:0 # hold:2 # vo: rc08_05 # locked #exact
-> rc08_main

=== rc08_main ===
Send the girl through the window. She loops her shoes round one wrist. With her other hand she taps on the glass. Dad looks up. # scene: rc08_main # at:0 # hold:9.292 # vo: rc08_06 # locked #exact
Dad catches both her shoes. Then he catches her. She marches straight to the bent corner and points at it with one bare toe. # at:9.292 # hold:8.958 # vo: rc08_07 # locked #exact
Kabir laughs into his sleeve. “Wish she was on our team.” For the first time you think you might really get home. # at:18.25 # hold:8.25 # vo: rc08_08 # locked #exact
Dad lifts the bottom corner. The front door swings clear. The pavement is right there, three steps down. # at:26.5 # hold:6.917 # vo: rc08_09 # locked #exact
You push Kabir forward. One wheel sinks into the gap between two seats. You pull. It digs in harder. # at:33.417 # hold:7.25 # vo: rc08_10 # locked #exact
The broken floor trim has hooked the axle. You can rock the trolley free, but the loose strip keeps banging the metal frame. # at:40.667 # hold:8.583 # vo: rc08_11 # locked #exact
Or leave it. Kabir can stand on his good foot if you take his weight. He looks at those three steps. # at:49.25 # hold:7.917 # vo: rc08_12 # locked #exact
In the rear window a face cuts off the light. The prefect's ear is flat against the glass. # at:57.167 # hold:6.917 # vo: rc08_13 # locked #exact
Kabir takes his team whistle out from under his shirt. “If he gets in, he can only follow one sound at a time.” # at:64.083 # hold:8.583 # vo: rc08_14 # locked #exact
Kabir tests his good foot. The trolley tips. From the back of the bus comes a soft knock. Do you free the wheel or help him walk? # at:72.667 # hold:9.958 # vo: rc08_15 # locked #exact
* [Leave the trolley] -> rc09_main
* [Keep the trolley] -> roll_09

=== roll_09 ===
-> rc09_alternate

=== rc09_alternate ===
Kabir's trolley is stuck on a school bus. Your dad is holding the exit open. Do you free the wheel or help him walk? # scene: rc09_alternate # at:0 # hold:8.75 # vo: rc09_01 # locked #exact
Keep the trolley. You rock it once. Twice. The axle comes free. Then the loose strip hits the floor. # at:8.75 # hold:7.083 # vo: rc09_02 # locked #exact
The prefect climbs aboard at the back. Kabir takes the brake off. This time all four wheels roll perfectly. # at:15.833 # hold:7.083 # vo: rc09_03 # locked #exact
Dad has to let the door go to catch the trolley. The door sticks shut again. In the glass behind Kabir you see a blue sleeve reach for the brake. # at:22.917 # hold:10.708 # vo: rc09_04 # locked #exact
-> rc09_rewind

=== rc09_rewind ===
Let's rewind. # scene: rc09_rewind # at:0 # hold:2 # vo: rc09_05 # locked #exact
-> rc09_main

=== rc09_main ===
Leave the trolley. Kabir puts his arm round your neck. You count under your breath. On three he stands on his good foot. # scene: rc09_main # at:0 # hold:8.417 # vo: rc09_06 # locked #exact
One step. Rest. One more. When he needs to stop he squeezes your wrist. You don't have to say a word. # at:8.417 # hold:7.75 # vo: rc09_07 # locked #exact
Your dad is holding the front door off the kerb. The little girl is outside with him, hugging her dance shoes. # at:16.167 # hold:7.75 # vo: rc09_08 # locked #exact
At the back, the other door folds open. The prefect is on the bus. He stops beside the empty trolley. # at:23.917 # hold:7.417 # vo: rc09_09 # locked #exact
One wheel is still turning. He puts his hand on it. The bus goes quiet enough to hear Dad breathing. # at:31.333 # hold:7.417 # vo: rc09_10 # locked #exact
Kabir presses his whistle into your palm. The back door is open behind the prefect. The school gate is only a short run from there. # at:38.75 # hold:9.042 # vo: rc09_11 # locked #exact
The gap between the gateposts is still open. You know your shoulders fit. You'll have to turn sideways and leave your bag. # at:47.792 # hold:8.083 # vo: rc09_12 # locked #exact
Blow the whistle by the back door and he'll follow you into the yard. Dad can take Kabir out the front. You'll have to reach the gap alone. # at:55.875 # hold:10.042 # vo: rc09_13 # locked #exact
Or stay here and take the door from Dad. He can use both hands to catch Kabir. Then it's your turn. # at:65.917 # hold:7.75 # vo: rc09_14 # locked #exact
The bottom of that door still scrapes. The prefect is three seats away. The whistle fits between your teeth. Which way do you get your friend home? # at:73.667 # hold:9.708 # vo: rc09_15 # locked #exact
* [Blow the whistle]
  ~ chose_whistle = true
  -> roll_10
* [Hold the door] -> rc10_main

=== roll_10 ===
-> rc10_alternate

=== rc10_alternate ===
Your best friend can barely walk. The prefect is coming down the bus aisle. Did you blow the whistle or hold the door? # scene: rc10_alternate # at:0 # hold:8.042 # vo: rc10_01 # locked #exact
Blow the whistle. You take your shoes off and slip past the prefect while he's listening to the wheel. At the back door you blow one long note. # at:8.042 # hold:9.583 # vo: rc10_02 # locked #exact
The prefect turns so fast his sash catches on a seat. It tears loose. You blow again. He follows you across the yard. # at:17.625 # hold:8.042 # vo: rc10_03 # locked #exact
At the gate you let the whistle fall behind you. He drops to his knees to find it. You drop your bag, turn sideways and squeeze through. # at:25.667 # hold:9.292 # vo: rc10_04 # locked #exact
Dad already has Kabir on the pavement. Your friend's shaking so hard his teeth knock. For a while all three of you sit there on the kerb. # at:34.958 # hold:9.292 # vo: rc10_05 # locked #exact
Inside the fence, the prefect finds the whistle. One long blast. From now on that sound will always mean this night to you. # at:44.25 # hold:8.042 # vo: rc10_06 # locked #exact
{chose_whistle:
  ~ ending = "the_whistle"
  -> END
}
-> rc10_rewind

=== rc10_rewind ===
Let's rewind. # scene: rc10_rewind # at:0 # hold:2 # vo: rc10_07 # locked #exact
-> rc10_main

=== rc10_main ===
Hold the door. You set your schoolbag under the bent corner and take the weight from Dad. He opens both arms. # scene: rc10_main # at:0 # hold:7.417 # vo: rc10_08 # locked #exact
Kabir lowers his good foot. The step creaks. The blue prefect turns toward the front of the bus. # at:7.417 # hold:6.458 # vo: rc10_09 # locked #exact
Outside, the little girl sees him turn. She shakes both her dance shoes beside the rear wheel. The bells sound like a hundred tiny keys. # at:13.875 # hold:8.667 # vo: rc10_10 # locked #exact
The prefect rushes to the back. Dad catches Kabir. You jump after him. Your bag stays under the door. # at:22.542 # hold:6.792 # vo: rc10_11 # locked #exact
On the kerb Dad takes off Kabir's shoe and calls his mum. The girl puts her dance shoes back on. This time nobody asks her to be quiet. # at:29.333 # hold:9.583 # vo: rc10_12 # locked #exact
Kabir opens his fist. His team whistle. He offers it to her. “You were louder than me anyway.” # at:38.917 # hold:6.458 # vo: rc10_13 # locked #exact
On Monday you get to school early. Kabir is already at his desk with his foot on a chair. Your schoolbag is on yours. # at:45.375 # hold:8.333 # vo: rc10_14 # locked #exact
There's a strip of blue cloth tied round one strap. You and Kabir look at it. He reaches over and unpicks the knot. # at:53.708 # hold:8.042 # vo: rc10_15 # locked #exact
Two quick taps on your desk and a slow one. You tap him back. Outside the window the little girl goes running past, bells and all. # at:61.75 # hold:8.958 # vo: rc10_16 # locked #exact
~ ending = "the_door"
-> END

