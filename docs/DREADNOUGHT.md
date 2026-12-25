# The Dreadnought: the boss of the Terran capital (the user, 2026-12-25)

The user asked for "a dreadnought, a big robot" in two phases, agreed to the design below, and left the
first draft to the main session. The numbers are proposals, tuned by bot matches then by the
user's play. What every capital's boss shares (the team, the knee, BROKEN, the execution, RISE, the rules
of fair blows, defeat and surrender) is in [JARL.md](JARL.md) and [BOSS.md](BOSS.md).

- **The attack on Cinder Roof is this fight** (`Rules.boss: 'dreadnought'`), in place of capture the flag and
  its gold champion. The defence of that capital does not change.
- **The place** is a closed part of Highline, the roofs, with solid covers that stop bullets.

## The body

4 m tall, a walking siege machine, not a man in armour: a hull on two thick legs, a rotary gun for one arm, a crushing
fist for the other, missile racks on the shoulders, the reactor glowing in its back. Its hit body is 1.1 m
round and 4 m high. It turns slowly (1.2 rad/s) and walks at 2.5 m/s, 4 in phase 2. It climbs nothing.

**Its front is armour.** A hit from the front takes a quarter, from the side a half, from behind (the reactor, 50
degrees either side) all of it. Overheated or down, it takes everything from everywhere. The sparks and the sound of a
hit tell which. Three allies draw its aim, so that someone always has its back.

## FORTRESS, 540

- **Rotary gun**: spins up 1 s, its line on the floor, then sweeps an arc for 3 s, slower than a run; 1 health a hit,
  one each 0.6 s at most on the same red. Covers stop it.
- **Missiles**: 6 marks on the floor told 1.2 s, radius 1.8 m, 3 health: two at its mark, one at each other red, the
  rest between them. Half of the floor stays clear.
- **Stomp**: for who stays within 3.5 m over 1.5 s, told 0.8 s: 2 health and a push. It keeps its back from being free.
- **Overheat**: after three attacks it vents 4 s, still, taking everything: the opening, as GATHER is the Dictator's.

BROKEN, the execution tears its front plates off: half of its armour goes with them.

## CORE, 480

The reactor is bare, in its chest and its back: damage is whole from both, a half from the sides.

- **Charge**: told 0.9 s, 12 m/s straight, 4 health and a stumble; against a wall or a cover it is stunned, KNEEL at once.
- **Ground slam**: told 0.8 s, a ring 0.5 m high that runs out at 8 m/s to 16 m, 2 health: jump it. Two under half the bar.
- **Turning laser**: told 1.2 s, a beam at chest height that turns once in 5 s, 3 health: crouch under it, stay behind a cover, or
  run with it. Two beams, slower, under half the bar.
- **Overheat** again after the laser, 3.5 s.

Its death: the last execution, then the reactor blows (light and wave, harmless).

## Telling the player

Bar of two segments, "THE DREADNOUGHT". A line by act: "ARMOURED · HIT ITS BACK", "OVERHEATED · STRIKE", "JUMP THE WAVE",
"GET UNDER THE BEAM".

## Settled in lot 1 (2026-12-25)

- **Numbers changed**: the bars, 420 / 380 at first, are 540 / 480 (the bots beat it in 212 s on average); the gun hits a
  red once each 0.6 s, not 0.4: the rule of fair blows (`SPARE`) holds for every boss.
- **Killing shots** take 8 (`DREAD_BRUNT`), before the armour. A blast counts from where it burst, any other hit from who struck.
- **The snapshot** tells its heat, the line of what it does (`DreadState.line`, and `arc`, what it still turns by), its
  rings with their exact age, and the last hit with its plate (`hit`: `PLATE`, for the sparks and the sound). The missiles'
  marks are `BossState.strikes`.
- **Its body** pushes men and nobody pushes it (`physics/crowd.ts`, on both sides). It does not push a man it has just thrown
  off (`stun`), so that the prediction of a stumble stays exact. It has no head: no headshot.
- **Order**: gun and missiles in turn; charge and slam in turn, then the laser; a stomp keeps their turn and heats it too.
  1 s between two attacks.
- **The arena** is a placeholder, Highline's open plaza by its dais (`DREAD_LAIRS`), far from red's base.
- Numbers: `src/shared/boss/dread/data.ts`. Acts: `src/shared/room/boss/dread/`. Walls and floor: `boss/dread/ground.ts`.
  Bots: `src/shared/bot/boss/dread.ts`. Bench: docs/BOTS.md. It has no music of its own yet: silence.
