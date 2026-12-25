# The Dictator's fight (the user, 2026-12-24)

The user's asks: a levitation phase with intermittent lightning; a pause on one knee after repeated
hits; a way to escape when he hunts you (he walked at you and struck without a pause: a sure
death); a DOOM-like stun with a brutal execution before each next phase; one health bar a phase,
each emptied; varied patterns, for the fight was long and repetitive. The rest, and every number,
is the main session's proposal, tuned by bot matches then by the user's play. The arena is in
[PALACE.md](PALACE.md), the bots in [BOTS.md](BOTS.md), the code in `src/shared/boss/`,
`src/shared/room/boss.ts` and `src/shared/bot/boss/`.

## The shape

`PHASE` THRONE (three guard waves, as before) > SABER > STORM > BUNKER. The last three have a bar each
(`BARS`, 360 / 250 / 230 health, against 1,760 for one bar before): the fight aims at 4
to 6 minutes, waves included.

An empty bar never changes the phase by itself: he falls **BROKEN** (`ACT`), on his knees, stunned,
taking no damage, for 7 s. His body's health is set to `GLORY_HP`, so the game's own glory kill (its
flash, its prompt, E, its prediction) takes him with no new rule; the xeno's bite, which takes anyone healthy, takes him only then. The execution does not kill him
before the last bar: it throws him down, gives its author full health and ammunition, and starts the
next bar at 85 %. Nobody came: he rises alone with his next bar whole. Either way he **RISE**s (2 s,
untouchable; 4 s to his bunker, a leap over the hall and down its hatch), a shock wave throwing back whoever stands within 5 m (a stumble, no damage), and goes
to his next phase. From THRONE to SABER he comes down with that RISE. He starts each phase's
RISE with its weapon in hand: the katana, none in STORM, the launcher. The last bar's execution is
his death and the win, with the head taken as on anyone. That bar empties in the bunker's dark, so he
is first blown out of it: up through the hatch, over the slab and down on the carpet at the arena's
middle (`tossAt()`, `room/boss/flight.ts`), 1.2 s (`FLUNG`) in which nobody hurts or takes him. The act
is BROKEN from the start, its ticks over `BROKEN_LAST` telling the flight (`flung()`). There the
person alone may take him, for 12 s from the landing, then he dies by himself.

**His knee.** Hits in a row fill his posture: each point of damage counts 1 from a person, 0.4 from a
bot; it drains after 1.5 s without a hit. Full (30), he KNEELs 2.5 s: he does nothing, takes 1.5
times the damage, then has 6 s in which posture does not fill. It works in every phase; in STORM he
falls from the air to his knee.

## Escaping him (SABER)

- **He hunts one red at a time** (`foe`, the mark), told to that player: a warning on the HUD, and the
  Dictator's name on his bar turned to "HUNTING YOU". A hunt lasts 6 s at most, then he takes another
  mark when another red is up, and the person never twice in a row then. Alone, the player gets a 3 s
  REST between two hunts.
- **He is slower than a sprint**: he walks at his mark, never sprints or dashes at it; only CHARGE is
  fast, and it is told.
- **He loses his mark**: 1.2 s out of his sight (a column, the cover, a gallery's parapet) or over
  16 m off. He then looks round 1.5 s (REST) and takes another.
- **Another red pulls him off**: 25 damage in 3 s from one who is not the mark.
- **Every string ends and rests**: two light cuts, then WINDUP (0.7 s, his aim fixed at its start) and
  HEAVY (4 health, 3.2 m, a narrow arc). Hit or missed, REST 1.2 s; missed, 2 s and 10 posture.
- **CHARGE** from 7 to 16 m: AIM 0.8 s (WINDUP tells the heavy blow, and the shove in his bunker), a straight run at 15 m/s in the direction fixed at the
  wind-up's start, 3 health and a stumble. Side-step it; when it meets a column, the cover or a wall,
  he KNEELs at once.
- Under half his bar: a third light cut, and the arcs of energy in a fan of three.
- No single blow takes a full-health marine or ninja down, and two blows never land within 0.6 s,
  in any phase: the two rockets of a volley took 10 from a marine's 8.

## STORM

He rises over the arena's middle, 5 m up, blade put away, out of a blade's reach. The cycle, 11
to 16 s: HOVER 1.2 s; CAST two patterns, one after the other; SINK 4 s, spent, 0.6 m over the floor and slow to answer, when the
blades and the claws reach him too. The guns hit him throughout.

Lightning always warns: a `Strike` is on the floor 1.1 s before it falls (radius 1.8 m, 3 health and
a short shock), so a moving player is never hit by one aimed at where he stood. Patterns, drawn from
the seed, never the same twice running:

- **Hunting bolts**: 7 at his mark, 0.35 s apart, by turns at his feet and where a straight run would
  take him 1 s on (turn or stop, and it misses), and so 2 at each other red.
- **The ring**: 10 bolts round the arena at a radius, then the disc inside it and the ring outside, one
  after the other in either order: get in, then out.
- **The rake**: rows of bolts crossing the hall one after the other, with a gap to run through.

Under half his bar three patterns chain in one CAST. No bolt falls on the last safe spot: at any time
at least half the floor is clear.

Drawn by `src/client/boss/storm/`, which the palace's chunk brings (`Decor.storm`), from the latest
snapshot (`CtfScene.duel`): a disc of `BOLT_R` filling as the time runs out, with tongues on its rim
for who sees it from across the hall; the bolt once the snapshots no longer list a strike whose ticks
ran out; and the wave of a RISE out to `SHOCK_R`. Cameras: `npm run shots -- --target storm --pixel`.

His poses are in `src/client/dictator/acts/storm.ts`: the host moves him, the bob, the trailing legs and
the jerk at each volley are drawn. The drawn storm tells him of the volleys (`volley()`,
`src/client/dictator/state.ts`). Beaten in the air he falls first (`dropped.ts`).

## BUNKER

His rockets as before, but in volleys: 3 volleys, then REST 3 s, the launcher too hot, when he is
open to the doors and the hatch. Once at half his bar he calls a last wave of 3 guards. A rusher
inside with him gets a shove (a stumble out, no damage, told 0.6 s ahead), once every 8 s.

## Heard

In his music's chunk (`src/client/sfx/boss/`, loaded on the fight's first snapshot). Each phase has its
variation of the one theme; the storm's hangs, its drums counting half as fast. His acts
(`blows/fight.ts`) sound once each, where he stands: the wind-up of the heavy blow and of the charge,
told apart; his knee, as it meets the floor; the toll of his empty bar; the shock wave of his rise. A
bolt crackles for its warning, then cracks: of a volley the nearest three alone, four of a kind at
most. The drawn storm tells which (`src/client/boss/storm/ear.ts`): nothing works them out twice. The
player he starts to hunt hears two soft notes, centred. No line, no crowd (the user, 2026-12-19).

## Telling the player

The bar shows three segments, one a bar: past ones empty, the current one draining, the next ones
full. Under it, one line by ACT: "BROKEN · E TO EXECUTE", "ON HIS KNEE · STRIKE", "HE HUNTS YOU ·
BREAK HIS SIGHT" and so on. The hunt's warning is light red on a dark strip, readable on the red sky.
While the bar shows, the match's own banner and the own frag's line stay under it (`BANNER_TOP`,
`FRAG_TOP`, `src/client/hud/boss/data.ts`): only a low screen moves them.
