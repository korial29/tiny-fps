# The infiltration: the conquest's assassination (the user, 2026-12-28)

The user: "assault his fortified base, infiltrate, find a way in and kill the officer; there are his
guards to outwit. It happens at night, in the calm." And the mentor's words and voice change: seize
the chance to bring down one of their officers, located by our intelligence services.

## Settled by the user

- The player is **alone** against the officer and his guards.
- The alarm is **reversible**: a guard doubts for a moment, then raises it; the guards near search,
  the officer takes shelter; hidden long enough, the calm comes back.
- **3 lives**: a death puts the player back outside, dead guards stay dead, the third loses.
- **Several ways in** to discover; the officer's death wins at once, no extraction.
- **No music** during the match, the alarm included, to strengthen the feeling of stealth (2026-12-28).

Everything below is the main session's proposal, to tune by the user's play.

## Rules (`Rules.infiltration`, mode `assassination`, `src/shared/infiltration/`)

- Conquest only. Multiplayer assassination keeps its rules, two downs in 4 minutes.
- Red: the human, no bot, no escort whatever his rank or region bonus. Blue: 11 bots of the
  territory's holder: the officer, 2 bodyguards, 8 guards. A dead guard does not come back.
- One down of the officer wins. The third death, or the clock (480 s), loses.
- Tranquility leaves the pool for now: the fort has an ordinary gravity. The match's seed draws the
  officer's post and the 8 rounds walked; the walls never change, so host and client agree.

## Being seen and heard

- A guard sees in a cone, with a clear line (`hidden()`), at a distance cut by the night; crouching
  shortens it, sprinting lengthens it. Behind him, nothing. Bots know the player only by this: no
  aim, goal or gaze may read a player that nobody noticed.
- Sight fills a doubt in about 1 s at mid distance, less close by. Half full, he stops, turns and
  goes to look. Full, he raises the **alarm**. Out of sight it empties.
- Noise draws a guard to its place: a shot or blast far, a sprint or a hard landing near. The katana,
  claws and bow are quiet. A body seen, or a guard hit and left alive, raises the doubt to full.
- **Silent kill**: the glory kill, given from behind on a guard who has not noticed, takes him down
  at once, for every class. It makes no noise. Bodyguards too; not the officer, who takes damage as
  usual (`OFFICER_HP`).
- **Alarm**: guards within about 40 m fight and search the last place seen; the officer walks to his
  shelter with his bodyguards. 20 s with nobody seeing the player, and all go back to their rounds.

## In the conquest

- Every assassination drawn is this mission, on `fort`; `?conquest=infiltration` shows its briefing
  (dev server), `&fight=1` plays it.
- Stars: mission accomplished; no more than one alarm; no life lost.

## The player's screen

- No mark on the officer until the player has seen him once; then his gold mark stays.
- A small sign for the guards' most filled doubt with its direction, and the state (CALM, SEARCHING,
  ALARM). The lives left. One line at the start: "Find a way in. Kill the officer."

## The fort (`src/shared/fort/`, arena key `fort`, `WorldDef.fort`)

- A closed compound of about 70 × 70 m by night: high walls, watchtowers, yard, barracks, the
  officer's building on two floors. Moonlight, warm lamps that leave wide dark ways between them.
- Four entries (closed ones: see The weak spots): the guarded gate, a cracked stretch of the east wall, a sewer, the
  window of a loft up the west wall. Each class can take each one, bar none.
- Three posts for the officer, one shelter, 12 rounds or more. Its faction's emblem and banners.
- Dark, but readable: the player always tells floor, wall and guard apart.

## A fort for each faction (the user, 2026-12-28)

