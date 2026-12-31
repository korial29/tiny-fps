# Weapon

The user's direction, 2026-11-06: a first gun, taken near the spawn. It is
inspired by the Halo plasma pistol: a curved alien sidearm, violet metal with
cyan glow strips. It fires lasers at a high rate, with an ammo counter and
recoil. Players have 5 HP, and 5 hits put a player down. Health packs are spread
over the map and give 2 HP each. A hit plays a hit sound to the shooter, as in
Quake 3. Everything stays procedural, with no assets. The client budget is
raised to 48 KB (the user, 2026-11-06).

## Ranks: conquest only (the user, 2026-12-16)

Ranks, XP and the rank's weapons apply in conquest alone: its rooms set `Rules.ranked`
(`rulesOf()` in `src/client/conquest/state.ts`). Every other room (capture the flag, deathmatch,
survival, online or local) plays as this file says: weapons on the racks, lost on going down, the
deathmatch pistol, ammo packs as below.

In a ranked room a player's permanent rank, from 1 (Recruit) to 10 (General), comes with the join
(`{ t: 'join', rank }`, clamped, 1 by default; a bot's from `Rules.botSkill`, `botRank()`), and
the roster carries it for everyone (`PlayerInfo.rank`, and `ranked: true` for the room). Every
spawn and respawn gives the rank's weapons full, its health and its armour (one point at rank 2, 2 at 5, 3 at 9: `armorOf()`,
`piecesOf()`; the user, 2026-12-17)
(`kitOf(role, def, rank)` and `grant()` in `src/shared/rank/index.ts`; the numbers in
`src/shared/rank/data.ts`):

