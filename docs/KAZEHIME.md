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