"Variants of scenery and textures for the Hyoko and the Krigare": the fort takes the style of who holds it
(`holder`'s role, the enemy of the player). The present one is the Terrans', and stays as it is.

- **One plan, three dresses.** Boxes, ways in, weak spots, towers, lamps, rounds, cover and light are the
  same to the byte in `src/shared/fort`: only what `src/client/fort` draws changes. A silhouette may leave
  its box where nobody can touch or hide behind it (roofs, crests, above 3 m on the outer face).
- **Hyōkō** (Shirayuki, temples carved in the ice): white plaster on a battered base of fitted dark stone,
  dark timber frames, sweeping tiled roofs under snow, sliding paper screens lit from inside, watchtowers as
  yagura, stone and paper lanterns, raked snow and frozen puddles, bamboo and snowy pines, a faint aurora.
- **Krigare** (Jaktmark, the hunting ground): great logs and rough dark stone, iron bands and rivets,
  turf and shingle roofs with carved prows, hides, bones and beast skulls as trophies, braziers, a longhouse
  for the officer, towers of timber on stone, red-leaved trees, mud and planks, a broken moon.
  "Keep the tribal side, but technological" (the user, 2026-12-28): hunters who cross the stars and live by
  their trophies. Logs, hides and skulls stay, set in dark forged alloy with engraved glowing lines, machines
  among the bones: it must never read as a plain Viking village.
  The Hunter's own model gives the words: his satin graphite plates one upon the other (`krigare/alloy.ts`),
  his wrist's blades for prows and spines, his disc, his cables, his laser's red for the lines, dim and unlit.
  The marks are a claw's cuts: no script, rune or cross. No line glows within 6 m of the cracked wall.
  It must be told from outside: the hall's crest, its great skull and the two ribs round its door (`crest.ts`), a
  forged pylon each 3 m of wall, one in three with its line, the mast and its dish on the east drum (`dish.ts`).
- Vehicles and stores change with it: sleds and lacquered chests, or carts, barrels and beast cages, in the
  same boxes. The weak spots stay readable: the same blink, a crack, a pane or a grate of the place's own.
- Rounded, no raw angles, as the first. Night, calm and readability come first: no variant is brighter.
- Each faction's dress is its own lazy chunk: only the one played is loaded and built.

## The watchtowers (the user, 2026-12-28, after the first sheet)

The user: "go over the architecture of the buildings and scenery again: round it, no raw angles";
"I imagined towers or miradors with big lamps, with a halo of light to avoid."

- Three watchtowers (`FortDef.searchlights`), a big lamp and a sentry on each. The sentries are three
  of the 8 guards: five rounds are drawn, not eight.
- Each lamp's pool of light, about 3 m in radius, goes slowly back and forth (about 3 m/s, a pause at
  each end). Its beam shows in the air and its edge on the ground is sharp: the player sees where it is
  and where it goes. No pool crosses the start; each entry and way has a moment without one.
- Standing or crouched, in the pool with a clear line to the lamp, the player is seen by its sentry
  whatever the distance: the doubt fills in 0.8 s. Whoever else has him in his cone sees him there as a
  sprinter in daylight, without the night's cut. A wall's shadow hides him.
- In an alarm the lamps go to the last place seen and search round it; the calm sends them back.
- A sentry killed leaves his lamp still, lit where it was: a tower is worth climbing. A shot at the
  lamp puts it out for good, and is heard as any shot.

## The weak spots (the user, 2026-12-28, after playing)

"The ways in should be harder and more discreet": the open breach with its path and the easy platform
to the roofs go. Beside the guarded gate, every way in is closed by a weak spot (`FortDef.weak`) that the
player finds and breaks. This replaces "none marked": the user asks for a light yellow blink.

| Kind            | Replaces                      | Broken by              | Heard, quietly broken |
| --------------- | ----------------------------- | ---------------------- | --------------------- |
| `wall`, cracked | the open breach               | 3 melee blows          | 14 m each blow        |
| `window`        | the platform and the low wall | 1 melee blow, crouched | 4 m (standing: 14 m)  |
| `grate`, rusted | the open sewer                | 2 melee blows          | 8 m each blow         |

- A shot, a rocket or a bomb breaks any of them at once, with the noise it already makes (`SHOT_HEARD`).
- Closed, a weak spot stops bodies, shots, sight and light; a window lets sight and light through.
- Broken, it stays open to the match's end, lives lost included, for the guards too. Closed, the guards
  never break it nor plan a way through it: they come out by the gate or by what is open.
- Only the player's side breaks them. A noise is heard as any other (doubt, a look), never an alarm by itself.
- The blink: a light yellow highlight on a closed weak spot, a slow soft pulse (about 2.5 s), from 18 m
  and in plain sight only, faint enough to be missed at a run. Gone once broken.
- No way in is walked into: each asks for a detour, a climb or a crouch, and a guard's round or a pool
  goes by it, with a moment to break it unseen.
