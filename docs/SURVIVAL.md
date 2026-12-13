# Survival: crawlers and zombies

Survival's base rules (waves, lairs, acid, the 8 s down) are in the
[README](../README.md#how-a-game-plays) and the module map of
[ARCHITECTURE.md](ARCHITECTURE.md#layout). This page holds what came on
2026-12-12: the crawler, its latch, the zombie and the crawler's burst. Every
tuned number lives in `src/shared/survival/crawler/data.ts` with its comment;
the client's own are in `src/client/survival/{crawler,rise,burst}/data.ts`.
Health is in game points: a man has 8, so the user's "15 damage" is 1 and
"30 HP or less" is 2.

## Rules (the user, 2026-12-12)

- **Crawlers.** From wave 2 one xenomorph in four (rounded) is a crawler
  (`PlayerInfo.kind`, `KIND.CRAWLER`): the Husk, a small long-legged parasite
  0.45 m tall, 2 HP, 1.5 times a man's speed. It bleeds no acid and hurts only
  by its leaps and its latch.
- **Leap.** On the ground it leaps at a man's face from up to 5 m, the face
  at most 2 m over or under it and in sight, aimed where he will be and
  steered in flight. A leap that reaches the face takes 1 HP and the crawler
  hops back off him; a miss leaves it stunned on the ground for 1 s. It
  leaps again after 0.5 s and keeps to the man it last leapt at while it can
  reach him, so it harasses him until he is at 2 HP or less.
- **Leap cry.** It cries as it takes off (`survival/crawler/cry.ts`), strong within 8 m and gone past
  28 m, four at once (`sfx/presence/`); its numbers are `CRAWLER_CRY` in `sfx/cry/data.ts`.
- **Latch.** A leap that lands on a man with 2 HP or less latches onto his
  head: a 2 s glory kill that nothing stops (`latch()` in `latch.ts`). His
  hands fight it and he sinks to his knee (`client/survival/crawler/`).
- **Zombie.** 2 s after the latch's kill the same bot lies in his body, in
  his class, body and colours, named Zombie in the xenomorphs' red, the
  crawler on its head, and rises over 3 s (lying still, convulsing as its
  talons grow, getting up; `zombie.ts`, `client/survival/rise/`). It can be
  shot meanwhile. It walks at 2.5 m/s and never faster: no dash, sprint,
  wall-run or speed gained in the air, low or off a ledge, whatever its bot
  presses (the user, 2026-12-13; `zombieKit`, `HASTE` in `latch.ts`). It has 8 HP, strikes 1.5 times as hard
  as a xenomorph and dies at once from a shot in the head. A man has at most
  one zombie up; the next wave brings a fallen zombie back as a plain
  xenomorph.
- **Hitbox.** Every hit meets a crawler's own body, a cylinder 0.3 m wide and
  0.5 m tall (`CRAWLER_BOX`, `body.ts`), on host and client alike; bots aim
  low at it. Tackles and body collision keep a man's size.
- **Burst.** A crawler bursts as it dies, the one riding a zombie too: plate
  shards, legs, a thick splash of pale ichor and a splat on the floor for a
  few seconds (`client/survival/burst/`). One that dies into its victim's
  body does not burst.
- **Glory kills.** None on a crawler, and no prompt: it is too small for the
  moves (the user, 2026-12-13; `glory()` in `tackle.ts`). A zombie at
  `GLORY_HP` or less is executed as a man is, and its crawler bursts with the
  last blow. Bots execute no one.
- **Victim camera** (the user, 2026-12-13; `client/play/victim/death.ts`,
  numbers in its `data.ts`). The victim sees nothing of this death from his
  eyes: on the latch's first frame the view cuts to a close shot of his face,
  then one camera eases back to his whole body, follows the zombie it rises as
  and, out of walls, stays until he respawns. It holds on the body when the
  zombie is put down or none rises. The latch is read off his own lock, since
  the crawler's is drawn 100 ms late. The HUD keeps the respawn count, small at
  the top, with no veil, crosshair or ammo, nor a name over his zombie. Other glory kills keep their ease.
- **Weapon away** (the user, 2026-12-13; `client/soldier/disarm.ts`). From the
  latch's first tick nothing is in hand, for every viewer and class, on the
  corpse and on the zombie; what is worn stays. A latch on a man with his blade
  out plays no saber lock.

## Lazy chunk

The client's drawing, camera and cry of all this come in the `survival` chunk,
loaded and warmed up before a survival match starts and by no other mode: see
[lazy chunks](ARCHITECTURE.md#lazy-chunks). New code that only a crawler or a
zombie needs goes behind `brood` (`src/client/survival/kit.ts`), with a guarded
call in the entry.

Its warm-up fills the GPU's piece store on Highline with 102.5 MB instead of
52.5 (a buffer of 134 MB instead of 67), for the rider's breath and the
talons: survival only, see
[the kill stalls](PERFORMANCE.md#a-glory-kill-without-the-stall-2026-12-03).

## Debug and harness

- `?crawlers=only` on the demo (`Rules.crawlers: 'only'`): every xenomorph is
  a crawler, from wave 1.
- Shot targets (`npm run shots -- --target <t>`, `scripts/shots/cameras/`):
  `crawler`, `latch`, `latch-ninja`, `latch-astro`, `latch-hunter`, `zombie`,
  `zombie-hunter`, `feast`, `rise`, `burst`, `burst-zombie`.
