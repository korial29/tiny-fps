# The Dictator's fight (the user, 2026-12-24)

The user's asks: a levitation phase with intermittent lightning; a pause on one knee after repeated
hits; a way to escape when he hunts you (he walked at you and struck without a pause: a sure
death); a DOOM-like stun with a brutal execution before each next phase; one health bar a phase,
each emptied; varied patterns, for the fight was long and repetitive. The rest, and every number,
is the main session's proposal, tuned by bot matches then by the user's play. The arena is in
[PALACE.md](PALACE.md), the bots in [BOTS.md](BOTS.md), the code in `src/shared/boss/`,
`src/shared/room/boss.ts` and `src/shared/bot/boss/`.

## The shape

`PHASE` THRONE (three guard waves, below) > SABER > STORM > SHELL. The last three have a bar each
(`BARS`, 360 / 250 / 155 health, against 1,760 for one bar before): the fight aims at 4
to 6 minutes, waves included.

An empty bar never changes the phase by itself: he falls **BROKEN** (`ACT`), on his knees, stunned,
taking no damage, for 7 s. His body's health is set to `GLORY_HP`, so the game's own glory kill (its
flash, its prompt, E, its prediction) takes him with no new rule; the xeno's bite, which takes anyone healthy, takes him only then. The execution does not kill him
before the last bar: it throws him down, gives its author full health and ammunition, and starts the
next bar at 85 %. Nobody came: he rises alone with his next bar whole. Either way he **RISE**s (2 s,
untouchable), a shock wave throwing back whoever stands within 5 m (a stumble, no damage), and goes
to his next phase. From THRONE to SABER he comes down with that RISE. He starts each phase's
RISE with its weapon in hand: the katana (his still, though a marine's is a sabre since 2026-12-31), then none in STORM and SHELL. The last bar's execution is
his death and the win, with the head taken as on anyone. There the
person alone may take him, for 12 s, then he dies by himself.

**The waves** (`WAVES`: 3, 4, then 5; the user, 2026-12-31). They are his halberd guards, the caves' (`KIND.GUARD`,
[CAVES.md](CAVES.md)), where marines, ninjas and Hunters were drawn from the seed before; their chief leads the last
wave ("Their chief" below). A guard has the halberd alone, no armour, whatever the rank, and `GUARD_HP` (`boss/data.ts`; the user,
2026-12-31) by the class of the first person in the room: 20 for the marine and the Hunter, 16 for the ninja (and the xeno, by the caves'
ratio), the caves' 6 and 5 falling before they had crossed the floor. His kit and what the roster says of him are shared with the caves
(`halberd/guard.ts`), his attacks too (`halberd/data.ts`, `bot/halberd/`). All of a wave attack at once (the user's choice, 2026-12-31: the
caves' come two at a time), though no two start an attack together (`APART`). Hurt, he keeps fighting: he goes for no health pack (the
user, 2026-12-31). Even walking over them he takes neither the health packs, nor the vests, nor the double damage: all stay there for the players (the
user, 2026-12-31; `spares()` in `room/supply.ts`; the caves' guards do take them). The next wave comes in at
blue's spawns once the last is all down, and the fallen never come back. The other capitals' bosses have no such guards: the Jarl and the
Dreadnought fight alone, Kazehime keeps her priests.

On the page they look, move, glow and sound as in the caves: their chunk (`src/client/guards/`, `guardsKit`) loads behind the
loading screen with the palace's, their chief's own in it, without the caves', and all of it is built there: their suit at each level, the
halberd, the sounds, a dead one's hands (`guards/limp.ts`). Cameras: `npm run shots -- --target palace-guards`.

**Their chief** (the user, 2026-12-31, in place of "never their chief: he is the palace's only boss"). He got away at the end of the caves
([CAVES.md](CAVES.md#the-chief-the-user-2026-12-30)); he comes in with the third wave, beside its five men, and dies here for good.

- _Behind his men._ While one of them is up or still to come he stands on the great stair's landing, under the throne (`SPOTS.captain`), and
  strikes only who comes within his reach. Nothing hurts him, and red's bots leave him alone (`hangsBack()`, `aloof()`).
- _Then alone._ He comes down with his halberd and the caves' three specials, by the same code (`room/chief/specials.ts`, on a `Captaincy`
  that the caves and `Throne.captain` each keep). `room/boss/captain.ts` has what is the palace's: whom he goes for (the nearest red, a person
  counted 4 m nearer than a bot, kept till another is 3 m nearer), and where a special may start: from the hall's flat floor, at a man less
  than 1.5 m above it. On the stair, the steps and the galleries he has his halberd alone: the ring and the crescent run flat. No ground to
  keep to, no third weapon to wait for. His ring, his crescent and his whirl meet each red they reach, once each.
- _His health_: `CAPTAIN.hp`, half the caves' (marine 120, ninja 65, Hunter 128, xeno 65), no more for several people, as the guards' and the
  Dictator's. A bot's hit on him takes 0.4 of itself (`CAPTAIN.mate`), as his master's posture counts it: whole, a person and three bots had
  him down in 20 s. `npx tsx scripts/palace-chief.ts` plays him, a machine in the person's seat with three mates, 8 seeds a class: marine 53 s
  (42 to 64), ninja 50 s (42 to 67), Hunter 54 s (27 to 72), each time dead.
- _His end_: any last blow kills him, a glory kill or a xeno's bite takes him from `GLORY_HP` down (`mayTake()`), and his body stays. Then the Dictator
  comes down.
- _A full room._ None of the six is ever missing (`levy()`): red's bots give up their places to the wave. Where the people alone fill the room, the
  men still owed come in as others fall, in their places, their chief the last. The conquest's room (12) has them all at once, bots included.
- _On the page_ his yellow bar takes the place of the Dictator's while he fights alone (`BossState.chief`, `protocol/boss.ts`), then gives it back; who
  joins late has it.
  Cameras: `chief-lead`, `chief-post`, `chief-close`, `chief-slam`, `chief-crescent`, `chief-whirl` of the same target.

**His knee.** Hits in a row fill his posture: each point of damage counts 1 from a person, 0.4 from a
bot; it drains after 1.5 s without a hit. Full (30), he KNEELs 2.5 s: he does nothing, takes 1.5
times the damage, then has 6 s in which posture does not fill. It works in SABER and in STORM, where he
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
- **CHARGE** from 7 to 16 m: AIM 0.8 s (WINDUP tells the heavy blow), a straight run at 15 m/s in the direction fixed at the
  wind-up's start, 3 health and a stumble. Side-step it; when it meets a column, the cover or a wall,
  he KNEELs at once.
- Under half his bar: a third light cut, and the arcs of energy in a fan of three.
- No single blow takes a full-health marine or ninja down, and two blows never land within 0.6 s,
  in any phase.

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

## SHELL (the user, 2026-12-25)

It replaces BUNKER, his rockets and the concrete bunker. The user: "a mini game where you dodge balls
of energy, not rockets"; "when you shoot his bunker pieces break and cause damage" (to him: the user's
choice; the splinters hurt nobody); "you can shoot calmly when his attack is over and he recharges his
energy, you see light gathering"; "a stone construction that assembles round him and protects him, a
shell with stones turning round him". The numbers are the main session's proposals.