- Where they are (`src/shared/fort/data.ts`, `CRACKED`, `LOFT`, `SEWER.grate`). East: no road leads to the cracks;
  between two rocks and scrub, seen from close up only. West: a jump and a grab to a corbel (3.2 m), a leap to a
  cornice 0.5 m wide (5 m), along it to the window; a loft over the barracks behind it, its door on the roofs. Sewer: the
  grate is 14 m down the tunnel, crouched all the way, out of sight of the start.
- With every round walked at once, a player neither seen, heard nor lit has at each, at the longest: 14 s at the
  wall, 33 s at the window, 8 s at the grate (`src/shared/fort/weak.test.ts` holds 4 s).
- Two rounds are walked whatever the seed (`Round.always`): one stands before the gate, so that it is never the easy
  way, one goes under the window along the west wall.

## The mentor

Three tempers, first words voiced. The same three mentors, low and close, as one speaks at night
before leaving; samples for the user to pick from.

- Terran: "Intelligence has located one of their officers. This chance will not come twice. Go in by
  night, find a way into his base, and take him down."
- Hyōkō: "Our eyes in the dark have found one of their officers. Such a door opens only once. Enter
  with the night, pass his guards like a shadow, and cut the thread."
- Krigare: "Our spies have sniffed out one of their officers! He sleeps behind his walls and thinks
  himself safe. Slip in, get past his guards, and kill him before he can howl!"

## Code (lot 1)

- `src/shared/infiltration/`: every number (`data.ts`), the eyes (`senses.ts`), the seed's draw
  (`draw.ts`), the silent kill (`silent.ts`) and what the guards know, the alarm and the lives
  (`match.ts` `Sneak`, held by `Ctf.sneak`).
- `src/shared/bot/infiltration/`: a guard's orders from what he knows (`index.ts`) and the bots' layer
  that plays them (`goal.ts`). `src/shared/room/infiltration.ts`: the garrison in and out, the noises,
  and `watchSight()`, which shows the player to a guard's bot only while that guard sees him and
  knows him for a foe.
- A ninja sentry has the bow whatever his rank (`SENTRY_ARMS`); the marine's and the Hunter's pistols come at rank 1.
- The searchlights: `src/shared/infiltration/lamps.ts` (`Lamp`, the host's: sweep, hunt, out) and
  `pools.ts`, which both sides share: `inBeam()`, the one test of the beam's cone, and `poolsAt()`,
  each lamp's head, pool, radius and state between two snapshots. The page reads it by
  `Predictor.lamps(now)`. The page draws a pool `INTERP_DELAY` late, so the host judges the player by the
  pool of that long ago (`LAMP_LAG`): he is lit by the light he sees. A hunting pool stays 5 m clear of
  the start (`LAMP_START`), where he comes back. A shot puts a lamp out by meeting the sphere of `LAMP_R`
  round its head (`room/infiltration.ts` `douse()`), with no wall before it.
- The searchlights drawn: `src/client/fort/search/`, in the fort's chunk, from `CtfScene.pools`. The yokes and
  heads are pieces of the store; the shader (`glsl.ts`) cuts each pool by the rule's own cone, a pixel at a time,
  and by a shadow map of the still scenery seen from the lamp's rim, one of `MAX_SHADOWS` a lamp in view (three of
  the four). A body casts no shadow there, since none hides the player. They are not among the 16 `MAX_LIGHTS`: the
  yard's 13 lamps and the shots' three keep their places. The dazzle at the lens shows while the player's feet are in the pool.
- The weak spots: `src/shared/weak/`: the numbers (`data.ts`), each one's brush and state (`state.ts`) and what opens
  one (`index.ts`). `build()` adds a brush a weak spot after the map's own and its state in `World.weak`;
  open, the brush is off the grid (`setSolid()`), so bodies, rays, probes and blasts all follow. A line of sight
  (`hidden(…, true)`: the senses, the pools) goes through a closed window; a guard's bot does not shoot through it.
  The host's side is `src/shared/room/weak.ts`: `bash()` for a swing of any class, `burstOn()` and `pierced()` for shots and
  blasts, and the text `{ t: 'weak', k, kind, at, open?, low? }` at each blow and at the break. The page plays the
  player's own blows ahead, after the snapshot's state (`predict.ts`); a shot's break waits for the host. The page reads
  `Predictor.weak()`. The bots' map is built once with all of them open; a closed one bars its own floors (`barred()`).
