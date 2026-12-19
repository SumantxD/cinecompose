# Slop and LLM failure modes in horror

Read before the line-edit pass. `check.py` scans narration and on-screen text for every pattern in the fenced block below. Edit the block to change the scan.

Sources: sam-paech/slop-forensics and EQ-Bench (phrases measured as over-represented in LLM fiction against human writing), NousResearch/autonovel, haowjy/creative-writing-skills. Horror's default phrases are exactly what models over-produce, so this genre needs the list most.

## Scanned phrases (regex, one per line, case-insensitive)
```
barely (above )?a whisper
took a deep breath
(couldn't|could not) help but
heart (pound|hammer|race|skipp)\w*
breath caught
(chill|shiver)s? (ran |run |runs |went )?(down|up) (your|his|her|my) spine
blood ran cold
air (was )?thick with
(growing |creeping )?sense of (unease|dread|foreboding)
door creak\w*( open)?
figure emerg\w* from the (shadows|darkness)
dimly[- ]lit
casting long shadows
fluorescent lights? flicker\w*
rain continued to fall
words hung in the air
eyes widen\w*
brow furrow\w*
a wave of \w+ washed over
a pang of
the weight of (the |your )?\w+
something akin to
almost imperceptibl\w*
time (seemed to )?(stop|stood still)
felt like an eternity
deafening silence
every fib(re|er) of
little did you know
you('re| are) (terrified|scared|afraid|frightened|horrified)
you feel (a |an )?(fear|dread|terror|panic|unease)
not \w+, not \w+, but
(^|[.!?] )(?!(?:One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)\b)[A-Z][a-z]+\. [A-Z][a-z]+\. [A-Z][a-z]+\.
\b(tapestry|testament|symphony|cacophony|ethereal|palpable|visceral|unspoken|eldritch|liminal)\b
```

## Structural tics (judge by eye; regex can't see them)
- **The Over-Explain** (autonovel's #1): showing it, then saying it. "Her feet face backward. Something is very wrong." Cut the second sentence. Critical moments get **zero** tell.
- **"Not X, but Y." / "It wasn't X. It was Y."** Once per script at most.
- **Triads.** Two beats harder than three. "No crickets. No dogs. Just the rain." is allowed once, as a deliberate rhythm, not as a habit.
- **Repeated negative assertions** ("You do not look back.") at most once.
- **"The way X did Y" similes.** At most one.
- **Pull-quote closers.** If the last line sounds like a tagline, rewrite it as an image.
- **Em dashes** in captions. Use a full stop or an ellipsis.
- **Uniform line length.** Three lines of the same length in a row: break one.

## Tells horror readers name (r/NoSleepOOC 1sdvsgu, "how do you spot AI stories")
- "Not X, not Y, but Z." · strings of one-word fragments ("Slow. Patient. Waiting.") · empty similes · every paragraph ending on a heavy metaphor · reads like a summary of a story, not the story · a grandparent's cryptic line that never pays off · stock names (Sarah, Elara).

## Clichés readers are tired of (r/writing, r/horrorlit)
Abandoned asylums · the head tilt · creepy kids speaking in riddles · not calling the police with no reason given · gore standing in for fear · "the narrator was the ghost all along". Use one only if the script earns it with a specific, local twist.

## Keep these (unlike essay anti-slop skills)
Popular anti-slop skills (stop-slop, humanizer) target essays. Their bans on fragments, passive voice and objects acting on their own would wreck dread. Keep:
- **Fragments.** "Then your name."
- **Passive menace.** "The door has been opened."
- **Inanimate agency.** "The road remembers." "The board flips."

## LLM failure modes that kill horror specifically
- **Resolving tension early.** Training penalises unresolved tension, so models explain, reassure or close the loop. A cliffhanger must end *open*. No reassuring last line.
- **The stability trap.** Models favour stability: no irreversible loss, no real darkness, everything revealed. Countermeasures: bad things stay bad, choices are irreversible, information is withheld, the entity is still there at the end (double ending).
- **Over-elaborating scope.** Asked for 90 s, models write three minutes. Count event grains (SKILL.md) before writing.
- **Labelling emotions.** A stock gesture ("your hands tremble") is a label by another route. Use an observed fact instead.
- **Collapsing ambiguity.** Don't decide for the viewer what the voice was.
- **Knowledge leak.** Write from inside "your" knowledge. The narrator may know more but must not say it. The picture says it.

## Review method
Don't score 1–10; LLM scores bunch into a two-point band. Instead:
- **Grade each line** STRONG / FINE / WEAK / CUT, and cut every CUT.
- **Reader-sim:** read it as a 19-year-old scrolling Reels with the sound off. Where did you lean in? Where would you swipe?
- **EQ-Bench negative criteria** as the last pass: unearned transformation, incongruent positive ending, overwrought, purple, tell-don't-show, weak dialogue, meandering, unsurprising.
