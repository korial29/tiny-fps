# Bots, after Unreal Tournament 2004's

The bots (`src/shared/bot/`, `nav.ts`, `Room.fill()`) are players the host plays itself, one
input a tick through the same `step()` as everyone. This page says what UT2004's bots do that is
worth taking, what tiny-fps took, and what is left.

## What UT2004's bots do

- **A character per bot.** Each bot has a skill (Novice 0 to Godlike 7) and a few traits: Accuracy,
  ReactionTime, Jumpiness, StrafingAbility, CombatStyle (charge or keep away), Tactics. Two bots of
  the same skill do not fight alike.
- **Dodging.** They see a rocket or a shock core fired at them and dodge it at once; in a fight they
  strafe, jump and dodge as the traits say.
- **Navigation.** Path nodes joined by reach specs that the editor builds by testing the moves.
  JumpSpots mark what a plain walk cannot reach: a double jump, a dodge jump, a translocator.
- **Squads.** In CTF a team's bots take orders: attack, defend, freelance, escort the carrier.
  DefensePoints are where a defender stands (some are sniping spots), AlternatePaths spread the
  attackers over the routes into a base, weighted.
- **Items.** On the way they weigh the pickups (health, weapons, armour) against the detour.

## What tiny-fps has taken

| UT2004                 | tiny-fps                                                                                                                                                                                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Skill and traits       | `personaOf(id, skill)`: the aim's first error, the reaction, the aim's turn rate, its wander, its lead and how fast it reads a change of speed, its warning shots, Jumpiness, how long it strafes one way, its chance of dodging a ball. `Rules.botSkill`, `BOT_SKILL` on the server, 0 to 7, 4 when absent.                   |
| Dodging projectiles    | `evade()`: an enemy ball that will pass within 1.3 m of the chest in the next half second is weighed once; with the bot's chance it dashes across the ball's way, away from it, where the floor is open. Not on a leg of a route, nor in the air.                                                                              |
| Moving in a fight      | `dodge()`: it strafes one way for a while, then the other, never toward a drop; now and then it jumps or dashes aside.                                                                                                                                                                                                         |
| Reach specs, JumpSpots | A navigation mesh (`nav.ts`): the brushes' tops and the relief as rectangles, joined by portals a body walks, drops or hops through; `routes.ts`'s legs and the moon's `CROSSINGS` as links (a jump, a dash, a double jump, a wall-run, wall-kicks, a slide, a hang and its vault, as the tests fly them). A* then the funnel. |
| AlternatePaths         | each bot prefers one of a map's three routes (`ROUTES`, Seraphfall's `WAYS`), by its id.                                                                                                                                                                                                                                       |
| Squads                 | `squad()`: roles handed out by the team's numbers each tick (below); the carrier runs rather than fights.                                                                                                                                                                                                                      |
| Moving about           | `walk()`: round a wall or a drop by the nearest open turn, onto a box low enough to jump, a dash where the way ahead is long, straight and wide, the look turning a little each tick.                                                                                                                                          |

Team assignments and pickup choices keep the same distance and id tie-breaks without sorting each tick.

In conquest's ranked rooms (`World.ranked`) there are no racks: a bot spawns with the weapons of
its rank (`botRank()` of `Rules.botSkill`, `src/shared/rank/`), `bare()` and `detour()` never send
it to a rack; everywhere else the rack detours below hold.

## Fair fights (the user, 2026-11-20: they were too good)

A bot gets no more than a player would: it shoots what it could see, misses as a hand on a mouse
does, and tells a player he is under fire before it hits him. `fight()` in `bot/combat.ts`:

- **Sight.** It notices an enemy within `VIEW` (1.1 rad) of its look, or within `HEAR` (5 m) all
  round; once it fights one it follows him round. Never one behind its back it has not met, and
  never through a wall (`hidden()`).
- **Warning shots.** Its first `warn` shots at a new enemy (1 to 4, fewer the higher the skill)
  pass `PAST` (1.6 m) beside him. An enemy it fought within `MEMORY` (3 s) gets none again.
  A Hunter of a commander's squad (the tactics) gives none to another bot either (the user,
  2026-12-24), only to a hero played by hand (`unwarned()` in `bot/troop.ts`, `Seen.byHand`).
- **Attack tokens.** At most `TOKENS` (2) bots shoot to hit the same enemy; the others shoot past
  him (`Bot.hunting`, `Sight.hunters`, built by the room from the last tick). Only a bot that
  fires holds a token: not one with an empty gun, still reacting or still turning onto him. The
  lowest ids keep them, so the same bots always shoot to hit; rotating them is left for later. A
  player caught by four bots is not cut down in a tick.
- **A hand, not a turret.** The aim wanders about the target (`shake`), the more as he crosses
  its view and as it moves (`CROSS`, 6 m/s doubles it); it reads his speed late (`track`) and
  leads him by a share of the ball's flight (`lead`); a shot meant to miss leaves the wander out.
- **Slower.** The reaction is longer and the turn rate lower than before, and it dodges a ball less.
- **Misses by skill (the user, 2026-12-01: still too precise).** A share of the shots meant to hit
  fails, `Persona.fail`: 0.65 (Novice, `FAIL_NOVICE`) to 0.35 (Godlike, `FAIL_GODLIKE`), 0.48 at the
  default skill 4; against a ninja 0.6 to 0.25, 0.4 at the default (`FAIL_NINJA`). A ninja bot misses 0.1 more (`NINJA_FAIL`), and 0.2 of
  its katana's cuts go wide (`NINJA_STRAY`). The draw is a hash of the bot id and its shot count (`fails()`), so `rnd()` and
  every other decision stay as they were. A failing shot keeps the aim on the target and offsets only
  the output yaw (`flinch`, `PAST` aside); the pistol holds it through its release tick. The sideways
  dash is a chance too, `duck` = 0.1 + 0.4 of the skill share, and `evade()` weighs one ball per
  `DUCK_GAP` (60) ticks, so a burst gives one chance to dash, not one per ball.

On 24 bot-only matches a map, the bots before these rules against the bots with them and with the
team play below: Highline's accuracy 62 % to 29 %, frags 87 to 41 a match; Tranquility's 53 % to
32 %, frags 96 to 34. The bench counts the shots, the hits and the frags.

## Team play (the user, 2026-11-20: to make up for the aim)

`squad()` in `bot/team.ts` hands out a role to each bot of a team every tick. The room works it out
once per team, before any bot moves, and hands it in (`Sight.squad`), so all of a team's bots go
by the same roles. The nearest bot to a job takes it, the most pressing jobs first:

- **chase**: half the team or more go after the enemy who has our flag. When we also have theirs,
  all but one escort chase him: there is no capture till ours is home.