- The dresses: `src/client/fort/dress/types.ts` (`Dress`: its colours, cloths and sky, and the pieces it draws in the
  Terrans' place; what it leaves out is theirs, recoloured), chosen by the holder in `src/client/fort/scenery.ts`.
  `dress/hyoko/` and `dress/krigare/` are a chunk each and share `roof.ts` and `walls.ts`. A dress keeps the palette's order
  and has one tint of its own. Both are dressed in full; only the statue, the banners, the lamps' heads and the cliffs'
  shapes are the Terrans'. Small pieces (pipes, flues, bars) keep their shape in the dress's `inks`; `weak` draws its
  crack, pane and grate, on the same stages and blink. Outdoors the Krigare's fort is within 10 % of the Terran's
  mean brightness and the Hyōkō's at it or under: check with the `dress*` cameras. `terran.test.ts` holds the
  Terran fort to the vertex, `dress/dress.test.ts` the others under it. Views: `npm run shots -- --target fort-hyoko`
  (`fort-krigare`, `fort-terran`).
- The weak spots drawn: `src/client/fort/weak/`, in the fort's chunk, from `CtfScene.weak`: a piece of the store for each
  number of blows and one broken, made at the load, drawn by the map's program (`Fill.mapPieces`) so that the
  cracked stretch is lit as the wall round it. The blink is a self-lit line in the cracks or on the bars and one point light
  (the window's gleams round its pane too, to be as plain as the wall's; the user, 2026-12-28);
  the debris 26 chips at the break, 7 at a blow. The sounds are in `Night.weak()` (`src/client/sfx/night/`).
- Placing a weak spot: a box that fills its opening flush with the wall, 0.3 to 1 m thick, 1 m from the next. An
  opening to walk through is 1.2 m wide at least and 1.9 m high (1 m crouched, for a grate). A window's sill is at most
  1.4 m over the floor on the side he strikes from (`LOW_H` + `ARM_UP`), or a crouched blow misses it. Eight at most.
- Wire: `src/shared/protocol/infiltration.ts`, at the end of this mode's frames alone: 7 bytes, 7 a searchlight, 1 a
  weak spot, and a last byte that counts both. Screen:
  `src/client/play/mission.ts`, `src/client/hud/scorebar/sneak.ts`, `src/client/hud/marks.ts`.
- Choices the rules above left open: the officer and his bodyguards turn to a noise but do not leave
  their post for it; a guard hit from out of sight searches 12 m the way the blow came; everything the
  ninja throws or looses is quiet, and so is the Hunter's disc.

## Heard (lot 5, the user, 2026-12-28)

- `src/client/sfx/night/`, a chunk loaded on a fort alone (`play/match.ts`), numbers in `data.ts`;
  `veil.ts`, in the entry, keeps out the map's music, the pause menu's theme, the announcer but his last
  line, and the usual sounds over a silent kill. The players' taunts are off. The end screen has its music.
- The night: wind in gusts that never come round, and every 22 to 60 s an owl, a dog or a gate, never
  the same twice running, none during an alarm.
- The guards' steps by distance (`TREAD`): a walk at 15 m a little under the player's own walk, a run
  about 7 dB louder, higher, its gear knocking; gone past 32 and 40 m.
- A guard draws a breath as his doubt begins and says "hm?" at half; an alarm is one siren of three
  turns; its end, a breaker thrown off and a hum running down.
- The silent kill: cloth, a stopped breath, a body laid down.
- The weak spots (`breaks.ts`), where they stand, as loud as `BLOW_HEARD` says they are heard far: the wall, a dull
  blow with more crumbs each time, then its blocks and dust; the grate, a rusty clank, then its bars on wet stone;
  the window, a muffled crack for a player who keeps low, a shatter else. The host's `weak` text says it
  (`low`).

## Lots

- Lot 1: rules, senses, guards, screen (`builder`).
- Lot 2: voices and briefing words (`sound-designer`).
- Lot 3: the fort (`level-designer`).
- Lot 4: conquest wiring and the briefing's goal (`builder`).
- Lot 5: the map's music off, quiet night sounds, the guards' steps and the alarm (`sound-designer`).

Then a match watched, the monkey, the user's play, the PR.
