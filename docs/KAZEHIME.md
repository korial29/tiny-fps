# Kazehime: the boss of the Hyōkō capital (the user, 2026-12-25)

The user asked for "their goddess of the wind, summoned" in two phases, agreed to the design below, and left the first
draft to the main session. The numbers are proposals. What every capital's boss shares is in [JARL.md](JARL.md) and
[BOSS.md](BOSS.md).

- **The attack on Ash Chapel is this fight** (`Rules.boss: 'kazehime'`), in place of capture the flag and its gold
  champion. The defence of that capital does not change.
- **The place** is a closed part of Seraphfall, its ruined nave, open to the sky, with an edge over the void on some sides.

## The body

A goddess 3 m tall, floating, never walking: a calm porcelain face, long hair and long torn sleeves carried by the wind, a
great circle of paper charms and wind turning behind her, a war fan in each hand. Dressed, dignified, frightening; original. Her hit
body is 0.55 m round and 3 m high.

## SUMMONING, 300

She hangs 4 m over the altar, half transparent, untouchable while a shrine stands.

- **Three shrines** stand round the nave, each held by a ninja priest (a bot, rank of the player). A priest down, his shrine can be
  broken (30 damage). The last one broken, she falls to the floor, whole and touchable, for 9 s; then the shrines and the priests
  come back, at most twice: after that she stays touchable, so that the phase always ends.
- **Wind blades**: crescents, slow (9 m/s) and wide, thrown in threes, flat (jump) or upright (side-step), told 0.7 s; 2 health.
- **Gust**: told 1 s by the leaves and her fans: everybody is pushed one way for 1.5 s; behind a cover, nobody is. It never
  carries over the edge a red who runs against it.

## EYE OF THE CYCLONE, 380

The storm closes in: outside a safe circle, 9 m then 7 m under half her bar, a red loses 1 health a second. The circle glides at
2 m/s, drawn on the floor, and never leaves solid ground. She flies 5 m up; the guns reach her throughout.

- **Updrafts**: two columns of wind in the circle carry whoever enters 5 m up, slowly down after: blades and claws reach her there. A hit
  from the air counts 1.5 times and fills her posture; full, she falls and KNEELs 3 s.
- **Feathers**: a fan of five blades at two reds in turn; **the wheel**: a ring of blades with three doors.
- **Dive**: told 0.9 s by a mark, she crosses the circle at 14 m/s, 3 health; missed, she stays low 2 s, spent.

A fall into the void costs what it does today in this mode; she is never carried there.

## Telling the player

Bar of two segments, "KAZEHIME". A line by act: "BREAK THE SHRINES · 2 LEFT", "SHE HAS FALLEN · STRIKE", "STAY IN THE EYE",
"RIDE THE WIND TO HER".

Prediction: the gust, the storm and the updrafts move the player, so they are pure functions of the snapshot's state,
run alike by the room and the predictor.

## Settled with the rules (2026-12-25)

Where this section and the proposals above differ, this one is what is played. The numbers are in `src/shared/boss/kaze/data.ts`
and `BARS`, tuned by [bot matches](BOTS.md) for 4 to 5 minutes and 3 to 5 downs a phase.

- **Bars 230 and 320**, for 300 and 380: bots won one fight in six with the first figures.
- **A shrine is a body of the room**, 0.6 m round and 2.2 m high, that never moves: every weapon, blade and claw hurts it by its own
  rules, with no case of its own. 24 health, none lost while its priest is up; an arrow or a harpoon that kills any man takes 8.
- **Three raises in all**: the first and two more. The third time she gets up she circles the altar, 0.4 m up, touchable by all.
- **When a blade or a claw reaches her**: fallen (9 s, damage as on a knee), after her last shrines, on her knee, spent, and from an
  updraft. The guns reach her in the eye throughout.
- **A hit from the air** counts twice, not 1.5 times: a blade gets there for a few seconds only. It fills three times the
  posture, and in the eye nothing else fills it, so that the ride is what brings her down.
- **Blades run on the floor.** They come down from her hands over the first 3 m: who stands right under her is safe. A cover
  stops them. A feather takes 1 health, not 2: five of them are the hardest to leave.
- **The gust** is 4.5 m/s, under a run (6), the same everywhere, toward the red she marks; a box within 4 m upwind shelters. It moves
  nobody through a box nor off the floor of the arena. None in the eye, where it would carry reds into the storm.
- **The eye** closes from 30 m at 4 m/s, rests 9 s, glides. **The updrafts stand still**, told 1 s as it comes to rest, 3.2 m
  either side of its middle, 7.5 s: a fixed column is easier to read, and exact in the prediction. The storm stuns nobody and
  leaves 5 s to a red who has just come back.
- **One attack at a time**, a pause after each (2.4 s, then 2 s), another red each time. Her dive's lane is fixed as it is told; a cover
  ends it. 0.6 s at least between two blows on one red.
- **Her end**: 3 s of farewell. The fight waits for the first input of a person, as the others'.

| Act                         | Tell                    | Dodge                                   | Damage                         |
| --------------------------- | ----------------------- | --------------------------------------- | ------------------------------ |
| CRESCENTS, 3                | 0.7 s each              | flat: jump; upright: side-step; a cover | 2                              |
| GUST                        | 1 s                     | a cover, or run against it              | none, pushes 4.5 m/s for 1.5 s |
| FEATHERS, 2 fans of 5       | 0.7 s each              | stand between two; a cover              | 1                              |
| WHEEL, 2 under half her bar | 1 s                     | one of its three doors; a cover         | 2                              |
| DIVE                        | 0.9 s                   | leave the lane (1.1 m each side)        | 3, a stumble of 0.5 s          |
| The storm                   | the circle on the floor | stay in it                              | 1 a second                     |

### What the arena, the model and the animator hold to

- **Arena.** `src/shared/altar/` is a placeholder. Hers needs one flat floor at one height under the whole fight (the blades run at
  `Lair.arena`'s height), `Lair.bounds`, three places in `Lair.shrines`, covers over 2.2 m, room for a circle of 9 m to glide, nothing over
  the fight below 7 m, and red's racks near its spawns: who comes back crosses the storm.
- **Model.** Her feet are at the body's place, her hands 1.6 m over them, her hit body 0.55 by 3 m. A player with `shrine` set is
  drawn as a shrine, not as a soldier.
- **Animator.** Each act's ticks left are in `BossState.t`; the blades, the gust, the eye, the updrafts and the lane carry their own
  exact clocks in `BossState.kaze`. Draw the blades with `reachOf`, `waysOf` and `footOf` (`boss/kaze/gales.ts`), the rule's own.