- **return**: one bot (two in a squad of four or more) sends a lying flag home.
- **escort**: the two nearest go with our carrier.
- **help**: the nearest bot within `HELP` (40 m) goes to a teammate, a person or a bot, who is
  `LOW` (3 hp or less) with an enemy within `NEAR` (12 m) of him.
- **guard**: one bot stays home in a squad of three or more, while our flag is home. It walks a
  round about the flag (`patrol()`): up to `POSTS` (8) points `ROUND` (5 m) off it on the flag's
  own floor, a stop of 1.5 to 3 s at each, clockwise or not by its id. Stood at a point it watches
  the way in nearest its side, its look sweeping `SWEEP` (0.35 rad) either side: the ways in are
  where the ways from the enemy's base, one by route, come within `ENTRY` (12 m) of the flag. On
  Highline they come up the tower's sides, not from the enemy's end.
- **attack**: the rest go for their flag.

Chasing the enemy carrier and returning a dropped home flag take priority over nearby prey and
health packs, even when the assigned bot is wounded. A bot on other duties still seeks a health
pack within `MEND` (30 m) when low. Marines on urgent flag duties take the shortest route the
mesh finds, and bots replan on landing when those objectives change. In a fight a bot shoots first
the one who has our flag, then one on a teammate who carries theirs or is low, then the nearest.

If both flags are carried, a bot carrier waits up to 20 seconds after reaching its own base. If
both flags are still carried, it joins the pursuit and can fight while carrying. It heads back
to its base as soon as its own flag is dropped or returned.

Against the same bots with the old goals, aim being equal (24 matches a map, sides swapped each
match): 156 captures to 93 on Highline (15 matches won, 9 lost), 321 to 127 on Tranquility (24
won). In bot-only matches against the bots before, captures go 6.7 to 7.8 a match on Highline and
11.6 to 16.3 on Tranquility, and flags are taken more (25 to 30, 32 to 56). Highline's blocks go 34
to 66 a match: mostly a carrier waiting at home for his own flag with his escorts by him, and
chasers walking at the foot of the tower the enemy carrier waits on (a stall of the way to a
player up a tower, left for later).

## What is left, by cost

1. **Defence points** (cheap). Several guards over points chosen per base, with a view of the
   way in, rather than one round about the flag.
2. **Items** (cheap). Ammo packs when low, armour, the other racks (rail gun, rifle, katana) when
   the way passes near.
3. **Weapons** (medium). The katana at close range, the rifle's grenade at a group, aimed at the
   feet; the rail gun at range.
4. **Memory and hearing** (medium). Hunt where an enemy was last seen; turn to a shot heard.
5. **Jumps found by the physics** (dear). Build the mesh's jump and dash links by flying them with
   `move()`, as the UT editor builds its reach specs, instead of writing them by hand: every map
   gets them, one set per class (the ninja's and the xenomorph's jumps, the xenomorph's walls). A
   build per map, cached. Then the vehicles: a mesh of the rover's own, and links to board one.

## How a change is judged

Bot-only matches, headless, 16 minutes each, 8 bots (`npm run botmatch`: `BOTMATCH` matches,
`BOTMATCH_MAP`, `BOTMATCH_MODE` (`zone` for king of the hill, `assassination`, `escort`, `boss` with `BOTMATCH_MAP=palace`), `BOTMATCH_OUT` for the numbers, `node_modules/.cache/botmatch.json` by default), with numbers for the captures, the flags
taken, the deaths, the falls, the blocks (5 s without moving), the time stopped on the way and the
abrupt turns of the look, the bots' shots, hits and frags. The bench also records the total time
both flags are carried and the longest uninterrupted exchange in each match. One match is noise:
the same code can give twice the captures from one match to the next, so a change is judged on 12
matches of 8 minutes (`BOTMATCH_MINUTES=8`) on the affected map, against master, and on 24 only
when the gap is within the noise and the decision depends on it (the user, 2026-12-06: the 24
matches of 16 minutes took too long).

Start with 6 matches (`BOTMATCH=6`) and stop there when the result is clear: the gap in mean
captures a match, branch against master or red against blue, is more than twice its noise (the
standard error of the per-match difference), or one side wins every match. Go to 12 only
otherwise. Judge on the captures, flags taken and falls a match, per team when a team bias is in
question, not on the wins: a match gives several captures but a single winner, so the wins need
far more matches to separate a lean from chance. The first 8 matches are distinct; match n+8
replays match n, so 12 matches are 8 distinct ones (the user, 2026-12-09: fewer matches, stop
early when the answer is clear).

### Duels

`npm run duel` balances the tactics' classes without a whole match (the user, 2026-12-25): the
conquest's armies of two classes (`armyOf()`: Assault, Scouts and Heavy, 11 fighters a side) are set
down 40 to 60 m apart in sight of each other on an open map, sent at each other, and fight for 60 s at
most, with no commander, purchase, vehicle nor point. Each seed is played twice with the sides swapped,
so that seat and ground cancel, and the same options give the same figures.

- `DUEL`: fights a pair, 30 by default (error about 9 points on the wins; 100 give 5, 200 give 3.5).
- `DUEL_PAIR`: one pair, `marine-ninja` for instance; else marine-ninja, hunter-ninja, hunter-marine.
- `DUEL_SQUAD`: `assault`, `scouts` or `heavy`, two squads of that kind a side; else the whole army.
- `DUEL_RANK` (7), `DUEL_MAP` (`highline` and `seraphfall` in turn), `DUEL_SEED` (1), `DUEL_OUT` for
  every fight's numbers (`node_modules/.cache/duel.json`).

It prints for each pair the first class's share of the wins with its standard error (a draw is half a
win), its kills for each of the other's, the median length, then each squad's kills for its own losses
and each weapon's share of the kills. Tune on runs of 30, one change a run, and size the change on the
kill ratio, which is less noisy than the wins; then confirm the final values once, on 100 fights with a
seed not tuned on. A duel says nothing of points, incomes nor purchases, and a small lead in a duel
snowballs in a match: a few full matches still confirm a final value. The numbers are in
`test/duel/data.ts`; the squads stand 15 m apart in their line because at 6 m the armies met in one
knot, where bombs and discs decided.