**The place.** The arena's middle (`lair.arena`), not the north wall: no `lair.bunker`, no leap. He
floats a little over the floor, upright, empty-handed, and does not move. His RISE from the storm is
the assembly: blocks torn from the floor close round him, the shock wave as the last ones lock. He
glides there from his knee in `GLIDE`, 0.9 s, and floats `FLOAT`, 0.35 m, over the floor.

**The cycle**, two acts by turns:

- `ACT.ORBS`, 8 to 10 s, 10 to 14 under half his bar (till the last ball is about to die): he throws balls of energy, a sequence of two patterns (three under half his
  bar), never the same first one twice running. The shell protects him: shots count half.
- `ACT.GATHER`, 5 s: no ball is thrown and the last ones die out within its first second. Light runs in from
  the hall and swells between the stones. Shots count whole. Its last 0.8 s warns of the next attack.

**The stones.** `STONES` = 24, kept as a bit mask (`BossState.stones`, 1 = in place). Each bit is a
place in the shell, by rows and by bearing (`stoneAt(k, tick)` in `src/shared/boss/stones.ts`, shared,
pure: the rows turn on the snapshots' tick, whole turns in its 65,536). Damage from red fills a
count; each time it is worth a stone, the standing stone nearest the shooter's bearing breaks and
takes `STONE_BURST` more off the bar. Damage and bursts together empty the bar as the last stones go,
so the shell bares him as the bar drains. No posture and no knee in this phase: GATHER is his pause.
**Nobody goes in.** From its lock till the bar is empty, however few stones are left, no body's middle
comes within `WARD_R`, 2.45 m of his axis (`SHELL_R`, 2.05 m, the blocks' corners as drawn, and
`PLAYER_R`), at any height: its top holds nobody. Who it shuts on is pushed out 0.1 m a tick. The host
and the prediction run `ward()` (`src/shared/boss/ward.ts`) after each step, from the snapshot's phase,
act and time. The katana (3 m and more) and the claws (2.8) reach him from there; the fists (1.8)
strike the stones, which counts as him. He is open again at once when BROKEN.

Who touches the shell is pushed out (a stumble, no damage), told 0.6 s ahead by a burst with no
ball (`BURST.PUSH`), 2 s at least between two.

**The balls.** Dodging is the game, so they are slow, large and readable: radius 0.45 m, 6 to 8 m/s
(a run is 6, a sprint 9), 2 health, and `SPARE` between two hits. A pattern always leaves a gap at least
2.4 m wide where it reaches the player at 8 m. Patterns, drawn from the seed:

- **Spiral**: eight arms turning round him, 6.6 m/s, walked with.
- **Rings**: four circles one after the other, 6.7 m/s, with three doors alike, so that each red has one
  within a run. They move by 3 m at 8 m from a ring to the next, whichever way.
- **Fans**: six of five balls, 8.2 m/s, aimed in three dimensions at each red in turn, those on the
  galleries too: one of the patterns whenever a red stands up there or past the others' 22 m.
- **Wave**: three low rings 0.4 m over the floor, 6.7 m/s, to be jumped.

Their paths curve round him, the other way from a pattern to the next, so that a column
shelters for a moment and never for a whole attack.
Walls and columns stop a ball; low cover stops the wave alone.

**On the wire.** Not the balls: the _bursts_ (`BossState.bursts`, 16 at most), each a kind, the ticks
since it left, a yaw, a pitch and a seed byte. `orbsOf(burst, t)` in `src/shared/boss/orbs.ts` gives
every ball's place (`orbsOf(burst, t, arena)`), pure and exact: the host hits with it, the client draws with it, the bots dodge
with it. Never a second formula. A ball that touched someone goes on. A burst's age is exact and
its birth (`bornAt(tick, burst)`) the same in every snapshot, so the client draws it at its own smooth
tick less that birth, a fraction and all.

**Drawn** by `src/client/boss/shell/` (`Decor.shell`, the palace's chunk; its numbers in `data.ts`), from the
latest snapshot: `track.ts` keeps the smooth tick, the stones that broke, each once, and the balls'
flights. The stones (`stone.ts`, `blocks.ts`) are pieces of the store, made with the chunk: torn from the
floor in his RISE, each lights as it locks, the last with the shock wave. The seams show his light: dim blue in ORBS,
swelling to white in GATHER (`gather.ts`: the light running in, the rays, a dial on the floor that fills), red-orange for
its last 0.8 s. The balls (`orbs.ts`) are cyan with a dark rim and a pool on the floor under each; the low
wave's are yellow-green, joined by a crest: jump. Cameras: `npm run shots -- --target shell --pixel`.

**His motion** (`src/client/dictator/acts/`: `shell.ts`, `throws.ts`, `raise.ts`, stances in
`shell-stances.ts`, seconds in `timings.ts`). In RISE he drives his hands to the floor, tears the stones
out in three heaves, is lifted among them and folds his arms as they lock. In ORBS each burst has its
gesture (`setBursts()`, `dictator/state.ts`), drawn in for 0.5 s and thrown as the balls leave: rings
flung out, fans hurled by one hand then the other, the wave slammed down from over his head, the spiral
stirred its own way; the shove is both palms. In GATHER his palms open, his head goes back, his chest
fills; the warning shuts his fists. No hand reaches a stone (`shell.test.ts`). Cameras `posehalf`,
`posebare`, `posealone`, `poseraise`, `stirbare`.

**The end.** The bar empty, the shell bursts outward and he drops to his knees there, at the arena's
middle, BROKEN for the person's execution (12 s). He is no longer thrown out of anything: `FLUNG` and its
flight go. No last wave of guards: the balls are enough to read.

## Heard

In his music's chunk (`src/client/sfx/boss/`, loaded on the fight's first snapshot). Each phase has its
variation of the one theme; the storm's hangs, its drums counting half as fast. His acts
(`blows/fight.ts`, over `blows/hearing.ts`, which every boss shares) sound once each, where he stands: the wind-up of the heavy blow and of the charge,
told apart; his knee, as it meets the floor; the toll of his empty bar; the shock wave of his rise. A
bolt crackles for its warning, then cracks: of a volley the nearest three alone, four of a kind at
most. The drawn storm tells which (`src/client/boss/storm/ear.ts`): nothing works them out twice. The
player he starts to hunt hears two soft notes, centred. No line, no crowd (the user, 2026-12-19).

His shell (`blows/shell/`; the user, 2026-12-25), told each frame by its drawer
(`src/client/boss/shell/ear.ts`) at the tick it is drawn at. The blocks are torn up, grind and lock one
after the other, the last with the shock wave. A throw swells softly for `ORB_TELL`, then lets go by its
kind: the spiral turns on as long as it throws, a ring opens wide, a fan zaps, all falling; the low wave
alone knocks twice then leaps up: jump. A ball within 2.4 m whooshes faintly: one a burst each half
second, three at once at most, never one a ball. GATHER is a chime then an open fifth that swells for
4.2 s, and three rising pulses for its last 0.8 s. A stone cracks one of three ways, never the same twice
running, three at once at most. At his empty bar the shell bursts under the toll, and the throw that will
not come is cut. A late joiner hears nothing he missed the start of (`LATE`).

## Telling the player

The bar shows three segments, one a bar: past ones empty, the current one draining, the next ones
full. Under it, one line by ACT: "BROKEN · E TO EXECUTE", "ON HIS KNEE · STRIKE", "HE HUNTS YOU ·
BREAK HIS SIGHT" and so on. The hunt's warning is light red on a dark strip, readable on the red sky.
While the bar shows, the match's own banner and the own frag's line stay under it (`BANNER_TOP`,
`FRAG_TOP`, `src/client/hud/boss/data.ts`): only a low screen moves them.