- Marine and astronaut: pistol 1, laser rifle 2, laser sabre 3 (the user's choice; a katana before 2026-12-31), flak shotgun 5,
  rail gun 6, rocket launcher 7.
- Ninja: katana 1, shuriken 2, yumi 3, bombs and smoke bombs 5, kusarigama 6, repeating crossbow 7 (2026-12-31; not the tactics' squads, `SQUAD_UNLOCKS`).
- Hunter: wrist blades and pistol 1 (the user, 2026-12-23), wrist laser 2 (2026-12-30), disc 5, harpoon 6, shoulder cannon 7 and with it the wrist laser's rockets (2026-12-30).
- Xenomorph: claws only.
- Health: +2 at rank 4 and +2 at rank 8 (`hpMaxOf()`): the fifth bit of hp is bit 7 of the
  snapshot's `ram` byte.

A ranked room lays no armour vest either (`vestsOf()`): the rank gives the armour, full at every
respawn; the super armour plates stay. It lays no rack (`World.ranked`: `racksOf()` gives none to the pickups, the bots and the
client's drawing), lays `WorldDef.rankPlates` (Seraphfall's forge islets), keeps the class for a
whole match (a new one on the end screen only, the looks at any time), and an ammo pack fills every
weapon of the rank he carries back to what the spawn gives (`refill()`). The client shows the XP
bar, the insignia and the rank panel there alone (`TinyFpsOptions.ranked`, the roster's word).

## Rules

Rule / Value

- Health: `HP_MAX` 5, a hit takes 1. No friendly fire. No regeneration.
- Gun: Taken at either team's rack (`TeamDef.rack`, within `RACK_R`; every rack
  serves both teams, the user 2026-11-24) with `AMMO_MAX` 60 shots. The rack
  fills on arrival only: stepping into the circle loads `AMMO_MAX` once, staying
  gives nothing more, and leaving and coming back loads it again
  (`PlayerState.rack` tells he is inside, on the wire). Lost when going down.
  `ammo` is -1 without it.
- Fire: Hold | Two hands, like a rifle (the user, 2026-11-07). The right hand
  holds the grip and the left closes round the front grip (`fore()`,
  `foregrip()`), its thumb up toward the barrel and the elbow down and out. The
  gun sits nearer the middle and the chest than the pistol so the left arm
  reaches: `RIFLE` in `body.ts` in first person, and shouldered on the runners
  (`shouldered()` in `gun.ts`, `stance()` in `soldier.ts`, the user, 2026-11-10:
  it hung across the belly): the butt plate in the hollow of the right shoulder
  (`POCKET`), the barrel along the look, the trunk turned behind it and leaning
  with its pitch (`carried()`: `BLADED` at least, then as far as it takes for
  the left wrist to be `BENT` from its shoulder, `LEAN`), so both elbows are
  bent and no collarbone turns to reach (the user, 2026-11-10: the arm stretched
  and pulled the shoulder out), and down and across at the low ready (`LOW`) in
  a sprint when not firing. The shoulder plates stay on the shoulders
  (`capped()` in `skin.ts`: a share of the upper arm's swing, none of its turn
  about itself). Its shots are seen to leave from the muzzle as drawn
  (`Runner.tip`, `Renderer.muzzle()`, `combat/index.ts`). Before this, the front grip
  was 13 cm out of the left arm's reach. `stance()` in `soldier.ts` poses a
  runner, and tests check that the left palm sits within 1.5 cm of the front
  grip.
- Recoil: A view kick of `RECOIL` up per shot, on the client. The kick is in the
  pitch the inputs carry, so the host aims where the player sees. Sustained fire
  climbs.
- Down: At 0 HP the player lies down for `DOWN_TICKS` (2 s) and cannot move or
  fire. A carried flag drops where he fell, with the tackle's 2 s lock. Then he
  is back at a team spawn with full health and no gun.
- Health packs: `WorldDef.packs`, with the ammo packs and the rail cells up to
  `PACK_BITS` (48). Within `PACK_R` a pack gives `PACK_HP` (2) up to `HP_MAX`; a
  player at full health does not take it. It is back after `PACK_BACK` (20 s).
  `Snapshot.packs` holds the bits of the packs that are there: 48 bits on the
  wire (u16 then u32), read with arithmetic since the bitwise operators stop at 32.
- Tackle: Unchanged; it works with or without the gun.
- Bump (the user, 2026-12-11): a dash's burst or a slide into an enemy with no
  flag staggers him in the tackle's stumble, and no shot, reload, swing, switch,
  throw or charge works while it runs (`bump`); a charge under way is dropped.

The gun state (`hp`, `ammo`, `cool`, `down`, `shots`, `hits`) is in
`PlayerState`. A shared step fires it from the inputs, so the client predicts
its own shots and ammo exactly. Hits and damage are the host's. The `shots` and
`hits` counters (u8, wrapping) go on the wire, so every client flashes the
others' muzzles, and the shooter hears a hit when its `hits` changes.

## Steps

Step / What changes

- 1 / Rules on the host: `gun.ts`: the shared trigger (cooldown, ammo, shots
  counter) run with every input on the host and in the predictor, and the
  hitscan against rewound others. Damage, going down, respawn, flag drop, racks
  and packs in the room. The inputs carry `KEY.FIRE` (keys go to 9 bits); the
  snapshot carries `hp`, `ammo`, `down`, `shots`, `hits` and `packs`. Racks and
  packs placed on HIGHLINE and ROOFTOPS.
- 2 / Gun and feedback: The gun model, a procedural curved pistol in the right
  hand of the own body and of every runner. Laser beams with a muzzle flash and
  impact sparks. The recoil kick. A down pose and a fade for a fallen runner. A
  HUD with health pips and an ammo counter, and a hurt flash. Sounds: the laser,
  the Quake 3 style hit sound, hurt, down, gun and pack pickups. Rack and pack
  models on the map. Fire on the left mouse button.

Steps 1 and 2 are done.

## Fixes after the first play (the user, 2026-11-06)

- The gun is aligned with the shot: its barrel points where the laser goes, and the laser leaves its muzzle.
- The gun's top is smooth, and it shows the ammo count on its back, glowing digits facing the player.
- Ammo packs are spread over the map (`WorldDef.ammo`): within `PACK_R` a player
  with the gun and fewer than `AMMO_MAX` shots takes `AMMO_PACK` (20) shots, up
  to `AMMO_MAX`. A player without the gun does not take it. It is back after
  `AMMO_BACK` (10 s; the user, 2026-11-08). On HIGHLINE there are 20: nine per
  half (two on the Spine, four in Midtown, three on the Lowline), mirrored, and
  a pair in the plaza. Their bits follow the health packs' in `Snapshot.packs`.

## The electric katana (the user, 2026-11-06)

The ninja's alone since 2026-12-31: a marine's is [the laser sabre](#the-marines-laser-sabre-and-shield-the-user-2026-12-31), by the same rules.

A second weapon: a katana with a cyan electric glow along the blade. Its cut
depends on the direction key held: a thrust, a cut across or a slash from above.
The client budget is raised to 56 KB for it (the user, 2026-11-06).

Rule / Value

- Pickup: Taken at either team's katana rack (`TeamDef.blade`, within `RACK_R`),
  next to the gun rack. No ammo. Lost on going down, with the gun.
- In hand: A player carries both. `KEY.BLADE` says which one he wants in hand: 1
  the gun, 2 the katana, the wheel swaps. Without the gun the katana is in hand
  whatever the bit says, and it stays in hand through a swing, so a cut that
  started always strikes. `PlayerState.wield` is the result of the step.
- Cuts: FIRE with the katana in hand starts a cut when the last swing is over
  (`swing` 0), unless the hands are busy (a hang, a climb). LEFT or RIGHT alone
  cuts across from that side, else FORWARD thrusts, else it slashes down. The
  numbers per cut are in `CUTS`: thrust 2 HP, 2.4 m, a narrow line, 0.4 s;
  across 2 HP, 1.9 m, a wide arc, 0.5 s; slash 3 HP, 1.9 m, 0.6 s.
- Hit: Host only, on the strike tick, against the enemies as the attacker saw
  them (`Room.rewind`). Every enemy in the cut's reach and arc is hit, and the
  attacker's `hits` goes up once.
- Shock: A hit that does not put the enemy down shocks him: a stumble of
  `SHOCK_TICKS` (0.4 s), thrown `SHOCK_KNOCK` the way the blade goes (a thrust
  and a slash along the attacker's look, a cut across toward the side it ends
  on). `zap` tells the client it is a shock, not a tackle: no tackle banner. It
  does not drop a carried flag; going down does.
- On wire: `blade`, `wield`, `zap` in the top 3 bits of the gun field (bits 21,
  22, 23). One byte more per player (46): bits 0-5 `swing`, bits 6-7 `cut`. The
  input keys take 10 bits.

`gun.ts` `step()` runs the katana with the gun: the rack, the choice of the
weapon in hand, the swing timer. It returns which weapon struck on this step, so
the host resolves a shot or a cut. Both are predicted by the client exactly; the
hits and the shock are the host's. `step()` returns `STRIKE.NONE`, `STRIKE.SHOT`
or `STRIKE.CUT` (gun.ts); `blade.ts` has `cutOf(keys)`,
`strike(world, attacker, foes)` and `knock(attacker)`.

Step / What changes

- 3 / Katana rules: `blade.ts`: the cut a key set gives, and the strike test.
  `step()` with the katana, the room's strike, the damage and the shock, `zap`.
  The wire. Katana racks on HIGHLINE and ROOFTOPS.
- 4 / Katana and feel: The model: a slightly curved blade with a cyan glow and
  crackling arcs, a round guard, a wrapped grip, in the own right hand and in
  every runner's. The three cuts in first person and on the runners, a glowing
  trail. The electric hit: sparks, the shocked runner crackles. Sounds: draw,
  swing, electric hit. HUD: the weapon in hand. 1, 2 and the wheel. The katana
  rack on the map.

Step 3 is done: racks on HIGHLINE (47, 26, 231.5 and its mirror) and ROOFTOPS
(13.5, 10, 69 and 14.5, 12.4, -1.2), 2.5 m from the gun rack.

The racks stand on the armoury (the user, 2026-11-07): on HIGHLINE a plinth 1.5
m high in the team colour, past the flag ahead of the spawns, with the gun rack
at (30.75, 27.5, 217) and the katana rack 2.5 m from it, and their mirrors. They
are in sight from the spawns, and a player takes them by running there and
jumping up, as in the Hunger Games: `PICK_H` keeps the roof under them out of
reach. ROOFTOPS keeps its racks on the spawn roof.

Step 4 is done: `katana.ts` (the model, its hold and the cut keys in camera
space), `katana/trail.ts`, the cuts in `body.ts` and `soldier.ts`, the rack in
`render/props.ts`. The weapon choice is in `play/input.ts`, the shock beat in `play/beats.ts`,
the sparks and crackle in `beams/tracer.ts`. With empty hands the own arms hang
out of view and swing with the stride (the user, 2026-11-06).

## A longer katana, two hands, limb cuts (the user, 2026-11-06)

The katana gets longer, is held in both hands and swings wider. The cut that
puts a foe down takes off the limb the blade crosses. The limb cut is only
drawn: it changes no rule.

Rule / Value

- Blade: About 1 m from the guard to the point (was 74 cm), with a grip long
  enough for two hands with a gap. Reach is 0.25 m longer (`CUTS`).
- Hands: Both hands on the grip, in the guard and in every cut, in the first
  person and on the other runners.
- Swings: Longer (`CUTS`: 28, 34, 34 and 40 ticks), with a real wind-up (out at
  the side, above the head, a pull back for the thrust) and a full
  follow-through. The strike still passes the middle of the view.
- Limb: `limbOf(p, f)` in `blade.ts`: where the cut crosses the foe's body. The
  blade's line runs along the look from the chest, so a level cut meets the
  arms. Thrust and the cuts across: its height at his distance, as a share of
  his height. Above `NECK` the head, below `HIPS` a leg, else an arm. The side
  is the one the blade meets first: for a cut across, the side it comes from;
  for a thrust, the side where the line enters his body. A thrust within
  `MIDLINE` of his middle at arm height takes nothing. A slash takes the head
  within `MIDLINE`, else the arm on the side where it enters.
- State: `PlayerState.lost` (`LIMB`) is set by the room when a cut puts a player
  down, and cleared when he is back up. Shots never set it. On the wire: a new
  byte at the end of the player record (47 bytes), bits 0-2.
- Look: The limb comes off at its joint with the body (head at the neck, arm at
  the shoulder, leg at the hip) as a separate piece that falls, bounces and lies
  on the roof until the body is gone. Both cut faces are capped and glow
  red-orange, cauterized; cyan sparks burst at the cut and the stump spits a few
  more for a second. No blood.

Steps:

5. Rules: `limbOf()` and its tests, `lost` set in `Room.cut()` and cleared on
   respawn, the wire byte. The longer `CUTS` numbers are in the contract.
6. Katana: the longer blade and grip in `katana.ts`, the two-hand guard and the
   wider cut keys, in the first person (`body.ts`) and on the runners
   (`soldier.ts`).
7. Limb cuts: the severed piece (the skin's triangles of the limb's joints, see
   `skin.ts`), its fall, the caps and the sparks, drawn for a runner whose
   `lost` is set.

Steps 5, 6 and 7 are done. The blade is 1.0 m with a 26 cm grip, the left hand
14 cm behind the right; the runners hold it in a swordsman's middle guard (the
user, 2026-11-10: stand like a samurai; before, upright before the right
shoulder): both hands on the grip before the navel, the blade rising ahead to a
foe's throat (`CARRY` in `soldier.ts`), the right foot forward, the left heel
up, the knees soft and the back straight (`KAMAE` in `gait/constants.ts`);
running, the legs stride and the hands stay in the guard. The cuts start from it
and come back to it. The skin is split along the rings where each limb's loft
meets the trunk (`cut()` in `skin.ts`), and `ragdoll/limbs.ts` throws and lands the
piece.

## The hold, like Jedi Knight 2 (the user, 2026-11-07)

The user found the katana badly held and the arms twisted, and pointed at Jedi
Knight 2's first-person saber fights. Measured before the fix: the wrist turned
up to 127° against the forearm and bent up to 171°, and the elbow twisted up to
177°. The hands were placed from the blade alone, both with the right hand's
turn, so the mirrored left hand held the grip backwards, and the arm only swung
the shortest way to them.

- `wield()` in `body/wield.ts` places one arm on the grip for both the own body
  and the runners. The hand comes first: its axis leaves the handle on the
  shoulder's side, the thumb along the handle. The elbow goes where the forearm
  carries on that axis, and it is a hinge. The forearm's turn about itself is
  split half at the elbow, half at the wrist.
- The guard holds the hands low, at the bottom of the view, the blade leaning
  forward: more blade than hands (the user, 2026-11-07).
- The cuts swing the whole arms (the user, 2026-11-07: "the moves start from the
  wrist only"). The hands go round a wide arc with the blade pointing out along
  it: over the left shoulder, across the middle and out low to the right for the
  cut from the left (40 to 55 cm of travel), above the head and down to the
  bottom of the view for the slash, back to the right hip and out for the
  thrust. The cut from the right is written apart, shorter on its wind-up, where
  the left arm reaches across the chest. Every key keeps both grips within 0.6 m
  of their shoulders, so the arms reach them standing and running.
- The wrists do not bend at all (the user, 2026-11-07: "the wrists still bend;
  arm movement only", after a slow-motion video of real cuts). `clasp()` in
  `body.ts` holds the katana and both fists as one rigid piece: each hand at a
  fixed turn about the handle, its forearm carrying on along its fingers, so
  each elbow is a forearm's length back from its wrist. The piece goes the least
  way from where the cut puts it (a radian of the blade weighing as 10 cm of the
  hands) to where both elbows are an upper arm's length from their shoulders:
  two equations in six unknowns, a few Gauss-Newton steps. The shoulders shrug
  first (`shrug()`), so the solve sees them where they end. Both wrists stay
  within a degree of straight through every cut, in the first person and on the
  runners; the cut keys' hand positions were searched for it, and the strikes
  aim level again.
- The body moves with the cut (the user, 2026-11-07: "only the forearms move").
  `trunk()` in `katana.ts` gives the trunk a twist, a bend and a lean through
  each cut, 0 in the guard. The chest takes 60 % of it and the waist 40 %. A cut
  across coils toward its wind-up and unwinds hard through the strike (±0.55
  rad). A slash arches back, then folds over. A thrust draws the right shoulder
  back, then drives it out with a lean into the point. The body on its feet
  turns `SWAY` (20 %) of the twist. The runner's hands go round with the whole
  twist; in the first person the view turns `SWAY` of it and the hands 30 %
  more, so they stay on screen. The bend stays the trunk's own, so a strike
  stays on the crosshair. `wield()` raises the clavicle with a hand over the
  shoulder and brings it forward with a long reach.

## The blade stays in the plane of the cut (the user, 2026-11-08)

The user saw the wrist bend and the blade swing out sideways in the cuts: "the
katana stays straight ahead, the arms and the chest go with the cut, the wrists
do not move; a diagonal is fine". Two causes:

- The keys gave the blade its own direction, which turned round the hands: back
  over the head, then out level to the right after a cut across.
- `clasp()` turned the blade freely to reach the arms' length (a radian weighed
  as 10 cm of the hands): up to 0.6 rad out of its line.

The fix:

- `swung()` in `katana.ts` keys the cuts by the grip alone. The blade lies in
  the plane of the cut, `WRISTS` (1 rad) above the line from the shoulders to
  the grip, so it rises and falls with the arms.
- The planes: upright for the slash and the leap, leaning 0.7 rad for the cuts
  across (now diagonals, from high on one side to low on the other), 0.85 rad
  for the arc's cut. The arc's cut from the right goes half as far on the far
  side (`FAR`, and `BACKHAND` for the plain one), where the right arm reaches across the body. A test fails if the
  blade leaves its plane, lies out level to a side or points back.
- `clasp()` now weighs a radian of the blade as 3 m of the hands: the hands
  move, the blade keeps its line. `GUARD` and the runners' `CARRY` became the
  hold the old solve drew, so the guard and the carry do not change.
- Left as it is: in a cut from the right, the left elbow comes up into the left
  of the view at the strike for a few frames.

## Kenjutsu cuts that flow (the user, 2026-12-26)

The user found the cuts unreal and isolated, and chose realistic kenjutsu: a
short wind-up, a very fast cut led by the hips and the feet, a clean stop, a
calm return to the guard.

- Rule: cuts chain. A press during a cut, once its wind-up is over, asks for the
  next, which starts on the step the first ends: left, right, down, left; a
  thrust, then left; a special counts as its base cut (`chained()`,
  `shared/blade.ts`). The direction keys pick the first cut only. Same pace,
  damage and reach. Not the Hunter's blades; bots do not chain.
  `PlayerState.chain` travels in bit 6 of the charge byte while the katana is in
  hand, so the snapshot keeps its size.
- `katana/keys.ts` and `katana/trunk.ts` key the four plain cuts that way: the
  blade comes down in about four ticks round the strike, settles a centimetre or
  two, holds, and goes back slowly. The specials keep their keys.
- In his own view the plain cuts have keys of their own (`katana/own/`, the
  user, 2026-12-26: fluid, ample, realistic; the blade may leave the screen):
  splines in ticks, one peak of speed at most 33 m/s, the ends of the arcs out
  of the view, the view rolling with them (`Body.tilt()`), the trunk going
  forward under the eye behind the thrust (`Keys.lunge`). A heavy
  cut, an execution, a lock's break and the Hunter keep the shared keys.
- The body leads the blade (`LEADS`, `katana/flow.ts`): hips, waist and chest
  before the hands, neck and head after them. A runner standing still steps in
  with his front foot (`katana/step.ts`).
- A chained cut (`PlayerState.chain`) leaves by its `out` track into the next
  cut's link pose (`LINKS`), and the next one comes in by its `into` track, so
  the blade does not go back through the guard. The keys run past the hand-over
  on both sides, which keeps its speed. What is left over by a late press or by
  the hit's hold wears off over the first fifth of the new cut.
- `katana/chain.test.ts` holds the hand-over of every cut, in both views, at the
  marine's pace and the ninja's, for early and late presses.
- The ribbon of light (`katana/trail.ts`) covers the cut alone (`stroking()`,
  `katana/progress.ts`), never the wind-up's turn. The blade goes over a metre
  between two frames: the body is posed again at up to four shares in between, and
  the ribbon curves through them.
- In his own view the trunk turns less to the right than the others see it, and
  opens early under the cut from the right (`bentOwn()`): the left sleeve stays
  low and a part of the blade in view.
- Cameras: `npm run shots -- --target katana-chain`, `katana-slash` and `katana-arc`
  (`--frames 72 --warmup 40`).

## The step in (the user, 2026-12-26)

So that cuts miss less, a plain cut of the katana, chained ones too, that starts
on the floor steps toward the nearest foe before him (`stepIn()`,
`shared/gun/lunge.ts`).

- `STEP_IN` 0.9 m at most, down to `STEP_NEAR` 1.7 m between the two centres. It
  fades over `STEP_FADE` 1 m past that reach and dies out at `STEP_ARC` 0.5 rad
  off the look (`shared/constants/blade.ts`).
- It turns no look and never steps off an edge. None while drawing back,
  stumbling or off the floor, none for the Hunter's blades or a boss. Damage and
  pace are unchanged.
- The host and the prediction read the foes from the crowd's soft bodies
  (`Body.foe`, `crowd()`); the wire does not change.

## Wider swings, special cuts, the curve (the user, 2026-11-07)

The user asked for even wider swings with the arms, a special move on a double
click (a full turn while cutting for the cut across, the others left to us), and
the blade's curve the right way round.

- The curve: the point rises toward the spine and the edge is on the outside of
  the curve, as on a katana. In the guard the spine faces the wielder, so the
  blade curves slightly toward him.
- Wider: the first-person trunk turns toward the hands (0.6 rad per metre of the
  grip off the guard, `body.ts`), as the runners' already did. The shoulders
  follow and the keys go further: the cut across travels 64 cm, and the slash
  rises higher.
- G or the right button held raises the guard (`KEY.GUARD`, `gun/guard.ts`; the user,
  2026-12-26): a cut from within `GUARD_ARC` of the look takes nothing and pushes him
  back, a charged one goes through; up for `GUARD_PARRY` ticks at most, it parries and
  the attacker stumbles `OPEN_TICKS`. He walks at `GUARD_PACE` and does not sprint.
  Pressed twice within `DOUBLE_CLICK_MS`, either sends one step with `KEY.SPECIAL`
  (`play/input.ts`): with the katana in hand and no swing running, it cuts the
  energy arc, `ARC_L` with LEFT alone held, else `ARC_R`, whatever else is held.
  A double left click (`DOUBLE_CLICK_MS`, 300 ms) sends one step with FIRE and
  `KEY.SPECIAL` with the katana in hand alone (the user, 2026-12-03; with any
  other weapon it is two plain clicks): the keys pick the
  special of their cut, the cut plus `SPECIAL_CUT` (lunge, arc, leap). A press
  during a swing does nothing: no cut is turned into its special any more (the
  xenomorph's tail still is, `SPECIAL_LATE`).

Special / Keys / Rule

- Lunge / W: 36 ticks, strikes at 12, reach 3.2 m, 3 hp. From a floor he is
  thrown along the look at `LUNGE_SPEED` (13 m/s) for a dash's burst; it spends
  the dash. Drawn back deep to the hip, then the arms straight out, held through
  the throw.
- Arc / A or D: 46 ticks, strikes at 20 (the user, 2026-11-08: it replaces a
  spin). A heavy cut down across: raised high over the shoulder on its side,
  down through the middle, out low on the other. The blade strikes no one. At
  the strike it throws an arc of energy (`wave()`, plasma.ts) from the eye along
  the look: `ARC_SPEED` (24 m/s), `ARC_RANGE` (15 m) at most, stopped by the
  first brush, and it meets a body `ARC_R` (0.6 m) off its line. The foe it
  meets takes 3 hp. If he stays up he is floored: a stumble of `FLOOR_TICKS`
  (63) with `zap`, thrown `ARC_KNOCK` (7 m/s) along its flight, and he drops the
  flag. While `floored()` (the stun over `SHOCK_TICKS`, about 0.65 s) he lies
  down and his keys do not move him; the last 0.4 s is a shock's stumble while
  he gets up. One it puts down loses the limb a cut across along its line would
  take. Drawn as a cyan crescent tilted the way the blade came down.
- Leap / none: 58 ticks, strikes at 40, reach 2.4 m, 4 hp. From a floor he jumps
  `LEAP_SPEED` (7.5 m/s, 1.4 m up): the arms raised high through the jump, the
  blow down just before the landing.

The cut is 3 bits on the wire (bits 6-7 of the swing byte and bit 3 of the
`lost` byte), the keys 11 bits. A special goes as its base cut for the limb it
takes off.

## Saber locks (the user, 2026-11-07)

After Jedi Outcast: when two foes cut at the same time, the blades lock; the
faster clicker wins.
The user chose: the loser is hit and thrown back, and a lock needs the two cuts
at the same time, face to face.

Rule / Value

- Trigger: `crossing()` in `blade.ts`, when a cut strikes and reaches a foe who
  swings the katana too: his strike is within `LOCK_WINDOW` ticks (9, 0.15 s) of
  now, before or after, each is in the other's reach and faces him within
  `LOCK_FACING` (0.9 rad), and neither is locked. The room locks both: no cut
  lands, the swings stop, they stand still. Specials count.
- In it (the user, 2026-12-04: no one gets out before it is settled): `step()` keeps the locked player
  where he is with the katana or the Hunter's blade in hand and starts nothing, whatever the keys. Each
  FIRE press counts one `pushes` (a press, not a hold: `pressed` keeps the last step's FIRE). `lock`
  runs down from `LOCK_TICKS` (120, 2 s; the user, 2026-12-11: 5 s → 2 s, #715) to 1 and waits for the host. Bots click too (`clicks` in
  `bot/persona.ts`).
- Gap: They close in to `LOCK_GAP` (1 m, times their mean size) over the first 20 ticks, each half the
  way (`close()` in `room/melee.ts`), so that shots meet the bodies as drawn. One with no floor there
  stays.
- Ends: Once both have had their ticks (one waits for the other's late inputs `LOCK_WAIT` at most), the
  one with the most presses wins: the other takes `LOCK_HP` (3), which kills him if he is too weak, or
  the katana's shock thrown along the winner's look. A tie throws both apart at `LOCK_KNOCK` (12 m/s),
  unharmed. It also ends when the other goes down or leaves.
- Wire: 4 bytes a player: `lock` (its high bit in `exec`'s byte), `foe` with `pressed`, `pushes`,
  `exec`. The own lock is predicted from the snapshot on: the hold, the presses, the counting.
- Feel (`src/client/duel/`; the user, 2026-12-04: a physical struggle): the rules leave the two up to
  3 m apart, so they are drawn closed in on each other (`near.ts`), or the foe alone in the own view.
  `clinch.ts` keeps where the blades cross, on springs that each press of either knocks on and back,
  the same for both, so that the blades meet in an X whoever holds them. `wrestle.ts` puts the body
  behind the blade, the hips first, then the chest and the head: the one ahead leans over the other,
  who bends backward; `feet.ts` shuffles the feet. `own.ts` is the same from the own eyes. The winner's
  blade goes on through in a cut down. The sounds (`cues.ts`, `sfx/layers/duel.ts`): a clash, the
  blades grinding, a heave a press, a break for the win, a burst for the tie. The HUD shows a
  tug-of-war gauge under the crosshair, with CLICK! and the seconds left.

## The charged shot (the user, 2026-11-07)

Held, the gun's button charges a shot, and letting go fires it. A full charge
spends 5 shots and puts any foe down. A gauge under the ammo counter shows the
charge. The client budget goes to 60 KB for it (the user, 2026-11-07).

Rule / Value

- Trigger: FIRE held with the gun, the cooldown over and a shot left, counts
  `charge` up to `CHARGE_TICKS` (60, 1 s), and holds it there. Letting go fires
  one ball. A tap is a plain shot, on its release; tapping can fire every 8
  steps (the cooldown, 7, then a press). There is no more full auto.
- Strength: `powerOf(charge)`: 1 under `CHARGE_TAP` (10 ticks), then up to
  `CHARGE_MAX` (5) at `CHARGE_TICKS`, and no more than the shots left. The ball
  spends that many shots and takes that much health: 5 is `HP_MAX`, a one-shot.
- Drops: The katana in hand, a hang or a climb, no shot left, going down or the
  end of the match drop the charge without a shot.
- Wire: `charge` is a byte at the end of the player (48 bytes), so the own
  charge is predicted exactly. A ball carries its `power` (11 bytes a ball).
  `power` on the player is the last shot's, set by the step that fires, and is
  not sent.
- Feel: The gauge on the gun's screen, 5 cells under the digits, lights once a
  press is more than a tap: cyan as it grows, all orange at the full charge.
  While it charges the gun shakes (4.5 mm at the top) and an orange light swells
  at its muzzle, the others' too (the user, 2026-11-07). The charged ball and
  its flash are orange and up to twice the size; the shot kicks the view up to
  3.4 times as far and the gun back 3 times; a long deep blast (`SOUND.BLAST`,
  0.55 s) plays under it.

## Plasma balls (the user, 2026-11-06)

The gun stops being a hitscan laser: like Doom's plasma gun it fires glowing
balls that fly, so a shot is led and can be dodged. Its sound gets much deeper,
like the Doom 3 plasma rifle.

Rule / Value

- Shot: Unchanged trigger (`GUN_COOLDOWN`, ammo, `shots`, recoil). Each shot is
  a ball from the eye along the look at `PLASMA_SPEED` (40 m/s), radius
  `PLASMA_R`, for `GUN_RANGE` m.
- Hit: The host moves every ball each tick as a swept sphere: it bursts on the
  first brush (`ray`) or enemy body (a cylinder of `PLAYER_R` + `PLASMA_R` and
  the body's height) on its way that tick. An enemy hit takes 1 hp and counts in
  the shooter's `hits`. Teammates, the shooter and players lying down let it
  through.
- Lag: A ball starts where the shooter saw it start: the host advances a new
  ball by the shooter's lag (the input's view tick to now, at most 12 ticks),
  testing the brushes and the others as they are now over that stretch.
- Wire: The snapshot carries the balls in flight, at most `PLASMA_MAX`: an id
  (u8, wraps), the shooter's id, where it is and where it goes, and one last
  time with a burst flag where it burst, so that every client draws the burst.
- Own balls: The shooter's client spawns its own ball at once when its predicted
  step fires and flies it itself; the host's copy of it is used only for its
  burst.
- Look: A blue-white glowing ball with a soft halo and a short trail, lighting
  what it passes if the renderer can afford it; a bright splash of light and
  sparks where it bursts. The muzzle flashes blue.
- Sound: A plasma shot that falls from the treble to the bass, a square and a
  saw a few hertz apart for a flanger's sweep over a short thump (the user,
  2026-11-07, after a deep Doom 3 style one), and a wet electric splash at the
  burst, placed in the world.

Done: `plasma.ts` (`launch()`, `fly()`: the swept sphere against the brushes,
`ray()` grown by `PLASMA_R`, and the enemy cylinders), the balls in `Room` (lag
capped at `PLASMA_LAG` 12 ticks, flown against the others as they are now; a
ball is named by its shooter's id and his `shots` after the shot), 10 bytes a
ball after the flags (a count byte, only when any flies), a burst sent once more
since every snapshot reaches every peer. The client (`balls.ts`) flies its own
balls from the predicted shot along the host's line and to the same wall, takes
the host's copy only for a burst short of the wall, and draws the others'
INTERP_DELAY late, eased out of the muzzle in 0.12 s. `beams/index.ts` draws them, the
blue flash and the splash with sparks and lights; the laser beam is gone. The
burst plays `SOUND.ZAP` until `SOUND.SPLASH` and the deep shot land in `sfx.ts`.

## The rail gun (the user, 2026-11-07)

A third weapon that slows the enemy it hits and takes 1 health a second. The
user chose: the drain lasts 3 s and a new hit starts it again, a third rack with
key 3, and the client budget goes to 64 KB.

After the first try (the user, 2026-11-07), it became a Tesla gun:

- a barrel with two electrodes and an arc between them;
- a continuous bolt while the button is held, until the lightning runs out;
- the ammo counter in the gun's own colours;
- an enemy the bolt kills is disintegrated.

Rule / Value

- Pickup: Either team's rail rack (`TeamDef.rail`, within `RACK_R`). On HIGHLINE
  it is on the armoury, on the other side of the gun rack (the plinth was
  widened to x 27). On ROOFTOPS it is on the spawn roof. It loads `RAIL_MAX`
  (240) ticks of lightning, 8 s, on arrival, like the gun's rack.
- In hand: `KEY.RAIL` (key 5, the wheel). He holds the weapon he asked for if he
  has it, otherwise the first he has of the gun, the katana and the rail gun. A
  swing keeps the katana in hand. `PlayerState.railed`.
- Cells: Rail cells across the map (the user, 2026-11-08), in `WorldDef.cells`.
  On HIGHLINE there are 11: one on each route of each half, mirrored, and one in
  the middle of the plaza. On ROOFTOPS there are 3. Within `PACK_R`, a player
  with the rail gun and less than `RAIL_MAX` takes `RAIL_CELL` (80 ticks, a
  third of a load). The cell is back after `PACK_BACK`. Its bit in
  `Snapshot.packs` follows the ammo packs' bits. A cell is a gunmetal box with a
  violet-white bolt on each side (`battery()` in `render/props.ts`).
- Fire: Each step with FIRE held and lightning left sets `zapping` and returns
  `STRIKE.RAIL`; one in `RAIL_SPEND` (2) spends a tick, `cool` counting the
  steps between (the user, 2026-11-08: it ran out too fast). `shots` does not
  count it.
- Hit: Host only. `beam()` (`rail.ts`) runs from the eye along the look to the
  first brush within `RAIL_RANGE` (30 m), or to the first enemy as the shooter
  saw him (`Room.rewind`).
- Impact cone (the user, 2026-12-12): the bolt's zone is a cone, a margin of
  `RAIL_SEEK_NEAR` (0.2 m) at the muzzle growing to `RAIL_SEEK_FAR` (0.8 m) at
  30 m (`shared/rail.ts`). A foe caught only by the margin needs a clear line
  from the eye; the foe the ray enters keeps priority; the Hunter's guided shot
  keeps the thin ray (`seek=false`). The drawn bolt ends on the held foe.
- Damage (the user, 2026-12-04, after Unreal Tournament 2004's link gun): the
  longer the bolt holds one enemy, the faster it hurts (`tesla/link.ts`): from 5
  to 15 hp a second (`LINK_HP`) over `LINK_RAMP` (90 ticks), so 8 hp go in about
  1 s. Off him for more than `LINK_GRACE` (12 ticks), or on another, it starts
  again. A hull takes half (`LINK_HULL`). It neither slows nor shocks, and stops
  when it leaves him: only the ring electrocutes (`slow`, `Player.burn`).
- Fried: A point of its lightning, the bolt's or the ring's, that puts him down
  sets `fried`. Respawning clears it (`STILL`).
- Wire: 3 more bytes per player (55): the lightning plus one; `railed`, `inRail`
  and `zapping` in one byte; `slow`. `fried` is bit 4 of the `lost` byte. Keys
  take 12 bits.
- Model: `railgun()` in `client/gun/railgun.ts`, about a metre long: a stock to
  the shoulder, a gunmetal receiver on the gun's grip, a front grip under a
  barrel in three copper coils, and two electrodes forking 10 cm apart with
  glowing tips. `arc(t)` is the spark between the tips, a new shape 30 times a
  second. The counter is a small LCD set in a dark case on the left flank of the
  receiver, tilted up and back to the eye (`lcd()`, the user, 2026-11-08). It
  shows dark digits on pale green, turns amber at 15 or less, and shows
  `charge()`, 99 when full.
- Hold: Two hands (the user, 2026-11-07): the right on the grip, the left on the
  front grip (`fore()`, `foregrip()`), with the elbow down and out. This applies
  in first person (`body.ts`) and on the runners, who shoulder it (above). On a
  wall-run it is put away (`stowed()`, the user, 2026-11-08): the hand on the
  wall's side brushes the wall and the other swings with the stride. While the
  bolt goes out it is back in both hands.
- Hum: `SOUND.HUM`, a looped 60 Hz buzz with a faint fizz, plays softly while
  the own rail gun is in hand. While the bolt goes out, `SOUND.BUZZ` plays over
  it (the user, 2026-11-08): a saw and a square that beat, looped, with the
  pitch swung up and down by 35 % 1.6 times a second (`WAIL` in
  `combat/constants.ts`). Another runner's bolt crackles with the same swing.
- Lightning (the user, 2026-12-12: it must sound like powerful lightning;
  `sfx/layers/tesla.ts`): the bolt strikes with a thunder crack
  (`TESLA_CRACK`: a white-noise burst over a thump diving from 90 Hz and a
  rumble), and dies away in the ozone's hiss over a rumble (`TESLA_TAIL`,
  0.9 s), the own and the others' (`cues.bolt()`). `BUZZ` is a 55 Hz growl;
  `TESLA_SNARL`, a brighter looped growl with snaps in it, is faded in over it
  by the bolt's rage (`RAGE`: its grip on its foe and the gun's heat), which
  also turns the growl up (`GROWL`) and thickens the own random snaps
  (`TESLA_SNAP`, `SNAPS`). A new grip on a foe clacks (`TESLA_CLACK`). Their
  levels are `TESLA_DB`.
- Bolt: `lightning()` in `beams/tracer.ts` takes this frame's bolts. Each is a
  jagged violet-white line from the muzzle to the first enemy or wall on the look,
  up to `ZAP_GRIP` times as thick as it holds him (its buzz rises too), with a fork and sparks at the end. It is redrawn every frame and is thinner near
  the eye. A crackle (`SOUND.RAIL`) plays every 0.09 s while the bolt is held. A
  drained runner crackles.
- Disintegration: `dissolve()` in `soldier.ts`, over `FRY` (0.9 s) from the
  moment he goes down. The body glows violet-white, each triangle drifts up and
  out, and they vanish one by one. Sparks burst at the start and keep coming.
  Then nothing is drawn until he respawns.

## Polished metal (the user, 2026-11-08)

The guns' metal (the pistol's violet, the rail gun's steel and copper) is on its
own layer, `SHINE` (-1.25, `mesh.ts`). The shader lights it like the flat
bodies, with a sharper and stronger highlight (the last `SPEC` row), then turns
about a third of it into the sky it mirrors, tinted by its colour and darker
where the reflection looks at the ground. A bright streak shows where it mirrors
just above the horizon, so the tubes glint along their curve and the glint moves
with the view.

## The charged cut (the user, 2026-11-08)

Holding the button on a cut keeps it locked in a high position. The release is a wider, stronger and slower move.

Rule / Value

- Hold: FIRE held on a thrust, a cut across or a slash stops its swing at the
  top of the wind-up (`CUTS[cut].hold`: 8, 4, 4 and 11 ticks in), and `charge`
  counts up to `HEAVY_MAX` (60). Specials have no hold. Busy hands or the end of
  the match drop the charge, and the cut goes on.
- Release: Let go before `HEAVY_TAP` (15 ticks) and the cut goes on as it was.
  Let go after it and the rest of the cut is heavy (`heavy`, bit 5 of the `lost`
  byte): its own swing timer, `HEAVY` (1.8) times as slow from the top,
  `HEAVY_HP` (2) more health, `HEAVY_REACH` (0.5 m) further, an arc `HEAVY_ARC`
  (1.4) times as wide, and a shock `HEAVY` times as hard. `swingOf()` in
  `blade.ts` gives a swing's numbers either way.
- Feel: While it charges, the hands wait at the top of the wind-up and tremble.
  The release runs from there at `HEAVY` times the time (`progress()`), and from
  the strike on the hands go `AMPLE` (1.3) times as far across and up, and the
  trunk `AMPLE_TRUNK` (1.5) times (`poised()`, `bent()` in `katana.ts`). The
  release's swish is longer, with more body under the same edge. The katana's
  sounds are forged apart (`sfx/katana/`: narrow bands of torn air and beating
  steel partials; two takes of each cut), and a cut is heard `CUT_LEAD` ticks
  before its strike (`swept()`), so a held one is silent until let go. The cut
  across holds early in its
  wind-up, the blade raised: held over the shoulder, the arms would fill the
  view.

## Magazines and the power-on (the user, 2026-11-08)

Rule / Detail

- Gun battery: `mag`, `GUN_MAG` (15) shots of `ammo`, which stays the total
  carried. A shot spends both. The charge stops at what the battery holds.
- Rail capsule: `cap`, `RAIL_CAP` (80) ticks of `rail`, a third of a load (as a
  rail cell). The bolt spends both.
- Swap: Starts when the one in hand is empty and more is carried, or on
  `KEY.RELOAD` (R) with room in it. `reload` counts `GUN_RELOAD` (88; the
  Hunter's harpoon `HARPOON_RELOAD`, 78) or `RAIL_RELOAD` (90) ticks without firing; the step that ends it loads
  `min(size, carried)` and may fire. It drops the charge. A switch of weapon
  drops the swap.
- Racks, packs: The racks fill the total and the magazine. Packs and rail cells
  add to the total only: an empty magazine then swaps by itself.
- Wire: `mag`, `cap`, `reload` as u8 after `slow`: 58 bytes a player. Keys are
  13 bits.
- Drawing: `held()` (`client/gun/held.ts`) draws the battery (`battery()`) under
  the grip or the capsule (`capsule()`) on the receiver, where `swapped()` puts
  them: the battery slides out and drops, a new one comes up into the grip, 12
  mm short of home, and the left palm drops 12 cm off it and slaps it home hard,
  jolting the gun up 1.5 cm, a loud click; the spent battery let go at `RELEASE`
  (0.18) and thrown down and ahead to fall, spin, bounce and lie on the floor
  for 3 s (drops.ts; the rail gun's capsule thrown up off its socket at 0.28);
  the left hand at the pouch on the left hip by `AT_POUCH` (0.28), the new one
  out by `TAKEN` (0.34) and brought under the grip by `BROUGHT` (0.5) (soldier/pouch.ts;
  the user, 2026-11-09: let it fall, take a new one from a belt pouch); placed
  by 0.54 of the swap and held there to 0.6, slapped at `TAP` (0.76), the gun
  back in aim from 0.8 (the user, 2026-11-09: slower, 1.3 s) at `TAP` (0.82 of
  the swap), when it clicks (the user, 2026-11-09); while the battery is out,
  the mouth of its seat shows as a dark hole on the shell under the grip
  (`WELL_HOLE`, the user, 2026-11-09); the capsule unscrews a turn and a half,
  is thrown up spinning, a new one comes down and screws on. In the first person
  the gun tips over (`holster()`, body.ts) and the left hand brings the new one
  (`loadFrame()`).
- Power-on: A weapon is switched on by hand the first time it comes to hand
  (`firsts()`: a weapon lost, going down, is new again; the user, 2026-11-09),
  each its own way, at `PRESS` (0.45 s; the rail gun's `pressAt(2)`): the right
  thumb presses the plasma gun's button on its left flank and the katana's on
  the top of its grip (`thumbTo()`), the left index the laser rifle's, the hand
  off its front grip, flat, its back up (`poke()`, `buttonAt()`), and the left
  hand turns the rail gun's capsule a quarter of a turn (`tune()`, which it then
  keeps). From the press the weapon lights up (`power()`, 0.6 s; the gun's 0.95
  s; the katana's 0.3 s, its whole blade: it is no light saber) and combat/index.ts
  plays `BOOT`, or the katana's `IGNITE` (a click, the edge hissing out and a long
  fine ring).
  Drawn again, or after a swap, it lights up at once. The spark and the crackle
  only at full.
- Counters: The gun's back shows the battery (red at 4 or fewer) on the gun's
  own back (the user, 2026-11-09: in the line of the gun like the rifle's
  counter, the top smooth and in one piece): the body's top climbs all the way
  back to the counter, its highest point, with no dip before it (the user,
  2026-11-09); `cutBack()` cuts the top of the body (16 sides round near, so its
  edge is round) with a straight face leaning toward the player (`BACK`,
  `BACK_N`), glossy black, each triangle across it split so its edge is clean, a
  smooth glossy black superellipse laid over it (`FACE`) so the polygon's
  corners don't show; on it, with no screen or support of its own, the digits
  4.2 cm wide, alien glyphs whose segments are thin slashes cut on the slant,
  apart from each other, leaning forward (the user, 2026-11-09), in the middle
  of a round glowing frame 2.4 mm wide, 2 mm inside the outline (the user,
  2026-11-09: wider); as the gun boots the counter fades in from 0.05 to 0.6 s
  with the `BOOT` sound's whine, full at its last tone (`GUN_ON`; the user,
  2026-11-09: faster, to follow the sound), without the gun's flicker; inside
  the frame, printed circuit tracks run from the digits to pads near it, dim in
  the digits' colour (`TRACKS`, mirrored left and right; the user, 2026-11-09),
  the rail LCD the capsule (99 full). The HUD shows the magazine big, the rest
  after it, faded through a swap.
- Budget: The client budget goes to 68 KB gzip (the user's choice): the change
  took it 203 B past 64 KB.

## The plasma pistol's grip and details (the user, 2026-12-06)

The same design, its details finer, the grip first.

- Grip (`gun/plasma/grip.ts`): a loft of rounded rings up the battery's line
  (`GRIP`, `GRIP_FAR`), leaning as before, from inside the lower shell (its
  foot closed round the battery's mouth) to inside the body: no gap. Finger
  grooves on its front, a palm swell on its back, a beavertail flaring into
  the body over the web of the hand, dark grooves across both flanks (near).
  It holds the battery: 1.6 cm round wherever the battery goes.
- Trigger: a blade curving down from under the body ahead of the grip, inside
  the loop of the hull (`TRIGGER`). The right index lies on it, straightened
  `PLASMA_FIST.point` out of the fist, the thumb along the left flank toward the
  button (`PLASMA_FIST.thumb` of the press), the hand closed to
  `PLASMA_FIST.curl` (0.8) so all four fingers lie side by side on the grip,
  which the battery keeps thick; for the own body and the runners, not the
  Hunter's pistol.
- Hull (`gun/plasma/hull.ts`): a slim blade, half as thick ahead of the grip
  (the user: finer and more discreet), in a dark satin violet without the
  polished highlight; a smooth curve through its stations (Catmull-Rom, two
  rings a span near), both tips rounded off. The battery's mouth is measured
  on it again (`PLASMA_WELL` in ammo.ts; the Hunter's pistol keeps
  `WELL_HOLE`).
- Strips of light (`gun/plasma/strips.ts`): a crisp cyan line in a dark groove
  with lit lips, along most of each flank of the bulb, and along each side of
  the slim hull, following its curve and narrowing to its tips; near and far.
- Low battery: at `LOW_SHOTS` (4) or fewer, when the counter turns red, the
  lines and the emitter turn its red (`LOW_RED`) too: a red twin of the body
  built once (`lowGun()`, plasma/low.ts) and picked by the shots, for the own
  gun by its counter and for a runner's by `mag` (`Lit.shots`).
- Details near (`gun/plasma/details.ts`): a collar round the emitter, a seam
  round the nose, a rounded lip round the battery's mouth.
- Vertices: near 3222 to 5010 (+55 %), far 1536 to 1806 (+18 %).

## Reload sounds, the gun's boot, the capsule screwed by hand (the user, 2026-11-08)

Change / Detail

- Sounds: `EJECT` (the battery let go), `CLICK` (the new one home), `POP` (the
  capsule jumping off), `SCREW` (a turn of the wrist, three ratchet ticks),
  `BOOT` (a gun powering up: a click, then an airy whine that eases from 165 up
  to 290 Hz and ends on a soft tone at 870, `sfx/boot/`; the user, 2026-12-30:
  not far into the highs; 1.25 times as fast for the rail gun). `reloads()`
  (combat/cues.ts) plays them as a swap passes its `CUES` (gun.ts), for the
  own player and the others, and `BOOT` when a gun or the rail gun comes to hand
  or a swap ends.
- The marine's pistol and rifle have their own since 2026-12-30 (the user:
  serious and realistic): `sfx/guns/` renders them as the match loads
  (`bankGuns()`), `combat/gunfire.ts` plays them. Four takes a shot, never the
  same twice running, each cutting its shooter's last tail; the magazine out,
  in and slapped home on `GUN_CUES`, then a small click (`PISTOL_READY`,
  `RIFLE_READY`) in place of `BOOT`, which stays for a gun drawn. The reloads
  are summed clean, without saturation, 3 dB or more under the shot. Behind
  each shot's crack a discreet laser (`beam` in `data/shots.ts`, `beam.ts`): a
  soft tone and air falling, some 10 dB under the gun, gone before the rifle's
  next shot; the two together are as loud as the gun alone was. The
  Hunter's guns keep `LASER`, `LASE`, `EJECT`, `CLICK` and `PLASMA_TAIL`.
- The gun's boot: `GUN_ON`: the counter fades in, 0.05 to 0.6 s, its glow rising
  with the whine of `BOOT` and full at its last tone (`Lit.screen`; the user,
  2026-11-09: just a screen that lights up, then faster to follow the sound),
  apart from the gun's flicker; the light reaches full at 1.4 s
  (`power(t, 1.4)`); the rifle's digits show from 1.05 s. In a swap the counter
  goes dark as the battery comes out, and fades in again once the new one is in.
  The katana and the rail gun keep 0.6 s.
- The capsule: It unscrews itself and jumps off, no hand on it (0.1 to 0.42 of
  the swap). The left hand comes from 0.34, brings the new one down onto the
  socket, and screws it in three strokes of a sixth of a turn (`screwed()`): the
  wrist and the capsule turn together, then the fingers let go and the wrist
  turns back. The capsule's axis goes through the hollow of the hand, the
  fingers round it (`CAPSULE_HOLD`, `CAPSULE_CURL`; the user, 2026-11-10: the
  fist closed beside it).

## The laser rifle (the user, 2026-11-08)

An automatic two-handed rifle after Halo's assault rifle (a reference picture:
an angular dark body, a tall housing with the ammo counter on its sloped back).

Rule / Detail

- Taking it: A fourth rack on the armoury, `TeamDef.rifle`, 2.5 m past the rail
  gun's (the plinth is 2 m wider). On arrival: `RIFLE_MAX` (240) rounds and a
  full cell. Key 4 (`KEY.RIFLE`), or the wheel.
- Fire: FIRE held: one round each `RIFLE_COOL` (3) ticks, 20 a second, from the
  cell (`clip`, `RIFLE_CLIP` 60), `STRIKE.LASER`. Each is a ball like the gun's
  but red and smaller (the user, 2026-11-08), power 0: `launch()` sends it along
  the look turned by `drift(shots, stray)` (plasma.ts, a pattern that opens as the fire is held, to
  5/6 of `RIFLE_STRAY`),
  `RIFLE_RANGE` (60 m) to go. A power-0 ball that bursts on an enemy counts a
  hit, and every `RIFLE_HITS` (2) of them on him take 1 hp (`graze`, cleared
  when he goes down). Its flash is red (`flash(…, -1)`). The recoil of a shot is
  0.3 of the gun's.
- Limbs (the user, 2026-12-29): a round that takes health from a xenomorph at an arm (`burstOf()`)
  bursts that arm off it `ARM_BURST` (0.25) of the time, in every mode, one arm a life, while it lives
  on (`room/maim.ts`); the head and the legs still go only at its death. Not a graze, a round its armour
  stops, a crawler, a zombie or the Hunter's wrist laser. Looks only: same health, speed, blows, reach
  and hitbox. It is `lost` on one who is up. Both claws' blows are then drawn with the arm it has
  (`clawSide()`), in its own eyes too; once down it still lacks it, beside the limb the killing shot
  took (`client/ragdoll/arm.ts`, `maimed()`). `npm run shots -- --target xeno --scene onearm`
  (`onearmrun`, `onearmswipe`, `onearmwall`) shows it.
- Impact: A red ball's burst hits harder than the gun's (the user, 2026-11-08):
  a red splash and red light (`burst(at, true)`; finer since 2026-11-28, see
  below), and the splash sound louder and lower (gain 1.3, rate 0.6).
  `balls.frame()` gives each burst with its ball's power.
- Cell: Swapped in `RIFLE_RELOAD` ticks (96, 1.6 s). An ammo pack gives
  the rifle `RIFLE_CLIP` rounds too.
- Swap (the user, 2026-12-12, after a reference video; no lever): `RIFLE_STEPS`
  and `RIFLE_SLAP` (`gun/data/reload.ts`) hold its moments. The rifle swings up,
  its well to the left (`RIFLE_KEYS`, `body/data/rifle.ts`; seen by others,
  `CRADLE_KEYS`, `soldier/data/carry.ts`); the left hand pulls the old cell out
  (`pulling()`, `soldier/pouch.ts`) and throws it down, brings a new one, slaps
  it home with its flat palm, and goes straight back to the handguard. The
  Hunter's disc and the ninja's bombs, which borrow `rifled`, have none of it.
  `npm run shots -- --target reload-rifle --frames 108 --warmup 57` shows it.
- Wire: `rifle` (+1) and `clip` u8 after `reload`, `rifled` and `inRifle` in
  bits 3 and 4 of `railing`: 60 bytes a player; keys 14 bits.
- Model: `rifle()` (`client/gun/rifle.ts`): one body in olive gunmetal from the
  butt to the lens (`PROFILE`), a trapezoid from the side with rounded edges:
  tall at the butt, a straight top, the underside rising and curving up into the
  end of the barrel (the user, 2026-11-08), a housing on top in one block of
  polished grey metal (`housing()`, `HOUSING`): one trapezoid section wider at
  its foot, only its top corners a little rounded, straight along the top to the
  end of the barrel where its top comes down onto it, its back a flat face
  sloping up and forward that carries `scope()` (the user, 2026-11-08: a block,
  solid with the rifle at the counter), (a trapezoid screen filling that face
  above the body but for a 1.3 mm rim of metal, the user, 2026-11-09: 4.3 cm up
  the face, thinly ringed in cyan, two cyan digits 1.55 cm tall in its middle,
  well inside the ring, red at 7 or fewer), small details on the near model only
  (`details()`, the user, 2026-11-09: as if it held some electronics): two
  grooves along the housing's top and one along each side with a bright lip,
  cross-head screws on the housing and the body, a dark panel of three LEDs
  (red, amber, cyan) on each side of the housing at the back, a vent of five
  slots on each side of the butt, a red lens at the end (`RIFLE_MUZZLE`), red
  strips along the sides; the left hand carries the handguard from under it, a
  solid block of the body's own olive under it, as wide as the body, 4 cm deep
  and 16 cm long along its underside, its edges rounded, 14 cm ahead of the grip
  (`RIFLE_GRIP`, `GUARD`; the user, 2026-11-10: a solid block to grip the rifle
  by): the block lies in the palm of a cupped hand (`RIFLE_HOLD`, `RIFLE_CURL`;
  the user, 2026-11-10: the fist closed beside it), the hand square across under
  it, the fingers up its right side, the thumb closed on its left (`CUP` in
  body.ts). Out of reach, this hand brings its shoulder after it (`far` in
  `wield()`), so it stays on the handguard crouched. The cell (`cell()`) sits
  under the body behind the grip.
- Animations: Held in both hands, a little further out and higher than the rail
  gun. A shot: a red ball from the muzzle, a red flash, `SOUND.LASE` (a 75 ms
  thump deep in the bass, a sub sine from 75 Hz under a square from 160 Hz: the
  user, 2026-11-08), the recoil. A swap: the rifle tips over and goes dark, the
  cell drops, the left hand brings a new one up into it (EJECT, CLICK), then it
  boots. Others hold it in both hands too.
- HUD: Slot 4, the gun glyph in red, the cell big and the rest after it.

### The grenade launcher (the user, 2026-11-10)

"A double click and it sends an explosive grenade at range, like on an M16": the
solid handguard under the rifle is an under-barrel launcher, an M203 under an
M16. Constants in `constants.ts`, all easy to tune.

Rule / Detail

- Stock: `NADE_MAX` (3) grenades, loaded by the rifle's rack with the rounds, on
  arrival only. No ammo pack refills them. Gone when he goes down (`nades`).
- Launch: G (`KEY.SPECIAL` alone, one step: `play/input.ts`; a double click until the
  user moved it on 2026-11-10) with the rifle in hand, a grenade left and `lob`
  at 0: `STRIKE.NADE`, not a round. `lob` then runs `NADE_COOL` (60 ticks, 1 s)
  and the rifle holds its fire `NADE_HOLD` (7) ticks. It fires during a swap of
  the cell, not with busy hands nor after the match. With no grenade or inside
  the cooldown G does nothing; a double click with the rifle is two plain
  clicks.
- Flight: `lob()` (plasma.ts): from the eye along the look, no drift,
  `NADE_SPEED` 36 m/s, named by `shots` like a ball, `Ball.power` `NADE` (7) and
  its speed in `Ball.v`. `toss()` flies one tick: the map's gravity bends it
  (`gravity(w)`, so the moon throws twice as far), then `fly()` sweeps it as a
  sphere of `PLASMA_R`. Level from the eye it lands about 14 m out, at 45° about
  65 m. Its state is rounded to float32 each tick. It goes through teammates and
  rovers, as the balls do.
- Burst: On the first brush or enemy body, or after `NADE_RANGE` (150 m) of
  flight, in the air. Always a burst.
- Blast: `blast()` (plasma.ts): `NADE_HP` (5) at the body, falling off in a line
  to nothing at `NADE_R` (8 m; 5 until the user, 2026-11-14), rounded up. A
  ship's missile (`Ball.missile`) is the same burst out to `MISSILE_R` (14 m).
  The distance is to the nearest point of the body's axis, feet to head. Nothing
  when a brush hides both that point and the chest (`hidden()`). Players are
  taken where they stand at the burst, not rewound.
- Who: Every enemy who is up, and the owner (the choice made here: a grenade at
  one's own feet puts one down). No teammate, as for every weapon. One `hits`
  for the shooter when it hurt at least one enemy, none for hurting himself.
- Host: `Room.shoot()` flies it by the shooter's lag first (the view tick to
  now, `PLASMA_LAG` ticks at most, a tick of its arc at a time), then
  `Room.fly()` a tick a tick. So the host's burst leads the shooter's screen by
  his lag, as a ball's does.
- Prediction: `nades` and `lob` are `step()`'s, replayed exactly. The shooter's
  client flies its own grenade from the predicted launch with the same `toss()`
  (`balls.ts`, the whole arc at once, `Flight.path`), and takes the host's copy
  only for a burst short of the wall (a body): the arc is cut there. The others'
  arc on from the last snapshot's place, direction and speed under gravity,
  `INTERP_DELAY` late.
- Wire: One byte more a player, 62: bits 0-5 `lob`, bits 6-7 `nades`. A ball's
  power byte: bit 6 set and the speed in whole m/s in bits 0-5 (63 at most).
  `lobbed()` tells a grenade from a round off the state: `lob` over
  `NADE_COOL - NADE_HOLD` right after a change of `shots`.
- Model: `rifle()`: a steel barrel 3.8 cm out of the block's front with a ring
  round a dark mouth (`NADE_MUZZLE`), a breech cap at the back.
- Effects: Launch: an orange flash at the launcher's mouth, a hollow thump
  (`TACKLE` at 0.55 and `DASH` at 0.7), the rifle bucks in the left hand
  (`fx.fire(3)`) and the look kicks twice a shot's. Flight: a small orange core
  with a thin trail, lighting what it passes. Burst (`tracer.blast()`): a
  fireball of true size, 0.35 of `NADE_R` at its widest then shrinking away in
  `BOOM` 0.45 s, white-hot in orange puffs, 40 embers, a light of 4 `NADE_R`;
  `BLAST`, `TACKLE` and `SPLASH` played low; `fx.quake()` shakes the view within
  3 `NADE_R`, as hard as a tackle at the burst.
- HUD: The grenades as dots after the rifle's spare count, hollow once spent:
  `●●○`.

## Armour, 8 HP (the user, 2026-11-14)

Players get 3 more health, and armour: 3 points more, found on the map, back 10 s after it is taken.

Rule / Value

- Health: `HP_MAX` 8 (was 5).
- Armour: `PlayerState.armor`, 0 to `ARMOR_MAX` (3). Every point of damage takes
  armour first, then health (`Room.harm()`). The kills outright (a vehicle
  blowing up with its crew, a rover's splat) go through it. Going down loses it;
  a spawn starts without.
- Pickups: `WorldDef.vests`, with the packs in `Snapshot.packs` (after the rail
  cells). Within `PACK_R` a player who is up and short of `ARMOR_MAX` is filled
  to it; it is gone `ARMOR_BACK` (10 s).
- Places: Highline: on the plaza's dais beside the orange pad, and at the end of
  the Spine in each half, off its line (a reward for making the viaduct).
  Tranquility: on the high middle stone of the east crossing, and a module roof
  in each half. Rooftops: one on D.
- Wire: hp takes 4 bits: its high bit is bit 5 of `foe`. The armour is bits 6-7
  of `lost`. No byte more.
- Feedback: Gold pips after the health on the HUD, only the ones there. A hit on
  the armour sounds and shows as one on the health; an armour taken sounds as a
  pack.

Side effects: a full charge (`CHARGE_MAX` 5) and a grenade's centre (`NADE_HP` 5)
took a fresh player down at 5 HP; at 8 they leave him on 3.

## The xenomorph's claws, tail and dash (the user, 2026-11-15)

A class with no weapon at all (`ROLE.XENO`, kit.ts): the racks give it nothing and it wears no armour, for 12 health.

- Claws: a click of FIRE swipes the left claws, the next the right, a fresh
  press after a swipe's strike throwing the next at once (`BLOW.CLAW_L`,
  `CLAW_R`: 14 ticks, the strike at 5, 2.4 m, `XENO_CLAW` (2) hp each). They
  never count toward the third punch's stun.
- Claws, charged (the user, 2026-12-22): FIRE held no longer chains swipes. It
  stops the swipe at the top of its wind-up (`CLAW`'s `hold`, 3 ticks) and
  charges it (`wind()` in `gun/swing.ts`; the tail's `charge`, `HEAVY_TAP` and
  `HEAVY_MAX`). Let go before `HEAVY_TAP` it is a plain swipe, 2 ticks after the
  last tick held; later, the charged one: `CLAW_HEAVY` (22 ticks, the strike at
  4, 0.4 m further, the same arc), 2 hp up to `XENO_CLAW_FULL` (5) at a full
  charge, no stun and no knock. From the ground it bounds along the look
  (`bound()` and `surge()` in `gun/lunge.ts`). From a stand, one push the
  floor's friction stops (`CLAW_LUNGE`): 1.2 m at a full charge, less with a
  smaller one. On the run (the user, 2026-12-22: it pushes at a full sprint too),
  from half a charge up, its speed ahead and 10 % to 35 % of its sprint more
  (`CLAW_SURGE`; 15.2 m/s at most, its dash 22.4), held 16 ticks then down to
  the sprint's by the swing's end: 0.3 m gained at half a charge, 1.2 m at the
  full one, nothing under half. It spends no dash and pins no one. Off the floor
  (a jump, an edge) or cut by the next swipe it is the sprint's speed at once,
  so a jump carries no further, and charge after charge gains under 8 % on a
  plain sprint. Busy hands, a wall it
  clings to, a bump, going down and the end of the match drop the charge; on a
  wall each press is a plain swipe. The bots and the zombies only tap.
- Tail (the user, 2026-11-16, after Aliens versus Predator, 1999): the right
  button or G strikes by the keys (`TAILS`: a stab, a sweep from either side, a
  lash), slower than any cut. Held, it stops at the top of its wind-up and
  charges (`charge`, up to `HEAVY_MAX`, a second); let go, it strikes as hard as
  it charged (`sting()`): 2 hp let go before a quarter second (`HEAVY_TAP`), up
  to 6 at a full charge (`TAIL_HP`), farther and wider (the heavy release). The
  charge stays set through the release, so the host reads it at the strike.
  Full, it hurts a lot but never puts down a marine with full health (8). The
  specials (a double right click): the SPIN all round, 3 hp, and the LEAP, 5. It
  never stuns.
- Dash (the user, 2026-11-16: in place of the charged pounce): Q or a double tap
  of a move key, as a man dashes, but 1.4 times as fast so as far (`XENO_DASH`,
  22.4 m/s for 10 ticks) and three in a row, as the ninja's chain. The first
  enemy its body meets in a dash's burst is pinned: 2 hp, his flag dropped, a
  stumble of a second; the burst stops on him, and the next pin waits half a
  second (`TACKLE_COOLDOWN`), so a chain is not three pins. It shrieks as it
  dashes.
- Vision up close (the user, 2026-12-27; every mode; `src/client/render/prey/`): a prey in sight
  glows whole from 12 m away (`GLOW_FULL`), as before; nearer, the glow fades and at 3 m
  (`GLOW_GONE`) only a yellow contour line is left on its own colours, so its face, armour and blood
  read. Behind a wall it glows at any distance. A corpse in sight within 12 m keeps its colours, as
  does a player within 3.5 m of a near prey. The Hunter's visions are unchanged.
- Glory kill (the user, 2026-11-16, after DOOM 2016): an enemy up with 3 hp or
  less (`GLORY_HP`) pulses lightly blue-white in the xenomorph's vision, and "E
  glory kill" shows when one is within 2.5 m and ahead. E there locks the two
  for 2 s (`GLORY_TICKS`; 0.9 s until the user, 2026-11-16, wanted time to see
  the climb and the bite): the xenomorph comes in a metre from him, neither
  moves, his flag drops. As drawn (`src/client/xeno/feast/`, the user,
  2026-11-16: it climbs on him and eats his head, not as high as his chest, its
  head over his), after
  its dash it lunges into him and climbs a little on him, its feet on the front
  of his thighs, its knees forward and apart, its claws over his shoulders,
  leaning over his head, while he turns to it, bends back under it and raises
  his arms against it in panic, his hands on its belly as drawn and never
  through it, the elbows down, shoving and clawing to tear it off him
  (`FEAST.HOLD`, `CLAW`; the user, 2026-11-17); it draws its head back, then
  bites down a tenth of a second before his head goes (`BITE` in `body.ts`), his
  head thrown about in panic and his body fighting it meanwhile, jerked back as
  it seizes him (`FEAST.PANIC`, `STARTLE`, `STRUGGLE`); from its strike it
  shakes its head left and right as it eats (`chew()`, `FEAST.CHEW`) and his
  blood spurts from his head, a burst as it goes (`FEAST.GORE`, dark drops of
  `gore()` in `beams/tracer.ts`): the poses alone, the host still holds them a
  metre apart. After the kill it hops back off him on an arc over 0.5 s
  (`FEAST.DROP`, `HOP`) and he falls on his side from where it held him, about
  his right foot, going limp (`topple()`); its head kept down at his, still
  chewing, for 1.4 s, then lifted slowly over 0.8 s as the chewing dies out,
  only part of the way (`FEAST.LOW`), as it drops into a low hunting crouch, as
  a cat, only then (`crouch()`, `FEAST.CROUCH`; the user, 2026-11-17: standing
  first), the rest and the crouch let go of over 1.2 s more, once the killer's
  camera is back in his eye (`FEAST.FEED`; the user, 2026-11-17: not all at
  once); its body and head stay turned to him all along, whatever the player
  looks at (`intent()`). The two rock left and right together as they fight
  (`FEAST.SWAY`), and his blood drips from his thighs where its feet grip them
  (`FEAST.GRIP`). On the bite he goes down at once, through his armour, his head
  gone (`LIMB.EATEN`: no piece thrown, a raw neck), a frag of `FRAG.GLORY` that
  gives the xenomorph `XENO_FEED` (1) health back, "glory kill!" with a punch of
  the view, and the bite heard where he lies. If either goes down first, the
  kill is off. A dash into him only pins him.
- Its glory kill moves as an animal's (the user, 2026-12-03: looser and more
  natural, the back too). `maul()` (`feast/maul.ts`) coils and whips its back,
  puts its weight on one gripping foot then the other, lets its feet and claws
  slip and dig in again on his drawn thighs and shoulders, and drives the bite
  from the pelvis; `trailing()` swings its tail against it. `throes()` is the
  prey's: a step back as it lands on him, his back arched and wrenched, his
  knees giving and catching, his arms pushing in turn and tiring, then he
  buckles and falls to the side it wrenched him to. Both read the same pulls and
  shoves (`wrestle.ts`), so each moves the other. From the bite on its head
  stays on him, whatever its back does (`glare()`, `feast/glare.ts`; the user,
  2026-12-03: its head tipped back, a steady gaze is scarier): through the hop,
  the meal and the crouch, then slowly back to the player's look. This replaces
  the lift of `FEAST.LOW` for where it looks. It shakes its head only until the
  kill, then hardly chews, and once landed it is still but for its breath (the
  user, 2026-12-03: the end read as spasms).
- The katana's glory kill (the user, 2026-11-16; an execution since 2026-11-17,
  not at once; drawn so on a boss alone since 2026-12-27, a man gets
  `skewer` or `trophy` below, over the same lock; a marine's sabre has its own hold of both): with the katana in hand the same enemies flash, and E on one
  within 2.5 m ahead locks the two for 1.47 s (`EXEC.TICKS`, 88 ticks; `exec`
  KILLER and VICTIM, bits 6-7 of the `away` byte, so no saber lock:
  `sabering()`). The swordsman dashes to 1.3 m in front of him over `GLORY_DASH`
  ticks, runs him through (`CUT.THRUST`, from tick 26; the user, 2026-11-19: a
  thrust first) and on its strike he drops onto his right knee, his left foot
  ahead, bent over with his hands on his belly, panting, his head shaking no
  (the user, 2026-11-17), a spurt of blood and sparks; then the swordsman draws
  the blade out, raises it over his head in both hands, holds it there and cuts
  down (`CUT.SLASH`, from tick 71; the user, 2026-11-19: a samurai's execution,
  he no longer spins on himself) on the bowed neck, its strike the lock's last
  tick: his head goes (`LIMB.HEAD`, from where it was drawn), a burst of blood
  and sparks, the neck bleeding a moment, and the body, still on its knee, tips
  over onto its right side where it is (`topple()`; the user, 2026-11-17: no
  sudden change to another fall). Both are `step()`'s cuts, so predicted, and
  strike no one; the keys do nothing meanwhile. If either goes down first, it is
  off. A frag of `FRAG.GLORY`, with a shing and a zap; the swordsman watches it
  from outside (`play/killcam.ts`). His legs go with his blade (`lunge()`, `LUNGE`;
  the user, 2026-11-19: he stood fixed to the floor): a lunge onto the right
  foot behind the thrust, back as he draws the blade out, up as he raises it, a
  step in and a sink under the cut down; drawn, nothing of it on the host. Drawn
  in `src/client/xeno/feast/` (`kneel()` and `raised()` in `prey.ts`, `lunge()` in
  `lunge.ts`, `EXECUTE`). After the cut the blade stays level and is turned aside,
  clear of the kneeling body (`follow()`).
- The fists' glory kill (the user, 2026-11-17: a glory kill for everyone):
  anyone but the xenomorph, whatever is in hand but the katana (a katana carried
  and not held counts for nothing), sees the same enemies flash and executes one
  the same way on E within 2.5 m ahead: the same lock (`EXEC.TICKS`, `exec`),
  the killer's `wield` false all through it, which tells the clients it is the
  fists'. He closes in to `EXEC.FIST` over `GLORY_DASH` ticks and plays one of
  the moves of `src/client/glory/` (below), the same for everyone who watches:
  the kill's own seed picks it (`fateOf()`), so nothing of it is on the wire, and
  `step()` throws no swing in it. The head bursts (`LIMB.BURST`: no piece thrown,
  a raw neck) on the lock's last tick and the body falls from the pose it was in;
  after the `twist` it stays on, turned round (below).
  His weapon is put away for the time of it, his foe's falls. A frag of
  `FRAG.GLORY`.
- The victim and the others see the move from outside (the user, 2026-12-26: "do
  the outside view too"; `glory/played.ts`): each of the two runners keeps a
  `Played` (the move, its ticks smoothed between snapshots and running on past the
  kill, where they stand), laid over his own pose at the end of `stance()`. The
  killer's body is `Move.killer` with `Move.outside` over it: the pelvis's place,
  and what his own eyes are cheated on (the lean of the kick, the stance, the hook
  drawn back behind the shoulder). The `touches`, the foe, the blood (thrown wider,
  `SEEN`) and the sounds are the same data. The lock let go of midway fades back
  over `LED.CUT`; whoever is put down in it goes limp from where he is drawn.
  Checked by `glory/played.test.ts` and by `pose-report` and `motion-report` on
  the moves `glorykill` and `gloryfoe`; cameras `both`, `front`, `back` and
  `victim` of the target `glory`.
- A boss executed with the fists keeps the first drawing of it (the user,
  2026-11-17; `pummel()`, `PUMMEL` in `src/client/xeno/feast/`, `FIST_CUES`): his
  own acts (`dictator/acts/executed.ts`, `jarl/acts/beaten.ts`) are timed on it. A
  fighter's leap in (`PUMMEL.LEAP`, `LEAD`, `TRAIL`), the right fist up into the
  belly on the tick the katana's cut down strikes, the left hand on the bowed
  head, the right fist raised high, held a beat and brought down on the head on
  the lock's last tick, then the follow-through.
- The fists' killer sees his own glory kill from his eyes (the user, 2026-12-26,
  after DOOM 2016; `src/client/glory/`), over the same lock: nothing on the wire. The move leads his view (eased from his look,
  thrown by each blow, eased back to his aim), lays his body under it
  (`Body.lay()`) and gives the foe the pose that takes it (`Renderer.pin()`); the
  guns, the crosshair and the visor are away meanwhile. A move is a `Move`
  (`glory/types.ts`): keys by tick for the view, both bodies, the hands and the
  sounds, and the `touches` that pull a limb onto the foe's drawn joint. Add it to
  `MOVES` (`glory/moves.ts`): the kill's seed picks among them, `?glory=<name>` in
  the address forces one, and `glory.test.ts` holds each to the joints' ranges, no
  stiffness, no jump of the view and blows that land. `kick`: a boot in the belly,
  a beat over him, a hook through the head; he fills at least 0.6 of the picture's
  height from the first blow to the last. A boss's execution keeps the camera
  outside. Rendered by `npm run shots -- --target glory --scene kick` (or
  `strip`; `glory-ninja`, `glory-hunter`, `glory-xeno`).
  `twist` (the user, 2026-12-26, after DOOM 2016): the right hand on top of his
  head and the left on his shoulder by tick 21, he is dragged round with his back
  to the killer, clawing at the arms, his knees giving; both hands close on his
  skull and the head is wrenched round, reached at full speed on tick 86, and
  stares into the lens to tick 103; then a shove, and he goes down on his front.
  The host tells every kill of the fists as `LIMB.BURST`; a move with
  `Move.snapped` (the tick the neck breaks) keeps the head on, eyes open, on the
  client alone (`keeps()` in `played.ts`, `track()` in `ragdoll/limbs.ts`). Who
  did not see the lock (a late joiner) sees the burst. Only that foe's neck is
  past a man's range, from that tick on. The turn is the neck's on the
  collar, the head within 4° of its neck: the jaw is skinned partly to the neck
  and leaves its place by 1.2 mm a degree between the two. The hands are laid by
  their palms in the joint's own frame (`Lay`, `grip.ts`), so they go with the
  head; the snap turns it further than arms can, so they share it: the right pulls it round to tick 84, the left takes it at 85 and carries it to the stop at 86, the right settles for the stare at 90. Targets `glory-twist`, `-ninja`,
  `-hunter`, `-xeno` (the foe) and `glory-twist-by-hunter`; moves `twistkill` and
  `twistfoe` in the reports. Its neck cracks with `SOUND.SMASH` played high, for
  want of a sound of its own.
  `stomp` (the user, 2026-12-27, after DOOM 2016): both hands round his upper arms by
  tick 13, his legs swept from under him by a boot at 20;
  hips, shoulder and head strike the floor at 37, 40 and 43. A beat: he rolls on his
  back, props himself on an elbow and holds a hand up at the boot. The knee comes up
  to tick 78, to the right of his face, which stays clear until the boot starts down, the sole lands on his face at 86, the head bursts under it at 88, and
  the boot stays on the floor to 103. `stomp/stomp.test.ts` holds the sole on the
  skull, the head on the floor on its beat and nothing under it, in both views.
  `Figure.hangL` and `hangR` let the feet of a body off the floor or lying hang on
  their shins; without them the soles keep their own turn. A touch `off` the head
  goes farther up a Hunter's (`CROWN`), as a laid hand does (`TALLER`). Targets
  `glory-stomp`, `-ninja`, `-hunter`, `-xeno` (the foe) and `glory-stomp-by-hunter`;
  moves `stompkill` and `stompfoe`. The sweep, the boot on the
  skull and the crush have sounds of their own (`sfx/gore/`, below).
  `crush` (the user, 2026-12-27, after DOOM 2016): the right palm claps on his skull at
  tick 12, the left at 15, and pull him down and in to 24; he hangs from them on legs
  that give, face up at the lens, screaming, his hands clawing at the arms. The squeeze
  comes in uneven surges (35, 51, 67), eases to gather at 79, is on at 86, and the head
  bursts at 88; the palms meet at 91 and part at 98, and he goes down on his rump at 106,
  on his back at 117. `crush/crush.test.ts` holds a palm on each side of the skull at every
  tick of the clamp, the face clear and the palms together after the burst, in both views.
  `Move.round` draws the killer's body in the scene's depth while his hands are round the
  head, as a blade in it does (`amid`), so the fingers go behind it. `Figure.hunter` moves
  the pelvis, the hands and the elbows of a foe drawn on a Hunter's bones. The palms lie
  forward on the skull, thumbs along the cheekbones, so that his killer sees his own fingers
  on both sides; `Lay.wide` puts them farther out and forward on a Hunter's helmet and a
  xeno's head. `Figure.clenchL` and `clenchR` turn the foe's hands to shut on the forearms
  that hold him (one slips at 40, the other at 56, not a Hunter's). `Move.spits` is the tick
  a foe's cigar drops from his lips, tumbling for half a second (`SPIT`). Targets `glory-crush`,
  `-ninja`, `-hunter`, `-xeno` (the foe) and `glory-crush-by-hunter`; moves `crushkill`
  and `crushfoe`. It has sounds of its own (`sfx/gore/`, below).
  The move's `spurts` are its blood, in the tracer's own drops (`Tracer.gore()`,
  192 at most; `near` keeps them big at the lens).
  The banner "glory kill!" and the kill's mark on the crosshair wait for the
  follow-through (`LED.SAY`).
  The foe's weapon falls out of his hand (`soldier/loose.ts`).
- The Hunter's wrist blades have glory kills of their own (the user, 2026-12-27:
  after DOOM Eternal's Doomblade, in the killer's own eyes and from outside). A
  `Move` names the weapons it is for (`with`: `claws`, `katana`; none, the
  fists), and the seed picks among the moves of what the killer has in hand
  (`armOf()`: a Hunter's `wield` is his blades). The bosses keep
  their executions above, by any weapon. The weapon stays drawn: `steel`
  says where the blade goes through the foe, and `run()` (`glory/steel.ts`)
  solves the arm from the drawn blades, so they pass where it says on any foe.
  The old cut's pose, trail and view are off meanwhile. The host still tells the
  kill as `LIMB.HEAD`; a move with `snapped` leaves the foe his head (`keeps()`).
  In the killer's eyes the body is then drawn without clearing the depth
  (`FrameView.amid`), so that the skull hides the blades inside it.
- `temple` (`glory/temple/`): he closes in, stabs both blades through the skull
  from the right, holds the foe's face to his own, alive, about 0.7 s, wrenches
  them out to the right and lets him turn and drop. The blades slide out 1.3
  times their length for the hold; 1.72 through a Hunter's helmet, wider than a
  head, or his locks would hide the points (`Steel.long`, `past`, `Move.taller`). `temple.test.ts` holds them within 3 cm of the
  temples' line and 8 cm out of the far side, in both views, on a marine, a
  Hunter and a xenomorph. Reports: moves `templekill` and `templefoe`. Rendered by
  `npm run shots -- --target glory-temple --cams eyes` (or `both`, `front`,
  `back`, `victim`; `glory-temple-ninja`, `-hunter`, `-xeno`).
- `skewer` (`glory/skewer/`; the user, 2026-12-27), the katana's on any man: he
  closes in, stabs low from the hip, the blade in under the ribs and slanting up
  out of the upper back, both hands on the hilt from tick 39 (`glory/hilt.ts`);
  the foe hangs folded over it, alive, 0.7 s, then a boot throws him off the blade
  and onto his back. The katana keeps its true length. He keeps his head, his
  neck unbroken (`Move.whole`). The flight (`Move.fly`, 2.6 m at most, the slide
  included) is drawn only: the host leaves the body where he was killed, and a
  wall or a roof's edge in the way shortens it (`glory/room.ts`).
  `skewer.test.ts` holds the blade within 5 cm of its mark and at least 15 cm
  out of his back, off the killer's own body, the hands on the hilt and the sole
  within 3 cm of the trunk, in both views, on a marine, a Hunter and a xenomorph.
  Reports: moves `skewerkill` and `skewerfoe`. Rendered by `npm run shots --
  --target glory-skewer --cams eyes` (or `both`, `front`, `back`, `victim`;
  `glory-skewer-marine`, a marine's katana, `-ninja`, `-hunter`, `-xeno`).
- `trophy` (`glory/trophy/`; the user, 2026-12-27), the katana's and the Hunter's
  blades' both, drawn by the lock's seed against `skewer` or `temple`: his open
  left hand shuts on the foe's skull (tick 25) and hauls him up by it, the steel
  rests on the bared throat from tick 65, and one draw takes the head off in the
  hand. He holds it up face to face while the body goes down on its knees and
  over, then lowers it and lets it go (tick 121). The cut piece hangs by the hand
  (`Piece.prize`, `ragdoll/limbs.ts`) and falls as any other from there; it is
  let go of at once when its killer walks off, dies or puts the weapon away, and
  is gone with a foe who comes back. Drawn only, nothing on the wire: the host
  tells `LIMB.HEAD` as before. The move is shared but for the right arm, its steel
  and the turn of the left hand (`Move.trophy`, `Steel.drag`). The cut is raw, dark red
  (`Piece.raw` in `ragdoll/limbs.ts`), on the neck and under the head, where any
  other head cut off by the katana or the Hunter's blades glows (the user, 2026-12-27).
  `trophy.test.ts` holds the palm within 2 cm of the skull, the head still in the
  hand over the cut (1 cm), the edge within 2 cm of the stump and off his own
  arm, and the face within 25 degrees of the eye. Reports: moves `trophykill`,
  `trophybladeskill`, `trophyfoe`. Rendered by `npm run shots -- --target
  glory-trophy --cams eyes` (and `glory-trophy-blades`; `both`, `front`, `back`,
  `victim`, `side`).
- All the moves are in a lazy chunk, `kills` (`glory/kit.ts`; see
  [lazy chunks](ARCHITECTURE.md#lazy-chunks)), in before the match starts; without it
  a kill is drawn as before them and watched from outside.
- The blades' moves have sounds of their own (the user, 2026-12-27; `sfx/gore/`,
  forged as the katana's, `sfx/katana/forge.ts`; the throat, `GASPED` and `CHOKED`,
  in `sfx/voices.ts`): `GLORY_BONE` through a skull, cracked twice, 3 ticks apart;
  `GLORY_FLESH` through a trunk, the guard home 4 ticks in; `GLORY_DRAWN` out of
  him, the blade free and ringing 8 ticks in at rate 1; `GLORY_WRITHE` as he shifts
  on it; `GLORY_GASP`, then `GLORY_CHOKE`, his breath, in his own voice's rate;
  `GLORY_NECK` for a neck cut through (`trophy`, both weapons). Cue each on the tick
  its first contact is drawn. `gore.test.ts` holds these times to the moves' beats.
  The stomp's are there too: `GLORY_SWEEP`, the boot hooking his shins; `GLORY_BOOT` as the
  sole lands on his head, and `GLORY_CRUSH` on the kill, 2 ticks on: one blow heard, in two
  sounds, so that the skull never gives before the host's kill bursts it.
  The crush's too: `GLORY_CLAP`, both palms 3 ticks apart; `GLORY_CREAK`, his skull over the
  whole squeeze, cued on tick 28, a surge of it on each of the move's; his scream through a jaw
  held shut, `GLORY_STRAIN` then `GLORY_SQUEAL` (`voices.ts`), fit for any foe and shut off before
  the kill in the lowest voice (0.9); then `GLORY_CRUSH`.
- The two executions are loose and human (the user, 2026-12-03: they were too
  stiff, then the killer's back did not move). `spine()` (`feast/back.ts`) bends
  the killer's back on keys: rounded as he coils and strikes, arched under the
  raised fist or blade, from the pelvis up to the neck a few ticks apart, his
  shoulders going with his hands; the hands and the feet stay where the pose has
  them, so every blow lands on its tick and its spot. Small motions (`flex.ts`:
  settling, drifts, tremors, breaths) go over the killer (`sway.ts`, `lunge.ts`)
  and the victim (`suffer.ts`: he winces, folds, rocks on his knee, reaches out).
  They follow the lock's ticks and the kill's own seed (`fateOf()`): the same for
  everyone, at any frame rate, another from kill to kill.
- The xenomorph's killer sees his glory kill from its own eyes (the user, 2026-12-27;
  `src/client/xeno/feast/eyes/`), over the same lock: nothing on the wire. `createEyes()` poses the two
  apart with the renderer's own `animate()` and `stance()`. The view is led off the prey's drawn face
  (`lead.ts`): it stays on him, never goes into his head, and dodges his arms. His own body hangs under it
  (`hold.ts`), the claws on the shoulders as drawn; `bleed()` throws blood at the lens.
  For him alone the prey drops his gun early and pushes at its flanks, his arms off his face (`foe.ts`, `pins()`). The own player is
  posed among the runners meanwhile, not drawn (`Renderer.frame` with both `body` and `self`), for his
  prey's hands and blood. The view stays `EYES.HOLD` after the kill, looking down at the body, then goes back to
  his aim by 1.2 s; its vision stays on. A boss's execution keeps the camera outside. Rendered by
  `npm run shots -- --target feast-eyes --scene whole` (or `outside`, `plain`; `feast-eyes-ninja`,
  `feast-eyes-hunter`).
- The xenomorph's and the katana's killer of a boss watch a glory kill in third person (the user, 2026-11-16;
  `play/killcam.ts`): the camera leaves the head in a quarter second for the side of
  the two, the one with more room, a little behind the killer, looking at the
  middle of them, and turns slowly round toward their profile; it stays through
  the xenomorph's lock and 1.1 s after the kill (`KILLCAM.HOLD`), the katana's
  too, backing off to keep the thrown body in the shot, then comes back to the
  eye. The crosshair, the gun and the visor go meanwhile. Out of the xenomorph's
  head its vision goes too, from halfway out (`sees()`): the world and the prey
  in their own colours, no glow. The client's alone: nothing on the wire.
- The victim watches it from the same camera (the user, 2026-12-12: friends
  were glory killed and never saw by whom; `play/victim/`), for its whole
  length, then goes to the down view; after the fists' move it stays
  `KILLCAM.HOLD` more, on his fall. A crawler's latch has its own camera, in
  third person up to the respawn (`play/victim/death.ts`;
  [SURVIVAL.md](SURVIVAL.md)).
- Acid: an enemy's katana or fists that hit it cost him 1 hp, never another xenomorph's.
- The glory kills' sounds (the user, 2026-11-17; `sfx/gloryfx.ts`): cued on the
  ticks of the lock as the killer counts them, `sfx.ts`'s sounds. The
  xenomorph's: an impact as it lands on him, his cries in his own voice every
  0.35 s, its claws in his thighs, its hiss as it draws its head back, a shriek,
  the bite's crunch, its chewing; after the kill two more rakes, its landing, a
  low hiss as it crouches. The katana's: the cut down's zap and his cry, his
  knee on the roof, his panting, the blade's shing before the spin; after the
  kill, his body hitting the roof. The fists' on a man are the move's own
  (`Move.cues`, `Move.after`); on a boss (`FIST_CUES`, the user 2026-11-17): the effort and the jump of the bound, the left foot then the
  right landing, the fist's whoosh and its thud in his belly, his cry in his
  voice, his knee on the roof, his panting, the hand slapping onto his head, the
  killer's breath in and effort, the whoosh of the punch down; after the kill
  the head bursting (`SOUND.SMASH`, its own: a thump, bone cracking, a wet
  splatter) and his body hitting the roof. The cuts' swishes, the dashes, the
  frag's sounds are the game's own.
- Kills by any of these are `FRAG.CLAW`, but a glory kill's `FRAG.GLORY`.

## The ninja's parry (the user, 2026-11-16)

With the katana in hand the ninja meets the shots that come at him and strikes them back where he aims.

- Which: a ball of the gun (any charge), a round of the laser rifle or a
  vehicle's bolt; not a grenade, a missile or the katana's arc. It must come at
  him within `PARRY_ARC` (1.2 rad) of his facing, while he is passive and on his
  feet: not in a cut, a punch or charging one (the user: only when passive), not
  hanging, climbing, seated or stumbling (`fends()`, blade.ts). He parries up to
  `PARRY_PACE` (7.5 m/s: at a run, not at a sprint or in a dash, the user, 2026-12-24).
- How often: `Kit.parry`, `PARRY` (0.2, 0.7 before 2026-12-24) for the ninja, 0 for the others. The
  host rolls it (`roll()`, a hash of the tick, the ball and the ninja: the same
  match plays the same).
- What: the ball ends on his blade (its burst, no hit for its shooter), and one
  as strong leaves his eye along his look (`Room.deflect()`), or `PARRY_WIDE`
  (0.3) of the time `PARRY_SIDE` (1.2 rad) off it to his left or right, one side
  as often as the other (the user, 2026-11-16: so the foe in front is not killed
  too easily), his and his team's, with its full range again. It hurts at the
  full strength of the shot that came, not the half of his guns (`Flying.back`),
  and its hits and frags are his. Its id is his `shots` + 64 + his parries, u8,
  so it names no ball of his still in flight.
- Wire: nothing new; the sent-back ball is an ordinary ball of his.
- Animation (the user: a parry needs one): the blade snaps into the parry in
  `PARRY_IN` (0.06 s) from whatever hold it is in, then eases back by
  `PARRY_OUT` (0.38 s), with a streak like a cut's (`parrying()`, `deflect()`).
  In the own view (`DEFLECT`, katana.ts) the katana lies along the view's
  diagonal, the hilt at the bottom right and the point past the top left corner
  (the user: across the whole screen). On a runner (`DEFLECT_LOW`) the block is
  low, so that it guards him (the user): the fists before the belly, the blade
  forward and across the trunk to the height of the left shoulder. Both hands
  stay on the grip with the wrists straight (`clasp()` in body.ts), which pulls
  the fists toward the body's middle and lifts them to the chest when the blade
  turns upright; a parry stiffens the blade's line there (`turn`) so the hands
  move rather than the blade. The own view (`Body.parried()`) starts it when the
  snapshot shows the ball he sent back; a runner (`Renderer.parried()`,
  `Runner.parry`) is at its block `INTERP_DELAY` later, when the ball meets the
  blade where he is drawn.
- Feedback: a client hears hard steel (`KATANA_PARRY`, a faint `ZAP` under it) where a new ball
  of a player with the katana in hand appears: he fires none, so it can only be
  a parry. The class menu says it in the ninja's strengths.

## The marine's laser sabre and shield (the user, 2026-12-31)

"The katana is now exclusively a ninja weapon": wherever a marine (man, woman or astronaut) had the katana he has the laser
sabre, with the shield of light his left bracelet throws. What this file says of the marine's katana holds for the sabre: its
racks, its rank, its cuts, reach, damage and durations, the arc of energy, the charged cut, the executions and the saber locks.

- **Whose** (`shared/kit.ts` `Kit.sabre`): the class decides, over the same `blade` and `wield`; nothing more on the binary wire. The
  drawing asks `sabred()` (`gladius/bearer.ts`). The caves' guards and their chief are of the marine's class and keep their
  halberd; the Dictator, of it too, keeps his katana (`bossKit()` takes `sabre` and `parry` off him). `ARM.SABRE` names it in the kill feed and the counters.
- **Guard down** (the user, the same day): exactly the ninja's passive parry above (`fends()`, `PARRY`, `Room.deflect()`), with the sabre in hand
  alone: the shield springs open and the shot goes back; else he is hit.
- **Guard held** (`shields()`, `shared/gun/shield.ts`): a shot of the kinds `fends()` covers, from the front (`frontal()`), is stopped: no
  damage, not sent back. It tells (`fend` with `shot`) at most every `SHIELD_TELL` ticks a man.
- **Guard just raised** (`GUARD_PARRY`, the window that parries a cut): the shot is always struck back.
- Grenades, missiles, rockets, and shots from the side or the back pass. The ninja's katana held up still stops no shot. The chief's
  specials keep their own rules (`CAVES.md`). Cuts meet the guard as they meet a katana's ("Kenjutsu cuts that flow" on).
- The outcome is the host's alone and moves nothing the page predicts (`predict.melee.test.ts`, under every lag). Bots hold it up as they do a katana.
- **Drawing** (`gladius/`): `motion/` poses him, each frame from his state (`createBout()`, `boutOn()`); `bearer.ts` keeps the bout of a drawn player,
  `worn.ts` lays the pieces on him. The bracelet shows whenever he has the sabre, in hand or not. His gait reads `bare()`.
  In a lock (`motion/lock.ts`) the sabre bites the other blade one-handed and the shield springs open, his left forearm pushing behind it.
  His executions (`glory/sabre/`, in the `kills` chunk) are the katana's `skewer` and `trophy` beat for beat, over the same foe, in the right
  hand alone (arm `'sabre'` of `armOf()`, `Hilt.lean` the blade's slant in the fist): in the first the left hand grips his arm and flies out as the boot
  shoves him off; in the second it has his head, as with any blade. A boss's execution, which has no glory move, plays the slash.
  Its meshes are built as the match loads (`gun/warm.ts`). All of it comes with the `weapons` chunk, its sounds too.
- **Sound** (`sfx/sabre/`, played by `gladius/heard.ts`): out and away, the cuts, flesh, the shield open and folded, a cut blocked or parried, a shot
  stopped or struck back, in place of every sound of the katana; another's is heard where he stands. The hum is for him who holds it: one call
  (`SabreHeard.hum()`, `combat/frame/own.ts`). Rendered a sound a step as the match loads (`sabreAhead()`). `Sabre.wall()` is not played: a cut on a wall gives the client no event.
- Tests: `shared/weapon/shield.test.ts`, `shared/kit.sabre.test.ts`, `gladius/bearer.test.ts`, `gladius/heard.test.ts`. Pictures:
  `npm run shots -- --target katana-ward --cams guardfront --frames 120 --warmup 40` (`katana-duel`, `katana-own-cuts`, `glory-skewer-marine`:
  a marine is now drawn with the sabre there); the pieces and moves alone are targets `gladius` and `gladius-fight`.

## Secondary fire of the pistol and the Tesla gun (the user, 2026-11-23)

G or the right button with the pistol in hand fires a burst of three; with the
Tesla gun, an electric ring all round the player that slows and shocks every
enemy in it.

Rule / Value

- Burst: `KEY.SPECIAL` with the pistol in hand, the cooldown over, a shot in the
  battery and no charge: `BURST` (3) plain shots (power 1, `STRIKE.SHOT`), half
  the kit's cooldown apart (4 ticks, a ninja's 7), then twice the cooldown (15
  at most: `cool` has 4 bits). A swap, a reload, busy hands, a charge or an
  empty battery end it.
- Wire: `burst`, the shots left, is bits 6-7 of the charge byte (a charge holds
  60 at most), so the own burst is predicted exactly. No byte more.
- Ring: `KEY.SPECIAL` with the rail gun in hand, not hot, not swapping,
  `RING_COST` (20) ticks in the capsule: they are spent, the gun is overheated
  (`heat` `HEAT_MAX`, `hot`: 2 s before it fires again) and `shots` counts one
  (`STRIKE.RING`).
- Hit: Host only (`Room.ring()`): every enemy within `RING_R` (6 m) on the floor
  plane of the shooter as he drew them, within `RING_H` (2.5 m) of his height
  and with no brush between the two chests, takes 1 hp at once and is electrocuted (`slow` `RAIL_TICKS`: 1 hp
  a second for 3 s, slowed), then, still up and in no lock, shocked:
  `SHOCK_TICKS` thrown `RING_KNOCK` (about 1.5 m) outwards, `zap`. One hit for the
  shooter.
- Feel: `tesla()` in `beams/tracer.ts`: a jagged loop of the bolt's lightning
  just off the floor, out to `RING_R` in a third of its 0.5 s, with five bolts
  from the chest out to it, a new shape each frame, and a faint light (a strong
  one washed the white roofs out). A deep zap and a crack under it; the view
  shakes as for a grenade, no kick up. Others' rings are read off `shots` with
  the rail gun in hand.
- Victim (the user, 2026-12-04): an enemy the bolt holds, or who is `slow` after
  the ring, is drawn electrocuted (`src/client/tesla/`): lightning along his
  drawn skeleton, arcs to the ground, a violet light and a small convulsion.
  The bolt thins with distance so that it hides no far target; the ring is drawn
  at waist height too. Client only: nothing is sent for it.
- Victim (the user, 2026-12-04): an enemy the bolt holds, or who is `slow` after
  the ring, is drawn electrocuted (`src/client/tesla/`): lightning along his
  drawn skeleton, arcs to the ground, a violet light and a small convulsion.
  The bolt thins with distance so that it hides no far target; the ring is drawn
  at waist height too. Client only: nothing is sent for it.

## Finer impacts and molten marks (the user, 2026-11-28)

The pistol's and the laser rifle's impacts were too big. They are finer now, and each leaves a
mark of molten metal on what it hit, like a bullet's mark but burnt by a laser.

Part / Behaviour

- Splash: `burst()` in `beams/tracer.ts`: the splash swells to `SPLASH_WIDE` of
  the ball's halo, 0.45 for the pistol and 40 % of that for the rifle's red ball
  (the user, 2026-11-28: too coarse over the mark); 5 sparks at 2.2 m/s for the
  pistol, 7 at 2.8 m/s for the rifle; a light of 3 m. `burst(at, red, true)`
  keeps the old wide splash, with no mark (the station's strike).
- Face: `surface()` in `melt/`: `balls.frame()` gives each ball's burst with the
  way it flew; a thin `ray()` from just behind the ball's centre finds the face
  it stopped `PLASMA_R` short of, and two more beside it give the face's normal.
  A burst on a body or in the open finds no face and leaves no mark.
- Mark: `melt()` and `drawMelt()`: a ragged patch of 10 triangles, `MELT_R` (3
  cm) across its middle, flat on the face 6 mm off it, unlit and added to what
  is behind. It goes from bright yellow through orange to a dull red in `MELT`
  (2.4 s), shrinking a little, with a faint halo for its first 40 %.
- Cost: `MELTS` (80) marks at most, the rim worked out when made: 60 vertices a
  hot mark, 30 a cooler one; 48 hot marks (a rifle's 2.4 s of fire) draw in 0.12
  ms on the dev Mac (Vitest, Node 24), 80 in 0.19 ms. The rifle's bursts throw
  17 fewer sparks each, about 900 vertices fewer in a firefight.

Rule / Value

- Burst: `KEY.SPECIAL` with the pistol in hand, the cooldown over, a shot in the
  battery and no charge: `BURST` (3) plain shots (power 1, `STRIKE.SHOT`), half
  the kit's cooldown apart (4 ticks, a ninja's 7), then twice the cooldown (15
  at most: `cool` has 4 bits). A swap, a reload, busy hands, a charge or an
  empty battery end it.
- Wire: `burst`, the shots left, is bits 6-7 of the charge byte (a charge holds
  60 at most), so the own burst is predicted exactly. No byte more.
- Ring: `KEY.SPECIAL` with the rail gun in hand, not hot, not swapping,
  `RING_COST` (20) ticks in the capsule: they are spent, the gun is overheated
  (`heat` `HEAT_MAX`, `hot`: 2 s before it fires again) and `shots` counts one
  (`STRIKE.RING`).
- Hit: Host only (`Room.ring()`): every enemy within `RING_R` (6 m) on the floor
  plane of the shooter as he drew them, within `RING_H` (2.5 m) of his height
  and with no brush between the two chests, takes 1 hp at once and is electrocuted (`slow` `RAIL_TICKS`: 1 hp
  a second for 3 s, slowed), then, still up and in no lock, shocked:
  `SHOCK_TICKS` thrown `RING_KNOCK` (about 1.5 m) outwards, `zap`. One hit for the
  shooter.
- Feel: `tesla()` in `beams/index.ts`: a jagged loop of the bolt's lightning just off
  the floor, out to `RING_R` in a third of its 0.5 s, with five bolts from the
  chest out to it, a new shape each frame, and a faint light (a strong one
  washed the white roofs out). A deep zap and a crack under it; the view shakes
  as for a grenade, no kick up. Others' rings are read off `shots` with the rail
  gun in hand.

## Melee reach, daze and hit feedback (the user, 2026-11-28)

Cuts missed too often and a hit felt flat. The katana's four cuts and the xenomorph's claws now
reach further and wider, swing a little quicker and ampler, slow whoever they hit, and every landed
blow shows, sounds and, for the own one, is felt.

Part / What it does

- Reach: `CUTS` (`constants.ts`): the thrust 3 m and 0.4 rad, the cuts across
  2.6 m and 1.4 rad, the slash 2.6 m and 0.65 rad, the lunge 3.6 m. The claws
  (`CLAW`) 2.4 m and 1 rad.
- Pace: Some 15 % quicker: the thrust 24 ticks (strike at 8), across 29 (11),
  the slash 34 (14); the claws 14 (5). `EXEC.CUTS[1]` follows the slash so its
  strike is still the lock's last tick.
- Amplitude: `BROAD` and `BROAD_TRUNK` (`katana.ts`): the cuts across and down
  swing 15 % wider round the guard and twist the trunk 30 % more, coming on out
  of the guard and going back into it. Not the thrusts, the arcs or the leap.
  The claws' `RAKE_UP` and `RAKE_DOWN` (`body/fingers.ts`) are wider too.
- Daze: Host and prediction (`physics.ts`): a foe a cut, a blow or a swipe hits
  and does not put down gets `daze` `DAZE_TICKS` (1 s). Once his stumble is
  over, his floor speed is capped from `DAZE_SPEED` (2 m/s) back up to
  `SPRINT_SPEED` as it runs out. One byte more per player on the wire (65).
- Feedback: `src/client/melee/`: the client finds each landed blow (its
  attacker's `hits` went up mid-swing, and a foe within the swing's reach, with
  `SLACK`, lost health). The victim gets a glowing scar on his chest along the
  blade's way (`scars.ts`): white hot, yellow and orange for 1.5 s, an ember by
  `SCAR_LIFE` (4 s), three streaks for the claws, gone when he is down. Blood is
  thrown the way of the cut, more on a kill, with the blade's sparks. Each blow
  has its own sound: `KATANA_HIT_A`/`_B` (katana; `KATANA_DEEP` for a heavy
  or last cut, `KATANA_KILL` over it), `SLICE` and `KILL` (the Hunter's blades),
  `REND` and `KILL` (claws), and `SEVER`
  (`sfx/layers.ts`).
- Own blow: A hit-stop (`STOP`: the drawn clock stands still 55 ms, 80 for a
  heavy cut, 110 for a kill; the camera stays free), a short shake rolled toward
  the cut's side and a zoom of the view by a few degrees (`Effects.smite`).

## The power-ups: the double damage and the super armour (the user, 2026-11-28)

One of each a map, on its centre line, where it is seen from afar but hard to reach (`WorldDef.furies`,
`WorldDef.plates`, after the armours in `Snapshot.packs`; constants after `ARMOR_BACK`).

What / How

- Double damage: Taken by anyone up within `PACK_R` (again while it runs: it
  starts over): `PlayerState.fury`, `FURY_TICKS` (20 s), the host's alone.
  `Room.harm()` doubles every point its holder deals to another, whatever the
  weapon (the ninja's halves too, after they are banked). Lost on going down.
  Back `BOON_BACK` (60 s) after it was taken.
- Super armour: Taken by a class with armour short of `SUPER_ARMOR` (8): the
  armour filled to 8. A vest only fills to `ARMOR_MAX` (3), so it never takes it
  back down; worn under 3 a vest fills it to 3. Lost on going down. Back
  `BOON_BACK` after it was taken.
- Wire: The armour is 4 bits: its low two bits 6-7 of `lost`, its high two bits
  4-5 of `mag` (the gun's battery, `GUN_MAG` 15, keeps bits 0-3). Whether a
  double damage runs is bit 6 of `mag` (the ticks stay on the host).
- Drawn: `src/client/boons/`: the double damage two red crystals turning each
  its own way over a white-hot core, glowing and beating; the super armour the
  armour's cuirass (`armour()` in `render/props.ts`) recoloured gold, 1.3 times as big,
  its shield white-blue.
- Its holder: Tinted a light red with a red glow at his edges (`Fu` in the scene
  shader: his team's colour still shows), in third person (`glowRanges`,
  `glowPieces` with the glory kill's pulse) and in his own first-person view
  (`FrameView.fury`, around the own body's draw). The HUD shows "2× damage" over
  the health, beating (`Hud.fury()`).
- Sounds: `SOUND.FURY` over every shot of a holder, his own and the others'
  where they are; `FURY_TAKE` and `PLATE_TAKE` when taken, with the power-up's
  name in the middle of the screen in its colour (`Hud.banner()`'s `color`: red,
  gold). All original, synthesized as the others (`sfx/layers.ts`), after Quake
  3's quad damage only in spirit.
- HUD: The armour's gold pips go up to `SUPER_ARMOR`.

Where they stand (each flown with the physics in `src/shared/boons.test.ts`):

- **Landfall**: two tall islets on the centre line behind the tail (`SPIRES` in `shared/beach/islets.ts`,
  their form the same either side of the line), 2.3 and 2.4 m over the water: too high to climb from
  it, a jump from the islets beside them, 2.5 to 5 m off and 1.1 to 1.5 m lower, and a pull up. The
  double damage on the nearer, the super armour on the further.
- **Highline**: the double damage half way along the Spine's 0.5 m beam over the plaza (26 m); the
  super armour on the plaza's glass canopy (21.9 m), a long jump down from the platforms over
  Midtown's ladder, 6.3 m off.
- **Tranquility**: two rock spires in the middle of the rille (`SPIRES` in `moon.ts`, drawn as the east
  stones), 7 to 8 m from either lip and over 2 m up: a sprint, a jump and a pull up over the void.
  The double damage on the west one, the super armour on the east one.

Bots do not go for them.

## Breathing at rest (the user, 2026-11-28)

Standing still, the weapon in the first person breathes: it rises and falls 4 mm once every four
seconds, its nose 0.6° with it, and drifts 3 mm across in a slow figure eight with a 0.8° roll
(`src/client/body/idle.ts`). A gun held in both hands does not roll, so the left hand stays on its
front grip. `holster()` adds it to every gun and `blade()` to the katana's guard.
It fades out as the holder walks, where the stride's sway takes over, and holds still through a
swap, a cut and a saber lock.

Every seven seconds at rest a gun held in one hand is looked at (the user, 2026-11-29): in half a
second it comes up 2.5 cm and 3 cm toward the middle, turns its nose 17° left and rolls its top 20°
right, so that its left side faces the eye, holds, and goes back in half a second (`lookOf()`).

## The rocket launcher (the user, 2026-12-04)

Six barrels in a drum, loaded while a button is held and launched together, as Unreal Tournament's;
its finish is its own (2026-12-06).
The marine's and the astronaut's seventh weapon. Its numbers live in `src/shared/rocket/constants.ts`,
its rules in `src/shared/rocket/`.

- Taking it: `TeamDef.rocket`, for a class whose kit takes it (`Kit.rocket`): `ROCKET_MAX` (24)
  rockets (`rockets`), the barrels empty. Red's racks (blue's are mirrored): Highline's plaza (45, 15,
  131), Tranquility (114, 0, 154), Landfall's open sand (52, 180), Seraphfall's perch (54, 178.5),
  ROOFTOPS (8.5, 10, 69; blue's 19.5, 12.4, -1.2). Lost on going down. The racks show the flak shotgun
  for now.
- Choosing it: Key 7, or the wheel: `KEY.BLADE` with `KEY.RAIL`, `KEY.RIFLE` clear. In hand: `rocketed`.
- Loading: `feed()` (`rocket/trigger.ts`). A press of FIRE puts a rocket in a barrel at once, held one
  more each `ROCKET_LOAD` ticks; the release or the sixth launches them (`STRIKE.ROCKETS`). SPECIAL
  (G or the right button, held: `play/input.ts`) does the same with grenades (`STRIKE.BOUNCERS`). `loading`
  runs the wait to the next rocket, and to the next press after a launch. A switch of weapon, busy
  hands or a vehicle's wheel drop what is loaded, unspent.
- Flight: `rocket/shells.ts` makes the volley, `soar()` (`rocket/flight.ts`) flies each a tick at a time
  in float32. Rockets leave side by side, `ROCKET_FAN` apart; with SPECIAL pressed as they load (`tight`),
  as one bundle turning round the look. A grenade is a point that bounces, lies still on a floor and
  bursts on an enemy or at its fuse (`BOUNCER_FUSE`).
- Damage: `Room.boom()` with `ROCKET_HP` at the body, nothing from `ROCKET_BLAST` metres: enemies and the
  owner, no teammate, no push. A katana does not send them back. A kill is `FRAG.ROCKET` (9).
- Wire: Two bytes more a player, 76: `rockets` + 1 and `tubes`; `loading` and `volley`; `rocketed`,
  `inRocket` and `tight` in the flak shotgun's byte. `Ball.power` is `ROCKET` (22) or `BOUNCER` (23).
- Bots: They may pick it up, and never ask for it.
- Model: `src/client/gun/rocket/`. Blue steel greys worn on `GLOSS`, one orange part (the rail on the
  right), a plain grey plate with stencilled numbers, fins cut square at the front. The collar's screen
  shows six lights, one lit a rocket loaded for the volley (`screen.ts`). The rockets are matte grey
  with a dark nose and one orange band, in the drum and in flight.
- Looks: `src/client/rocket/`. Flames, smoke and fireballs are soft sprites
  (puffs) in one instanced draw (`pass.ts`, `glsl.ts`): `fx.ts` gives each its birth, speed and life, and the
  GPU ages it. A trail thins seen end on, so that a volley does not blind who fires it. The rockets and grenades
  are solid (`shells.ts`), drawn larger in flight than in the drum. At most five lights (`fx.ts`, `lights()`).
- Sounds: `sfx/layers/rocket.ts`: the drum turning, a rocket rammed home, the launch, a grenade's bounce, the blast.
  `combat/rocket.ts` times them to what is drawn.
- In others' view the launcher aims along the look and the trunk leans with it (`soldier/carry.ts`).

## The repeating crossbow (the user, 2026-12-31)

The ninja's sixth weapon: a crossbow fired fast from a magazine, whose bolts of energy hurt a lot. Its
numbers live in `src/shared/crossbow/constants.ts`, its trigger in `src/shared/crossbow/trigger.ts`.

- Fields: the rocket launcher's and the flak shotgun's, so that the wire is unchanged: `rockets` the bolts in
  the magazine (`CROSSBOW_MAG`, 30, as an AK-47's; -1 without the crossbow), `flak` the bolts carried, those
  in the magazine included (`CROSSBOW_MAX`, 90), `rocketed` in hand; `tubes`, `shells` and `volley` stay 0.
  Code that reads them asks for the ninja first: his `flak` is never a shotgun (`gun/hands.ts`,
  `play/input.ts`), and a change of class to or from the ninja empties them (`room/receive.ts`). The client's drawing marks the state (`PlayerState.crossbow`,
  `ninja/crossbow/marked.ts`): `kindOf()` then gives 3, the laser rifle's hold and reload.
- Taking it: rank 7, or the rocket launcher's rack. Lost on going down. An unranked ammo pack holds no
  bolts, as it holds no rockets.
- Choosing it: key 6, or the wheel: `KEY.BLADE` with `KEY.RAIL`, as the launcher.
- Firing: FIRE held shoots a bolt each `CROSSBOW_COOL` ticks (5 a second), straight, at
  `CROSSBOW_SPEED` (1000 m/s, up to 200 m: the pistol's plasma's, by a test): `CROSSBOW_HP` (4), twice on the head. `Ball.power` is `QUARREL` (25). The magazine is
  swapped at its last bolt or on R (`CROSSBOW_RELOAD`, 1.5 s). The HUD counts it in figures, 30 then 60 to
  spare. A pack or a refill fills the bolts carried; the magazine fills as it is swapped.
- G or the right button zooms, as the yumi, with the harpoon's crosshair (`play/vision.ts`).
- Model: `src/client/ninja/crossbow/`: `model.ts`, `held.ts` (in hand: the string back and a bolt on it
  past half the wait), `hold.ts` (the left hand under the fore stock between the battery and the
  cables; the battery's well). Cameras: `npm run shots -- --target crossbow`, `--target crossbow-reload`.
- Looks and sounds: the bolt glows, a streak `QUARREL_TRAIL` (6 m) behind it (`beams/paint.ts`), its shot and burst are `combat/crossbow.ts`. Its sounds
  are its own (`src/client/sfx/crossbow/`, rendered by the marine's guns' renderer and banked with them as the
  match loads); their levels and the reload's moments are in `ninja/crossbow/sounds.ts`.

## The flak shotgun (the user, 2026-12-01)

A sawed-off side-by-side double barrel for the marine, after Unreal Tournament's flak cannon: one
barrel throws hot shards that bounce off the walls, both at once a point-blank blast of pellets.
The marine's sixth weapon; no other class takes it. Its numbers live in `src/shared/flak/constants.ts`
(re-exported by `constants.ts`), its rules in `src/shared/flak/`.

Rule / Detail

- Taking it: A fifth rack a team, `TeamDef.flak`, on the third route of each
  map: Highline's Lowline past its sign (84, 14.5, 166 for red, mirrored for
  blue), Tranquility's (80, 0, 156 and 80, 0, 124), ROOFTOPS' (21, 10, 69 and 7,
  12.4, -1.2). On arrival, for a class whose kit takes it (`Kit.flak`, the
  marine's `FLAK_MAX`): `FLAK_MAX` (24) shells carried (`flak`) and both barrels
  loaded (`shells`, `FLAK_LOAD` 2, part of `flak`). Every rack serves both
  teams. Lost on going down.
- Choosing it: Key 6, or the wheel: `KEY.RAIL` with `KEY.RIFLE` (the u16 of keys
  is full, so the pair asks for it). In hand: `flaked`.
- Fire: FIRE: one barrel (`STRIKE.FLAK`), `FLAK_SHARDS` (8) shards in a cone of
  `FLAK_CONE` (0.06 rad) round the look, a sunflower pattern turned by `shots`
  (`spread()`), `FLAK_SPEED` (120 m/s), `FLAK_HP` (1) each. A shard bounces off
  the brushes like light off a mirror (`ricochet()`, `flak/bounce.ts`), up to
  `FLAK_BOUNCES` (2) times, over a path of `FLAK_RANGE` (25 m); it bursts on the
  next brush, on an enemy or at the end of its path. Held, it fires again
  `FLAK_COOL` (15) ticks later.
- Blast: SPECIAL (G or the right button): every loaded barrel at once
  (`STRIKE.BUCK`): `FLAK_PELLETS` (7) pellets a shell in a tight cone of
  `PELLET_CONE` (0.045 rad), `PELLET_SPEED` (400 m/s), `PELLET_RANGE` (12 m), no
  bounce, `FLAK_HP` each: both barrels point-blank put down a full `HP_MAX`.
- Damage: Each shard or pellet is a gun hit of `FLAK_HP`: doubled by a fury,
  halved on a ninja's armour as the gun's, parried by a ninja as a ball. A kill
  is its own frag, `FRAG.FLAK` (8), with its icon in the kill feed.
- Reload: Broken open when both barrels are spent, or on R (`KEY.RELOAD`) with
  room in them: `FLAK_RELOAD` (78 ticks, 1.3 s), then `min(FLAK_LOAD, flak)`
  shells. A switch of weapon drops it.
- Shots: `pull()` (`flak/trigger.ts`) spends the shells and counts every ball in
  `shots`; `shards()` and `pellets()` (`flak/shells.ts`) name them up to it, so
  the shooter's client makes the same balls the host does. `Ball.power` is
  `FLAK_SHARD` (11) or `FLAK_PELLET` (12); `flakOf()` tells them apart from the
  gun's.
- Host: `Room` runs them as balls (`room/step.ts`, `room/shots.ts`), the shards
  through `ricochet()` instead of `fly()`.
- Wire: Two bytes more a player, 67: `flak` + 1 (0 none), then bits 0-1
  `shells`, bit 2 `flaked`, bit 3 `inFlak`.
- Bots: Fetched and used: see
  [bots](BOTS.md#the-flak-shotgun-the-user-2026-12-01).
- Model: `src/client/gun/flak/`: blocked out in Blender, then built in code: the
  two thick barrels on a hinge (`barrels.ts`, tipped open through a reload) under
  a stepped top rib with a block sight (`plate.ts`), the standing breech with its
  two round bosses, latch and top lever (`breech.ts`), the action, its hinge bar
  and guard (`fixed.ts`), the walnut stock under the action's pointed steel
  tongues (`stock.ts`), scroll engraving on the bosses at the close level
  (`engrave.ts`), brushed polished steel and walnut in the scene's shader (`glsl.ts`).
- Shot and reload, after a super shotgun's reference video (the user, 2026-12-04):
  the reload starts on the tick after the last shot, so it plays the video's 1.3 s
  in real time, its first quarter the recoil. `FLAK_STEPS` (`steps.ts`) has every
  moment as a share of `FLAK_RELOAD`, for the own view and the others alike: the
  barrels drop open, the two spent shells fly out (`eject.ts`), the chambers
  smoke, the left hand brings two shells in their clip and pushes them home, a
  flick snaps it shut. `body/reload-view.ts` has the gun's way through it in the own
  view, as keys; `body/flak-hand.ts` the left hand's. The flash and the smoke are
  soft sprites of the rocket launcher's store (`beams/flak.ts`), the flash's heart
  drawn with the own gun (`blaze.ts`); one barrel kicks and flashes less than both.

## Marksman weapons: the slow pistol, the one-shot bow and harpoon (the user, 2026-12-10)

The plasma pistol (every class's) became a slow, very precise, long-range weapon, and the ninja's
bow (at full draw alone since 2026-12-24) and the Hunter's harpoon one-shot kills that sever what
they hit.

- Pistol (`src/shared/constants/guns.ts`): `GUN_COOLDOWN` 15 ticks, 4 shots a second (7 before).
  `cool` has 4 bits on the wire, so 15 is the most; the wire format is unchanged. A plain shot
  takes `PLASMA_HP` (2, 1 before), a charged ball `PLASMA_HP` times its strength, the Hunter's
  pistol 1.5 times that: about the same damage a second, and a full charge puts any foe with no
  armour down again. Hulls take the same. `PLASMA_SPEED` 1000 m/s (16.7 m a tick), apart from
  `RIFLE_SPEED`, which keeps 400; `GUN_RANGE` 200 m (80 before). `fly()` sweeps a whole tick's
  step against the brushes and the bodies, so the fast ball goes through no body or thin wall.
  The shoulder cannon keeps the old 80 m lock range (`HUNTER_LASER_RANGE`) and its laser's look
  its old speed.
- A shot for every click (the user, 2026-12-12): a plain shot, the Hunter's pistol's too, leaves
  `GUN_TAP` (1 tick) of cooldown in place of 15, so it goes as fast as the player clicks; a charged
  shot and the burst keep `GUN_COOLDOWN`. `src/client/play/clicks.ts` gives each press and each
  release a step of its own, so a click shorter than a step is not lost. The damage is unchanged.
  The bots keep 4 shots a second (`paced()` in `src/shared/bot/combat.ts`).
- The press fires (the user, 2026-12-12; the release did before): a plain shot at once, then FIRE
  held on charges the next, which leaves on the release once it is worth two shots (`powerOf()`, 23
  ticks). Let go before, it fires nothing more, so a slow click is one shot. A charged shot
  therefore costs the press's shot too.
- Its punch (the user, 2026-12-12; `src/client/combat/pistol.ts`, client only): a plain shot kicks
  the gun and the view half again as far (`PUNCH`); the look climbs with a series and comes back
  down 0.15 s after the last shot, less what the player pulled down himself (`settle()`). The shot
  has a crack, a chest punch and a sub, under 0.11 s, and rises a little through a series; so does
  the hit sound, more. A ball that bursts on a body sprays sparks, thuds, and throws back the
  shoulder it struck (`joltOf()`, `JOLT` in `src/client/soldier/data/animate.ts`). Render it with
  `npm run shots -- --target pistol --frames 110 --warmup 50`.
- The laser rifle's rounds do the same to a body, lighter (the user, 2026-12-12; `ROUND` in
  `pistol.ts`): 0.45 of the jolt, so that 20 a second make him shudder without pinning him back,
  5 red sparks, and a thud each 90 ms at most. The way he is thrown turns from one round's to the
  next's (`JOLT_TURN`). The Hunter's wrist laser, which fires the same rounds, too. `--target rifle`
  renders it.
- The aim opens under fast fire (the user, 2026-12-12; `src/shared/gun/spread.ts`), the pistol's
  clicked and the laser rifle's held alike. The first shot is dead on; `bloom` grows by a shot and
  closes whole in 0.3 s of rest (`BLOOM_MAX` ticks), so 4 pistol shots a second stay dead on. At 8
  clicks a second the pistol hits a still man's chest every time to 20 m, about half the time at 30 m. The
  rifle held strays up to 0.02 rad after 0.75 s; its first 8 rounds are tighter than the 0.012 rad
  every round had before. The burst (G), the charged shot, the Hunter's other weapons and the ninja's
  are unchanged. Four ticks round the crosshair's dot show how far the next shot may go. `bloom` is
  on the wire for the prediction's replay; `stray` is set by the step that fires.
- The burst (G): still `BURST` shots half the cooldown apart (8 ticks), then
  `min(15, 2 * cool)`: 15 ticks, the wire's most. Held on G it fires about 5.8 shots a second,
  more than the 4 of held FIRE (before: 8.2 and 8.6).
- Bow (`src/shared/ninja/constants.ts`): a tap's arrow takes 2, a half draw's 4, twice that on the
  head and the armour first; a full draw's (1 s) puts any foe down through any armour (`ARROW_HP`
  `[2, 4, Infinity]`, the user, 2026-12-24: any draw killed since 2026-12-10). The bots draw it
  fully past 15 m, and let go at half draw closer or on a foe that arrow would put down (`early()`,
  `src/shared/bot/arsenal.ts`). The draw also sets the arrow's speed (`ARROW_SPEED`): 55, 90 and 130 m/s since 2026-12-14 (70, 110 and 160 before). It falls on the
  way (`loft()`, `plasma.ts`): `ARROW_FALL` of the map's gravity, 9.8 m/s², half that on the moon.
  At full draw it is 0.7 m lower at 50 m and 2.9 m at 100 m. The bots aim above by as much.
  `ARROW_RANGE` 300 m since the same day (250 before, 120 until 2026-12-10).
- Harpoon: `HARPOON_HP` `Infinity` (99 before), `HARPOON_RANGE` 250 m (90 before).
- In a tactics match alone (the user, 2026-12-24) neither kills a fresh fighter: an arrow takes 2, 4
  or 5 by its draw, a harpoon 5, armour first, and one hit from an enemy takes 6 at most, headshot
  and double damage counted (`WOUNDS` in `src/shared/tactics/data.ts`, `Room.wounds`,
  `src/shared/room/wounds.ts`). A piece comes off on the hit that kills.
- Severing (`pieceOf()` in `src/shared/survival/limbs.ts`, called from `room/shots.ts`): an arrow
  or a harpoon that puts a foe down sets `PlayerState.lost` to the head or the limb it hit, as a
  katana cut does, or `LIMB.NONE` for a hit on the torso (the chest band within `ARM_SIDE` of the
  body's axis; further out it is an arm). On any class. The harpoon no longer shreds the body;
  the Hunter's pistol and shoulder cannon still do. The clients draw the piece severed for a man
  or a Hunter, and burst at a raw stump for a xenomorph, as for a katana cut.

## The plasma pistol after a reference video (the user, 2026-12-15)

The look follows a Doom 3 plasma gun seen in a reference video (0:15-0:20); inspiration only, no
asset taken. Builders in `src/client/gun/plasma/` (`body.ts`, `flank.ts`, `prism.ts`,
`greebles.ts`; numbers in `data.ts`).

- A flat deck with a recessed panel, a rod along the top-left edge, bevelled flanks, a front block
  with a two-prong sight and lit fins, a faceted grip and crescent, small lit buttons, status
  lights, vents, screws, seams and a detailed rear.
- The ammo screen sits in its own tilted housing, a third of the way forward and 20 % smaller. It
  shows the battery's shots big and the spare shots (`ammo - mag`) small (`spare` input of
  `readout()` and `held()`, passed from `body/draw.ts`).
- Polished chrome grey with 200 fine geometry scratches (near level only), the grip in gunmetal.
  The cyan lights and the red low-battery twin stay. No GLSL change.
- Vertices: near 5010 to 9378, far 1806 to 2136. Unchanged: grip envelope, trigger, `PLASMA_FIST`,
  `PLASMA_WELL`, the reload, `REAR`, `MUZZLE`, the Hunter's pistol and every gameplay rule.
- Sound: the LASER shot has a deeper sub, a wobbling 900 to 500 Hz gurgle and a 5 kHz sizzle.
  `PLASMA_TAIL` (id 154) is a 0.6 s electric cooling tail, played once when a series of 3 or more
  own shots stops for 140 ms (`cooled()` in `combat/pistol.ts`, `cooled` in `combat/state.ts`).
- Render: `npm run shots -- --target pistol --cams plasmatop,plasmadeck,plasmaside,gunfp,gunfoe --ref 15626bec`
  and `npm run shots -- --target reload --cams reloadfp --frames 100 --warmup 57 --ref 15626bec`.

## Headshots (the user, 2026-12-09)

- An aimed hit on the head does `HEADSHOT` (2) times the damage. The hitbox
  stays the body's cylinder; the head is only the real head (the user,
  2026-12-09): the shot's line passes within `HEAD_R` (0.15 m) of the body's
  vertical axis at `HEAD_FROM` (0.85) of `heightOf()` or over, about the chin on
  a 1.80 m body, lower in a crouch. `headOn()` in `src/shared/headshot/line.ts`
  takes the line's closest approach to the axis on the part of it inside the
  cylinder, not the entry point, for the balls and the rail gun alike. The
  projectile's radius does not widen `HEAD_R`. A xenomorph's burst limb keeps
  its own `SHOULDERS` band (`burstOf()`).
- Aimed shots only (`aimedKind()` in `src/shared/room/shots.ts`): the pistol's
  plasma, plain and charged (the Hunter's too), the Hunter's harpoon and disc,
  the vehicles' bolts, the ninja's shuriken and arrows, and the rail gun, whose
  drain runs twice as fast while the bolt holds the head (where the shooter drew
  him). A laser rifle round on the head counts `HEADSHOT` toward `RIFLE_HITS`.
  Not the blasts (rockets, grenades, bombs), the flak's shards and pellets, the
  blades, fists, claws and arcs, the kusarigama's chain (its grip never takes
  the last point) or a ball sent back by a katana.
- The host tells the shooter alone with the text `{"t":"head"}` (12 bytes, only
  on a headshot, before any frag it makes): his crosshair's marker shows amber
  for `HEAD_MS` and `SOUND.HEAD_HIT` plays over the plain `HIT`. A kill's
  marker shows over it. Presentation only: no prediction, no snapshot field.
- Bots aim `Persona.head` of their shots at the head's centre on the axis
  (`(1 + HEAD_FROM) / 2`, about 0.92 of the height), the rest at the chest: `HEAD_NOVICE` 0.15 at skill 0 to `HEAD_GODLIKE` 0.5 at 7,
  about 0.35 at the default skill 4 (`src/shared/bot/constants.ts`). `heads()`
  is a fixed hash of the bot and its shot count, apart from `fails()`, so it
  draws none of the bot's rolls.