Sources: [UT2004 bot internal variables](<https://wiki.beyondunreal.com/UE2:Bot_internal_variables_(UT2004)>),
[UT2003 AI for level designers](https://www.zx.net.nz/mirror/unreal.epicgames.com/ut2ai.htm),
[CTFSquadAI](https://beyondunrealwiki.github.io/pages/ctfsquadai.html),
[AlternatePath](https://wiki.beyondunreal.com:443/Legacy:AlternatePath),
[DefensePoint](https://unrealarchive.org/wikis/unreal-wiki/Legacy:Creating_A_Defense_Point_In_UT200x.html).

## Classes (the user, 2026-11-16)

The bots take the marine, the ninja and the xenomorph in turn by their name (`BOT_ROLES` in `room.ts`), so a room of eight has all three on each map; the moon offers no ninja and makes him an astronaut (`roleOf()`). In capture the flag each team's bots even out their classes instead (`evenRole()` in `room/shared.ts`; the user, 2026-12-09): taken in turn by name, the classes alternated with the teams and gave red the ninjas and the Hunters, blue the marines and the xenomorphs, and one side won every bot match (12 to 0 on Seraphfall, #690). The room hands each bot its `Kit` (`Sight.kit`):

- The Hunter and the ninja, who spawn with their blades alone, detour on attack to the racks that hold their own weapons (see [weapons by distance](#weapons-by-distance-the-user-2026-12-04)).
- A class that takes no gun (`Kit.gear` false, the xenomorph) never walks to the rack, and runs at an enemy it sees within `HUNT` (15 m) and `HUNT_Y` (2 m) of its height: its claws reach an arm's length.
- A class that jumps unlike the marine the routes were flown with (the ninja, the xenomorph, `Kit.jump`) steers every leap in the air to come down on its point, as the moon's `land` legs, still pressing a leg's dash and double jump on their step. Held forward all the way, the xenomorph's jump twice as high overshot the leaps before the enemy tower, caught a wall and fell.

## Calmer jumps, cars, a later ship (the user, 2026-11-26)

They jumped too much, never took the moon's rovers, and flew off to the orbital station at the start, leaving the flag. The flag stays their first aim.

- **Jumpiness** is a third of what it was (`jumpy` 0.001 to 0.005 a tick in a fight).
- **Cars** (`valet.ts`, `Persona.ride`): on a way of 70 m or more, with a free rover within 25 m that is no farther than half the way, a bot rolls once every 10 s against its `ride` (0.25 to 0.65, from its id). If it takes the car it walks to it, presses USE, plans its way from the wheel and drives along the nodes of its path up to the first leg of a jump, slows toward the end and gets out there. It also gets out when stuck, when a drop opens ahead or after 15 s. Not for a flag carrier. On Tranquility the rille cuts the way, so a ride is the run from the base to the crossing.
- **The ship**: no bot is sent to the station until 150 s of the match have run (`SORTIE_AFTER` in `room.ts`).
- **The bunker** (Landfall, the user, 2026-11-29; `room/bunker.ts`): the same mission walked, not flown. From `SORTIE_AFTER`, one bot a team (the nearest to the console) goes in by its path and presses (`walkIn()` in `sortie.ts`). It arms only while its team is not ahead, always cancels the enemy's countdown and stays by the console while its own runs. It takes no car on the way (`ride()` in `bot/ride.ts`).

## Lifts beside a mate (the user, 2026-12-19)

The buggy plan: a bot rides as passenger-gunner, seat 1 of a ground car (a rover, a buggy; never a ship) whose wheel a teammate holds, a person or a bot, on every map with cars (`bot/lift/`, numbers in `bot/lift/data.ts`, the room's offer in `liftOf()` of `room/bots.ts`).

- **Getting in.** Once every `THINK` (30 ticks) on foot, out of a fight and on no station errand: its goal 60 m away or more (`LONG`), a mate's car within 15 m (`NEAR`) and nearer than half the way, slower than 4 m/s (`CATCH`), heading within 60 degrees of the goal (`CONE`; its nose when still) or with a road of the world (`WorldDef.drives`) that ends near it. It walks to the car for 4 s at most (`WALK`) and presses USE beside it; the room gives it seat 1. A flag's carrier rides too: the car takes him home.
- **Seated** it fights with its own weapon (`fight(s, free, seated)`: off the ground, the carrier's hold-fire waived), never steers; with no foe its look sweeps 70 degrees round the car's heading (`WATCH`).
- **Getting out** (USE): within 12 m of its goal (`END`), the driver gone, the car wrecked (the crew goes down with it), the car heading more than 100 degrees off the goal for 3 s (`AWAY_CONE`, `AWAY`) or 20 m farther than its nearest (`LOSE`), or still for 4 s (`STILL`). Then a new way on foot, and no lift for 5 s (`PAUSE`).
- A bot driver does not wait for a passenger. No draw of the bot's dice: a lift replays with the match.

## Seraphfall's legs (the user, 2026-11-30)

Seraphfall (docs/SERAPH.md) chains wall-kicks, a vault off a hang and a slide into a jump, which
the legs could not say. They can now, and the bots fly them:

- **Kicks.** A `leap` with `kicks` kicks off each wall-run at the step given, in order; between two
  facing walls each kick lands on the other. `via` is the point looked at until the last kick. Its
  dash and second jump count from the last kick.
- **Stairs and low openings** (the user, 2026-12-04). A stair is walked, not hopped: each rise ahead is one
  a body walks up (`stair()` in `movement.ts`). What hangs 1 to 1.8 m over a floor leaves a rectangle of its own
  (`Poly.low`), two seconds dearer, gone through crouched. A sprint's jump that falls short over the void takes
  its second jump. A xenomorph that lets go of a wall drops straight down.
- **Hang.** A `hang` leg comes to its edge braking, backs off it crouched, catches it, then lets go
  or turns and vaults.
- **One stepper.** `airborne()` and `hanging()` (`routes/legs.ts`) give the keys of each step to
  the tests' pilot and to `BotMove.fly()` alike. A class that jumps unlike the marine does not steer
  a leap with kicks in the air: braking between two walls ends the wall-run.
- **Three ways.** `nav.ts` links `HALO`, `RIBS` and `CHAINS` and their twins; a bot prefers the
  route of its place among its team's bots modulo 3 (`Bot.mate`; the user, 2026-12-09): 0, 1, 2, 0
  for the marine, the ninja, the xenomorph and the Hunter, the same table for both teams. By id the
  ids, alternating between the teams, gave each team a different spread, part of red's lead on
  Seraphfall (#690); a table with the marine and the Hunter apart (0, 1, 2, 1) stalled the bots
  (0.5 captures a match against 1.4) and was dropped. A link a bot came down off costs more for the room's life, for every
  class: the ninja's failed kicks send the marines round too.

Judged on 24 matches: Seraphfall 5.75 captures, 14.1 falls and 27.9 blocks a match; Highline equal
to master match for match (7.13 captures, 6.58 falls, 26.54 blocks).

With the route table by place (#712) the xenomorph, on the Chains for both teams, took no flag
(#713). Two stalls, both its own:

- **The Sword's run-up** lies at the edge of `BOON` under the Halo's double damage. It turned for
  the power-up, its way there led back out of `BOON`, it turned back for the flag, and so again,
  never leaping. A power-up whose way leads out of `BOON` is now given up for that life, until it is
  taken and comes back (`boon()` in `bot/goal.ts`).
- **The ring had no way down.** The drop off the crown's arc onto the skull (`CROWN.down`) had no
  portal on the mesh; a bot that went up for the double damage stood on the ring until it died. The
  drop is now a link (`links(…, drops)` in `nav/build.ts`).

Judged on 16 matches of 8 minutes, each reseeded (a scratch copy of the bench): 0.69 captures and
4.1 flags taken a match on master, 1.88 and 7.9 after (red 0.88, blue 1.0); blocks 24.6 and 26.6.
The bench as it is, 6 matches: 1.0 captures and 28 blocks on master, 2.33 and 27.2 after. Highline
equal to master match for match. Half the remaining blocks are saber locks on the back (the Hunters
of both teams meet on the Halo); bots that held their cuts so as never to lock made no more
captures and were dropped. The 45 blocks a match measured after #712 were most likely Highline's (37.5 there on the same
bench): `BOTMATCH_MAP=seraph` is no map's key and played Highline; the bench now fails on it.

## The flak shotgun (the user, 2026-12-01)

The bots fetch the marine's flak shotgun and use it (`SHOTGUN` in `bot/arsenal.ts`, `goalOf()` in `bot/goal.ts`, tests in `bot/flak.test.ts`).

- **The rack.** On attack, a marine bot detours to its team's flak rack (`TeamDef.flak`) as to the rail gun's and the rifle's, when it has no shotgun or an empty one (`'flak rack'`), but only on its way (`onWay()` in `bot/goal.ts`, the user 2026-12-01): the rack within `FLAK_WAY` (14 m) of it and 14 m of path, the way to the enemy flag no more than `FLAK_OFF` (6 m) longer through it, and that flag farther than `FLAK_FLAG` (40 m). A bot with no shell, no round and no shot left goes back to the gun rack.
- **The choice** (`FLAK`, `KEY.RAIL | KEY.RIFLE`): one of the marine's weapons by distance (`SHOTGUN` in `bot/arsenal.ts`), within `FLAK_NEAR` (20 m) while a barrel is loaded. With no other gun loaded it keeps the shotgun and lets it reload. Out of a fight it holds it while its barrels are not full and presses R (`KEY.RELOAD`). The Hunter, the ninja and the xenomorph never take it.
- **The triggers.** Within `FLAK_BLAST` (6 m) with both barrels loaded, SPECIAL: both barrels' pellets at once. Otherwise FIRE: one barrel of shards, as soon as the barrel is cool. It leads its aim by the shards' 120 m/s (the pellets' 400), and keeps its warning shots and tokens as with the other guns.
- **No jump off a bridge.** Every bot's dodge (`dodge()` in `bot/combat.ts`) jumps aside only where the strafe's flight lands on a floor, half way and all the way (`RUN_SPEED` for the airtime of `JUMP_SPEED` under the map's gravity: 4.2 m, 8.4 m on the moon). The falls Tranquility gained with the shotgun were fights by its racks at the rille's bridge, not the detours.
- **The bench on the landing** (`BOTMATCH_MODE=assault`, `test/landing-stats.ts`) also prints a line a
  round, and writes them under `landing`: the seconds to the first bunker's fall and to the summit's,
  the attackers' deaths by cause (a bunker's gun, a nest's, a shell, the wire, the rest) and by place
  (beach, cliff, top, by the map's own places), those landed, the share who reach the cliff's foot
  and their median time to it from the ramp; and each stuck bot's place and goal.
- **The bench** (`npm run botmatch`) counts the frags by weapon (`gunFrags`, `flakFrags` for `FRAG.FLAK`, `railFrags`, `bladeFrags`, `otherFrags`), the shells the bots fired (`flakShells`) and the seconds they held it (`flakHeld`).
- **Judged** on 24 matches a map against master (the branch's base, 70c5e95), means a match, with the detour and the jump above: Highline 7.8 captures (master 7.1), 24.6 flags taken (25.9), 5.5 falls (6.6), 110 frags (112) of which 4.2 by the flak, 45 shells fired and 80 s held; Tranquility 8.3 captures (9.7), 28.5 flags taken (29.5), 3.8 falls (3.5), 72 frags (64) of which 9.3 by the flak, 114 shells and 336 s held. Before them Tranquility lost 2.8 flags taken and gained 1.7 falls; the captures there are now 1.5 down (2.4 times their noise), with 10 deaths more: the shotgun's fights at the bridge.

## The ninja's smoke (the user, 2026-12-04)

The host keeps the smoke bombs' clouds (`Room.clouds`) and the bots' line of
sight, `unseen()` in `ninja/clouds.ts`, stops on them as on a wall: a bot loses a
foe who is in one or behind one, and sees nobody from inside. Use `unseen()`, not
`hidden()`, for anything a bot sees; blasts and shots keep `hidden()`.

## The xenomorph on the walls (the user, 2026-12-02)

It has no limit on a wall, so its bots climb for their goal and for tactics.

- **Its own mesh.** `navOf(w, true)` (`nav/climb.ts`, `nav/portals.ts`) adds a `climb` link wherever a floor meets a higher one across a wall the xenomorph can climb, whatever its height. Each candidate is checked against the real physics:
  - the wall rises more than `PLAYER_H + STEP_H`. A lower one it jumps up onto, as a man does;
  - one box covers it from the knees to the head at the foot, as `clingTo` wants (`wallGap`);
  - `holdAt` holds it every 0.5 m up;
  - no lip hangs over the face where it clings, drawn in against the wall;
  - 5 cm is clear each way along the wall, at the foot and where `MODE.CLIMB` pulls it up onto the top.

  A climb costs its height at `PACE` plus 1 s, so A* takes it when it is the shorter way. The other classes' mesh has no climb.

- **Flying a climb** (`scale()` in `bot/movement.ts`): it runs to the foot, holds forward and the sprint facing the wall, climbs, and the climb onto the top finishes it. Off the wall, or held at the foot for `CLIMB_TRY` ticks, the link costs more (`Edge.fails`) and it plans anew. Every climb of Highline, Tranquility and Landfall is flown in tests, by the route flyer (`nav.climb.test.ts`) and by the bot's pilot (`bot/climb.test.ts`).
- **The ambush** (`bot/lurk.ts`): an enemy in sight comes its way, between 10 and 30 m. On a draw of one in two, at most once every 6 s, it goes to a climbable wall within 8 m on its floor, on his side, and up it 2.5 m. There it hangs still, watching him. When he is within 7 m and not above it, it leaps off the wall at him, looking up off the wall so it kicks out more than it drops. In the air it dashes within 4 m, at his height, which is the pounce. Hurt on the wall, it leaps if he is within 14 m, else it lets go. It gives up after 12 s.
- **Fleeing up:** at a third of its health or under, on a floor, with an enemy's gun on it from beyond 4 m, it climbs over the nearest wall within 10 m that does not lead toward him. On the top it walks back from the edge while he sees it, and stands out of his sight for up to 5 s, or until he comes within 10 m. It flees at most once every 6 s.
- **Flag duties first.** A carrier to chase, a flag to bring home or to return calls off an ambush or a flight.

## Weapons by distance (the user, 2026-12-04)

Every bot uses all the weapons it has found: hand to hand close by, what it throws or shoots farther (`bot/arsenal.ts`, tests in `bot/arsenal.test.ts`). Each weapon (`Arm`) has the distances it is for, whether it is loaded, and its own trigger. Among those that fit, the bot draws one and keeps it 2 to 4 s (`KEEP`, `choose()` in `bot/combat.ts`).

| Class             | Close by                     | Farther                                                                                                                                             |
| ----------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marine, astronaut | sabre (2.5 m) , flak shotgun | flak to 20 m, rail gun to 30 m (its discharge when two are round it), pistol with bursts to 35 m, laser rifle from 15 m with a grenade now and then |
| Ninja             | katana, kusarigama (5 m)     | hook to 11 m, shuriken to 20 m, bombs from 10 to 25 m (a smoke bomb when low), bow from 15 m, drawn fully but on a foe a half draw puts down        |
| Hunter            | blades (5 m)                 | pistol to 18 m, disc from 7 m, shoulder cannon from 12 m, harpoon from 18 m                                                                         |

- **Racks.** The ninja fetches his four weapons, the Hunter his pistol too, and both fill an empty one again, only where the rack is on the way (`onWay()`). The Hunter's harpoon, cannon and disc keep the plain detour when he has not found them.
- **The tactics' Hunters** (`bot/troop.ts`, the user, 2026-12-24) take the blades within 2.5 m (`TROOP_BLADES`), not 5: a cut reaches 2.6 m, and between the two they dealt 7 damage a squad fight to a marine's 30. With no warning shots between bots either, on 8 matches of Highline each, they went from 1-7 to 7-1 against marines and from 0-8 to 4-4 against ninjas (12-4 and 9-7 over 16). Out, the blades stay so 2 m farther, as in every mode. Every other class, and the Hunter elsewhere, choose as before.
- **The hook** is not thrown where a miss would catch a wall and pull the bot there (`walled()`).
- **Blocks.** A marine who fights with his blade (a katana then) locks blades for 5 s (2 s since #715), which the bench counted as a block: 44 a match on Highline (master 21).
- **Measured** on 24 matches of Highline, before the bombs and the last katana distance: 6.1 captures a match with the new detours, 8.1 without (master 8.9). Whether the walk or the better armed defenders cost them was not settled: the user called off the comparison.

## The roll out of a big drop (the user, 2026-12-08)

A bot presses crouch within half of `ROLL_WINDOW` of the floor of a big drop
(`rollSoon()` in `physics/probe.ts`, called from `Bot.think`), so that it rolls
rather than lands hard, where the floor runs on along its way for the whole
roll; toward a jump's take-off straight ahead, the roll's first `ROLL_LOCK`
ticks are enough, as it jumps on out of the roll (`rollRoom()` in
`movement.ts`). On a floor too short (a stone, a pillar) it lands hard and
waits the stagger out before its next jump (`fly()`). Unit test:
`bot/roll.test.ts`. Not yet judged on bot matches.

## King of the hill (the main session on the user's delegation, 2026-12-19)

In mode `zone` a bot goes for the zone (`zoneOf()`), not the flags (`goalOf()`
hands over to `zoned()` in `goal.ts`; roles and places in `bot/zone/`, numbers
in `bot/zone/data.ts`). The room deals each team's roles once a tick
(`zoneSquad()`), again as bots come and go:

- **hold**: the bots up nearest the zone, all but `floor(n × COVER_SHARE)` (one
  of three or four, two of six). In the zone it walks from spot to spot of the
  mesh inside it (`spotIn()`: a new one once there or after `SPOT_TICKS`), with
  a short hop now and then (`HOP`), and fights as usual.
- **cover**: the farthest third, each at a post of the mesh `COVER_IN` to
  `COVER_OUT` metres past the zone's edge whose eye sees its middle
  (`coverPosts()`, cached a world), on its own side, picked by its place in the team from a list each team gets mirrored (`sidePosts()`); it watches
  the zone from there. While its team holds the zone, it makes for the nearest
  enemy within `ZONE_NEAR` of the middle ('defend').
- While the other team is in the zone, alone or contesting it, every bot goes in
  ('contest', urgent: the quickest way).

A blade or claws still run at an enemy close by, a low bot still mends, a bare
one still takes its home rack within `ARM`, and the racks are fetched only on
the way to the zone (`onWay()` measures to it). No station or bunker errand.
`BOTMATCH_MODE=zone` plays the bench in this mode; it adds each team's seconds
held, the rounds played to their end and each team's wins. Room test:
`bot/zone/zone.room.test.ts` (Highline: the Rooftops course's mesh has no way
to its middle). On the bench, survival's `calmAll()` turned blue's bots all
into xenomorphs at each match end, in every mode (fixed 2026-12-19): red held the
zone 173 s a match to blue's 109 (6 matches of 8 minutes); with the fix, 134 s
to 150 s (8 matches), within the noise. Still left: a bot respawns at the
spawn of its id (`respawn()`), and ids alternate red and blue, so the same
class of each team comes back at different spawns (6 to 18 m apart on
Highline's way to the zone).

## Assassination (the main session on the user's delegation, 2026-12-19)

In mode `assassination` a bot plays round the officer (`Sight.hit`: his id and
downs), not the flags: `BotHunt` (`bot/assassination/goal.ts`) takes over
`goalOf()` between `goal.ts` and `Bot`; roles and places in
`bot/assassination/`, numbers in `bot/assassination/data.ts`. The room deals
each team's roles once a tick (`hitSquad()`), by the bots' distance to the
officer (his base while he is down), a tie to the lower id, `KEEP` metres to
the bot that had the near role:

- **officer** (defenders): holds the spot farthest from the attackers among
  rings round his base (`holdSpots()`, `officerSpot()`: `SPOT_WALK` a metre
  walked, `SPOT_COVER` for a spot the nearest attacker cannot see), chosen
  again every `SPOT_EVERY` ticks, and watches the nearest attacker from it.
  Under `FLEE_HP` of his health he flees ('flee', urgent): to a pack within
  `FLEE_PACK` that he is nearer than every attacker, else to the farthest spot.
  He fights only when cornered: an attacker within `CORNER`.
- **bodyguard**: the `GUARDS` (2) nearest him stand `GUARD_R` metres from him
  toward the attacker nearest him, one each side (`GUARD_SPREAD`), facing
  that attacker. A blade or claws run at prey within `GUARD_HUNT` of the officer only.
- **intercept**: the other defenders run at the attacker nearest the officer
  within `INTERCEPT_R`, else wait `SCREEN` metres toward him ('screen').
- **hunt** (attackers): to the officer, whom they know where he is (the HUD's
  compass mark shows him to people).
- **engage**: the farthest `floor(n × ENGAGE_SHARE)` attackers (one of three
  or four) go for the nearest guard or interceptor.
- After each down of the officer, the attackers regroup ('regroup') at
  `regroupOf()`, `REGROUP` metres off his base toward theirs, for
  `REGROUP_TICKS`; no prey nor rack meanwhile.

A low bot still mends and a bare one takes its home rack within `ARM`; the
attackers fetch the racks on their way (`onWay()`). No station or bunker
errand. Before the officer is chosen they hunt as deathmatch's bots
(`alone()`). Room test: `bot/assassination/assassination.room.test.ts`
(Highline: rounds end both ways). `BOTMATCH_MODE=assassination` plays the
bench in this mode; it writes each round's winner and score (`rounds`) and the
officer's downs a match (`downs`). A match of 8 minutes ends a blue round at
most once (blue wins at the clock), red ones up to three times: count the
first rounds for a side's share.

Tuned on Highline's bot-only rounds (skills 0 to 7, three rounds each): red
won 16 of 16 with the officer within 24 m of his base and no regroup, 14 of 16
with deathmatch's hunt (before these bots); 13 of 24 with the numbers in
`data.ts`. On the bench (6 matches of 8 minutes), red won 7 rounds of 10,
1.7 downs a round, 1.5 falls a match; first rounds 3 to 3.

## Escort (the main session on the user's delegation, 2026-12-19)

In mode `escort` a bot plays round the VIP (`Sight.vip`: his id, whether he is
escorted, his route, his progress and where along it he stands), not the
flags: `BotVip` (`bot/vip/goal.ts`) takes over `goalOf()` between
`assassination/goal.ts` and `Bot`; roles and spots in `bot/vip/`, numbers in
`bot/vip/data.ts` (the rules' own in `vip/data.ts`). The room deals each
team's roles once a tick (`vipSquad()`), by the bots' distance to the VIP (his
comeback spot while he is down), a tie to the lower id, `KEEP` metres to the
bot that had the near role:

- **VIP** (red, no role): walks his route while a mate is within `ESCORT_R`,
  else stops and crouches; he never fights (`convoy()`, room/vip.ts).
- **bodyguard**: the `GUARDS` (2) nearest him, one `GUARD_AHEAD` on his way
  and one `GUARD_BEHIND` back, `GUARD_SIDE` to either side (`guardSpot()`,
  his way from `wayOf()`), facing the foe nearest him. From `LEG_NEAR` before
  a leg of the route (Highline's run-ups and leaps, `Route.legs`) a guard
  within `LEG_WITH` of him makes for its end (`landingOf()`) and keeps that
  way (`trails()`): after his place, it ran back to the run-up's start each
  time he moved. It mends, arms and runs at prey only within `GUARD_MEND` and
  `GUARD_HUNT` of him.
- **scout**: the other red bots, the k-th `SCOUT_AHEAD + k × SCOUT_STEP` on
  along the route (on the mesh: `routeSpot()`); within `HIGH_R` of its end,
  the high ground near the extraction (`highGround()`). Scouts fetch racks on
  their way (`onWay()`).
- While he is down, red holds his comeback spot, `HOLD_R` round it.
- **harass**: blue's nearest `floor(n × HARASS_SHARE)` go for the red bot
  nearest him.
- **ambush**: the others, the k-th by the route's point `AMBUSH_AHEAD + k ×
  AMBUSH_STEP` on, `AMBUSH_SIDE` off it where his eye cannot see and the
  route can be seen (`ambushSpot()`).
- Within `DEFEND_R` of the route's end, all of blue defends the extraction,
  `DEFEND_SPOT` round it ('defend', urgent).
- After each down, blue leaves him for `REGROUP_TICKS`: no prey, no harass,
  to its ambush (he died again at his comeback spot to the blades that had
  downed him).

In a fight, blue counts the VIP `VIP_FIRST` of its sight nearer, red a foe
within `NEAR` of him `VIP_GUARD` of it (combat.ts). Racks and packs as in CTF,
no station or bunker errand, cars as in king of the hill (the VIP boards
none). Room test: `bot/vip/vip.room.test.ts` (Highline: matches end both
ways). `BOTMATCH_MODE=escort` plays the bench in this mode: `rounds` holds
each round's winner and score (the VIP's progress in percents, his downs),
`downs` his downs a match, `progress` his mean progress a round. A red round
ends at the extraction, a blue one at the third down or the clock: count the
first rounds for a side's share.

Tuned on Highline's first rounds (8 bots, skills 0 to 7): with the guards'
spots taken off the route's point rather than his place (he spawns off the
route) blue won 8 of 8; with the legs taken together, 7 of 8; red's guards
fighting foes near him first and blue's regroup, 5 of 8 (most downs were
blades at a metre, twice at the same comeback spot). On the bench (6 matches
of 8 minutes, 2026-12-19): first rounds 3 to 3, all rounds blue 10 of 14,
84 % progress a round, 2.4 falls a match.

## The Dictator's fight (the main session's brief, 2026-12-20)

In mode `boss` a bot plays by the fight's phase (`Sight.boss`: the phase, his
id, his places, the map's ground and the match's seed), not the flags:
`BotBoss` (`bot/boss/goal.ts`) takes over `goalOf()` between `vip/goal.ts` and
`Bot`; the choices are pure functions in `bot/boss/`, the numbers in
`bot/boss/data.ts`, the palace's posts in its `GROUNDS`
(a map without one has his arena, `groundOf()`). `fight()` has three hooks
for it: `favour()` (a pull off a foe's score), `allRound()` (sight all round
past the throne) and
`duel()` (his own katana keys, pressed with no strafe).

- **Guards** (phase 1): the Dictator's have a halberd alone, and go straight for
  the nearest red (`bot/halberd/`), never for health, however hurt (the user, 2026-12-31).
  One with a gun would take health and its racks first, then its lane's posts
  north to south (`postOf()`: up the rostrum and along the gallery east and
  west, or behind the cover before the bunker then across the floor), each
  held `HOLD_MIN` to `HOLD_MAX` ticks, then the nearest red. A guard with no
  gun out (`closeIn()`) pushes at once.
- **Red** (phase 1): the nearest guard, its blades at him, its guns from
  `STANDOFF`. He, on his throne, is nobody's target (room/boss.ts `aloof()`).
- **Red** (saber, storm): counts him nearest in a fight, its blades `MELEE_R`
  behind him `MELEE_SPREAD` apart, its guns at 6 to 15 m on red's side,
  `DUEL_SPREAD` apart (`ringSpot()`), round the floor under him in the storm,
  its blades waiting `STORM_WAIT` off till he sinks (`waitSpot()`).
- **Red's reflexes** (`reflex()`, before any goal; `dodge.ts`): off a bolt's
  mark once its Persona's reaction has passed (`boltDodge()`), each mark
  weighed once, `MARK_SHARE` of the time and its Persona's `duck` more; out of the line
  of a heavy blow or a charge he winds up, weighed once each, `DODGE_SHARE` of
  the time and its Persona's `duck` more (`lineDodge()`); at him when he is
  stunned and it may execute him (`BossSight.take`): not in the first 5 s
  while a person is up, never on his last bar.
- **Red** (shell): round the arena's middle on red's side (`waitSpot()`), `ORBS_AT`
  off while he throws, then in to `GATHER_AT`, its blades to `BLADES_AT`, till
  `GATHER_WARN` before the next attack. Against his balls it looks `ORB_AHEAD`
  ticks ahead with the room's own `orbsOf()`, each `ORB_LOOK`: it stands, or runs the
  first of eight ways that meets none (`orbDodge()`), and jumps the waves
  (`orbJump()`). It weighs each burst once, after its Persona's reaction,
  `ORB_SHARE` of the time and its Persona's `duck` more.
- **The Dictator** (saber): the room picks his mark (`room/boss/saber.ts`, by
  `duelFoe()`: `DANGER` for one aiming at him, `LOW_PULL` for one low,
  `NEMESIS` for the person in `NEMESIS_SHARE` of the windows, `nemesisOn()`)
  and plays his heavy blow and his charge; his bot walks at that mark and
  fights nobody else: light cuts across `CUT_GAP` apart, the arc of energy now
  and then (`duelKeys()`), each cut held a tick where it would strike with his
  foe's and lock blades (`strikeIn()`); a step back when three reds stand
  round him (`retreatOf()`), `RETREAT_GAP` between two. In the storm the host
  moves him and calls his lightning: his bot presses nothing.
- **The Dictator** (shell): the host throws his balls: his bot presses nothing.

`BOTMATCH_MODE=boss BOTMATCH_MAP=palace` plays the bench with red's four bots
beside the lying bench player, each match cut at its end: `saberAt`,
`stormAt`, `shellAt`, `endAt` (seconds), `redWon`, `bossHp` (left of his
bar), `kneels`, `executions`, `struck` (the longest stretch of his blows on
one red with no 2 s without one, seconds), `redDowns` (`downs1` to `downs4`
by phase) and `idle` (a bot standing within a metre 10 s without a shot or a
swing, the phases he hardly walks in left out; `idlers` names them). With his
last bar empty he dies by himself 12 s later there: the lying player executes
nobody. Four benches of 6 matches (2026-12-24, his last phase still the bunker and its rockets), the first before a fix to the
xenomorph's bite (it could not execute him, and once skipped the storm):

| `BARS`                        | red wins | `endAt`                | storm       | bunker       | kneels | `struck`     | downs by phase    |
| ----------------------------- | -------- | ---------------------- | ----------- | ------------ | ------ | ------------ | ----------------- |
| 420 / 300 / 380               | 4 of 6   | 258 to 600 s, mean 422 | 2 to 140 s  | 108 to 265 s | 3 to 5 | 1.3 to 3.5 s | 8, 6.3, 0.2, 12   |
| 360 / 250 / 280               | 6 of 6   | 226 to 455 s, mean 366 | 34 to 114 s | 103 to 215 s | 3 to 5 | 1.3 to 3.5 s | 8, 4.7, 0.2, 12.2 |
| 360 / 250 / 230, denser storm | 6 of 6   | 206 to 513 s, mean 345 | 55 to 130 s | 66 to 167 s  | 3 to 5 | 1.2 to 3.5 s | 8, 4.7, 0.2, 8.5  |
| the same, marks weighed       | 6 of 6   | 248 to 468 s, mean 350 | 55 to 122 s | 88 to 159 s  | 2 to 6 | 1.2 to 3.5 s | 8, 4.7, 2.5, 7.2  |

With the stone shell in the bunker's place (2026-12-25), `BARS` 360 / 250 / 155: 6 of 6, 207 to 439 s,
mean 291; the shell, solid, 58 to 111 s, mean 73; `struck` 1.9 to 3.7 s; 7.5 downs in it.

Red loses to the clock alone (its players come back without end), so a
shorter fight is also one it wins more. The bunker's downs fell with its bar
and with `SPARE` on his rockets. A denser storm alone took no bot more: they
left every mark, until they weighed each (`MARK_SHARE`).

## The Jarl's fight (docs/JARL.md, 2026-12-25)

Red's bots leave a sweep's arc, the axe's line and a leap's mark, step back from the open hand, shoot at him
while he holds one of them, and close in when he rests, kneels or is bare-handed (`src/shared/bot/boss/jarl.ts`).

`BOTMATCH_MODE=boss BOTMATCH_BOSS=jarl BOTMATCH_MAP=landfall` plays the same bench on him, with `rageAt`, `landed`
(his blows) and `fed` (what his cuts gave him back). Two benches of 6 matches, on the placeholder arena:

| `BARS`    | red wins | `endAt`                | hunt, mean | rage, mean | kneels | executions | downs by phase |
| --------- | -------- | ---------------------- | ---------- | ---------- | ------ | ---------- | -------------- |
| 320 / 300 | 6 of 6   | 111 to 266 s, mean 173 | 76 s       | 97 s       | 4.3    | 1 each     | 2.8, 0.5       |
| 440 / 410 | 6 of 6   | 130 to 314 s, mean 233 | 110 s      | 124 s      | 6.5    | 5 in 6     | 4.3, 1.2       |

In his den (docs/JARL.md, "The den"), `BARS` 440 / 410 (2026-12-25): 6 of 6, 165 to 399 s, mean 258; hunt 144 s, rage 114 s;
6.5 kneels, 1 execution each; downs 3.3, 0.2. No bot stuck. `idle` 1.2 a fight: he himself, knelt with his last bar empty
(the bots execute nobody), and once a red standing in the open: not the ground.

RAGE made harsher the same day: too mild at 0.2 downs. His claws missed for want of turning: of 87 first cuts, 63 had
their mark in reach and 48 of those out of the arc. And the howl's 2 s of slowness ended with the act and the rest after it.
6 matches each, in the den, `BARS` unchanged; the hunt is the same in all, 144 s and 3.3 downs:

| `FLURRY.turn`, pace    | after the howl | red wins | `endAt`                | rage, mean | downs in RAGE |
| ---------------------- | -------------- | -------- | ---------------------- | ---------- | ------------- |
| 0.03, 4 m/s            | rest           | 6 of 6   | 165 to 399 s, mean 258 | 114 s      | 0 to 1, 0.2   |
| 0.07, 4 m/s            | rest           | 6 of 6   | mean 284               | 140 s      | 1.2           |
| 0.07, 5.4 m/s          | rest           | 6 of 6   | mean 274               | 130 s      | 1.2           |
| 0.1, 5.8 m/s           | rest           | 6 of 6   | mean 283               | 139 s      | 2.2           |
| 0.1, 5.8 m/s           | his next blow  | 6 of 6   | 191 to 449 s, mean 292 | 148 s      | 3 to 8, 4.8   |
| **0.07, 4 m/s** (kept) | his next blow  | 6 of 6   | 163 to 400 s, mean 264 | 120 s      | 2 to 4, 2.8   |

In the last row the bots no longer take the howl for an opening. The bench no longer counts as `idle` a boss beaten
(BROKEN): that flag was his last knee, 12 s long, which ends the fight as it runs out.

## The Dreadnought's fight (docs/DREADNOUGHT.md, 2026-12-25)

Red's bots go round to its back, blades at its hull and guns 9 m off, step out before it stamps, run behind a cover or ahead of
the gun's line, leave the missiles' marks and the charge's line, jump the rings and crouch under the laser, each weighed once
(`src/shared/bot/boss/dread.ts`).

`BOTMATCH_MODE=boss BOTMATCH_BOSS=dreadnought BOTMATCH_MAP=highline`, with `coreAt`; for every boss, `acts` counts the blows that
landed by act (`hit in …`). 6 matches of 9 minutes each, on the placeholder plaza, 90 m from red's base:

| `BARS`               | bots                  | red wins | `endAt`                | CORE starts, mean | downs by phase |
| -------------------- | --------------------- | -------- | ---------------------- | ----------------- | -------------- |
| 420 / 380            | blades out of reach   | 4 of 6   | 277 to 480 s, mean 390 | 219 s             | 4.7, 7.8       |
| 420 / 380            | blades reach its hull | 6 of 6   | 150 to 318 s, mean 212 | 107 s             | 2.2, 5.0       |
| **540 / 480** (kept) | the same              | 6 of 6   | 174 to 398 s, mean 258 | 136 s             | 3.2, 4.0       |

In its yard (docs/DREADNOUGHT.md, "The yard"), the same numbers, 6 matches: 6 of 6 won, `endAt` 160 to 410 s, mean 268, CORE at
145 s, downs 2.5 then 7.2, `stuck` 0.

A bot's blades and claws measured their reach to its axis, not to its hull, and never struck (`hullOf()` in `bot/combat.ts`).

## Kazehime's fight (docs/KAZEHIME.md, 2026-12-25)

Her priests keep their shrines. Red's bots hunt the priests, then break the shrines, strike her when she is down, keep inside the
eye, ride the updrafts up to her with their blades, and jump, side-step or walk to a door, each throw weighed once
(`src/shared/bot/boss/kaze.ts`).

`BOTMATCH_MODE=boss BOTMATCH_BOSS=kazehime BOTMATCH_MAP=seraphfall`, with `eyeAt`. 6 matches of 9 minutes each, in the placeholder
arena:

| `BARS`               | what changed                                          | red wins | `endAt`                | EYE starts, mean | downs by phase |
| -------------------- | ----------------------------------------------------- | -------- | ---------------------- | ---------------- | -------------- |
| 300 / 380            | as proposed                                           | 1 of 6   | 448 to 480 s           | 255 s            | 6.5, 12.3      |
| 260 / 380            | racks near red, 5 s of grace, knee damage when fallen | 2 of 6   | 318 to 480 s           | 186 s            | 7.3, 13.0      |
| 230 / 320            | longer pauses, feathers 1, air hits ×2, shrines 24    | 6 of 6   | 205 to 361 s, mean 273 | 160 s            | 5.3, 2.5       |
| **230 / 320** (kept) | pause 2.4 s in SUMMONING, priests stay nearer, dive 3 | 6 of 6   | 178 to 381 s, mean 283 | 149 s            | 4.3, 3.3       |

In her nave (docs/KAZEHIME.md, "The nave"), the same numbers, 6 matches: 6 of 6 won, `endAt` 191 to 371 s, mean 286, EYE at 172 s,
downs 4.2 then 2.3, `stuck` 0, no fall.

## Under a commander's order (the user, 2026-12-22)

For a bot with an entry in `Room.orders` alone; any other bot plays as before,
state for state.

- **Sure jumps** (`src/shared/bot/sure/`). A bot never falls when it jumps. Each
  tick after its step, falling, it looks along its flight: with no floor where
  its way means it to come down (`BotMove.comesDown()`), its speed is bent by
  `BEND` a tick at most into the arc that ends on the nearest edge of that floor,
  or of the floor it left. The physics still fly it, so it goes through no wall.
  It is put on the edge only when the arcs fail, a wall or a ceiling holds
  it, or it is about to die. A body in a stumble (a tackle, a bump, a hook, a
  shock, a blast) falls as anyone till it stands again. A car driven off an edge
  still falls. No link gets a `fails` from it.
- **The shortest way** (`src/shared/nav/short.ts`). `path(..., short)` counts a
  link at the seconds it takes, whatever came down off it, enters each portal on
  the line to the goal, and goes straight to the farthest point in sight over
  floor all along, a body wide. On its way it cuts to a farther point once in
  sight (`ahead()`), rather than go back for one it slid or vaulted past. At the
  wheel of a car it keeps the ordinary way, whose points follow the relief.
- **Stuck** (`unstick.ts`), it plans the shortest way again, then steps aside,
  and only then takes the routes in turn.
