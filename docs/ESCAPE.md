# The escape: the conquest's first level (the user, 2026-12-28)

The user: "a level to earn one's first stripes and get another weapon, at least the assault rifle, which
is versatile; the katana can come after. A solo level with a story. The hero is held prisoner by the enemy
and must free himself, so an infiltration passage."

## Settled by the user

- The **Dictator** holds him, in the **jails of his palace**.
- **All three factions** play it.
- It is **mandatory**: no button to skip it.
- The run of the six steps below, no limit of lives, a raw playable version before the scenery.
- It ends on rank 2 with the second weapon. The marine's katana stays at rank 3.

Everything else is the main session's proposal, to tune by the user's play.

## In the conquest

- A new conquest: faction > home > game > arena (`intro`) > **escape** > `welcome` (the mentor picks him
  up: "Good to see you standing, commander") > map. "Skip" on a prologue page leads to the escape, not the map.
- The save remembers that the escape is still to do: a reload or a quit comes back to it. A conquest
  saved before this version, already on its map, never meets it.
- Won: the profile rises to at least `XP_RANKS[1]` (150, rank 2), then a promotion screen (rank, weapon,
  helmet). A profile already at rank 2 or more gets `XP.MATCH + XP.WIN` instead. Nothing done inside earns
  XP, so that a restart cannot farm it. The escape is not a turn: no territory, no nemesis, no stars.
- In the code: `Conquest.jailed` in the save (`src/client/conquest/escape.ts`), the views `escape` (the jails'
  page, whose button starts it) and `promotion` (`demo/conquest/escape/`), `afterEscape()` in `demo/conquest/run.ts`.
  The promotion's weapons are read from `UNLOCKS`: the Hunter's screen shows his rank and helmet alone today.
- The room stands still until his first move, for he joins behind the start menu (`room/escape.ts` `waits()`).
- Dev: `?conquest=escape` (and `&faction=`) starts it straight away; `&step=0..5` starts at a step;
  `?conquest=promotion` shows the promotion.

## The six steps (about 10 minutes the first time)

| Step      | Place                      | What happens                                         | Learnt                |
| --------- | -------------------------- | ---------------------------------------------------- | --------------------- |
| `CELL`    | his cell                   | unarmed; a rusted grate to break by hand             | move, crouch, strike  |
| `SEWER`   | drain, then the cell block | a guard with his back turned, then a round to let by | hide, silent kill     |
| `POST`    | the guardroom              | he takes back his first weapon                       | the weapon, its noise |
| `YARD`    | the palace's lower yard    | night, searchlights, patrols; two ways through       | light, climbing       |
| `ARMOURY` | the armoury                | he takes the second weapon: the alarm goes off       | the new weapon        |
| `FLIGHT`  | ramparts, landing terrace  | stealth is over: he fights and runs to the shuttle   | fight and parkour     |

| Class  | First          | Second             |
| ------ | -------------- | ------------------ |
| marine | pistol         | rifle, grenades    |
| ninja  | katana         | shuriken           |
| hunter | blades, pistol | harpoon (see Open) |

## Rules (`Rules.escape`, on top of `Rules.infiltration`, `src/shared/escape/`)

- Mode `assassination` with `infiltration` and `escape`: the infiltration's senses, doubt, noise, silent
  kill, searchlights and weak spots, unchanged. No officer and no bodyguards: every guard walks a round
  or keeps a lamp. Reaching `EscapeDef.exit` at `FLIGHT` wins. No clock, no lives.
- The kit is of rank 1 for its health, whatever the profile. He starts with no weapon; each `Find` gives
  its weapons full. All classes strike bare-handed until then, the Hunter included.
- A death puts him back at his step's `back`, with the weapons found by then, full health; dead guards stay dead,
  broken weak spots stay broken, the alarm is over. At `FLIGHT` the alarm starts again.
- An alarm before `FLIGHT` is the infiltration's: reversible, near guards only.
- `FLIGHT`: the alarm never ends. Reinforcements come in by `gates`, 3 at a time at most and 8 in all;
  the way on is always open, so running is as good as fighting.
- The guards are the Dictator's own (the boss fight's guards: their look and class), at the lowest skill.
- The wire: the step, at the end of this mode's frames alone. Host and prediction agree to the bit on
  what he carries.

## The player's screen

- One objective line a step, and its mark. A short hint the first time a gesture is needed, with the key
  bound to it (`KeyboardEvent.code`), gone once done. The state (CALM, SEARCHING, ALARM); no lives.

## The map (`src/shared/cells/`, arena key `cells`, `WorldDef.fort` and `WorldDef.escape`)

- Under and beside the palace (docs/PALACE.md), on the rim of its volcano: cells and drains in the dark,
  then a yard under the night sky, the palace above, the lava's glow far below.
- About 60 x 90 m, one way forward; what is behind closes or costs a detour. Two ways through the yard:
  low between the lamps, high by the roofs. Every class can take both.
- 7 to 9 guards before the flight. A moment of 4 s at least, unseen, at each grate and each crossing.
- First a blockout: true sizes and routes, plain colours. The scenery comes once the user has played it.

## Heard and told (later lots)

- No music until `FLIGHT`, then an 8-bit chase theme. The night's sounds of the infiltration.
- The Dictator's voice through the loudspeakers in a few lines; the mentor speaks at the shuttle.
- A story picture before the level (the cell), offered to the user to make, as for the prologue.

## Open, for the user

- The Hunter gains no weapon at rank 2 (`harpoon: 3`). Proposed: 2, so that what he found stays his.
  `UNLOCKS` is left alone until the user says yes.

## Lots

1. Rules, steps, finds, screen, dev URL (`builder`).
2. The blockout (`level-designer`), beside lot 1.
3. Conquest wiring, save, promotion screen (`builder`). Then the user plays.
4. Scenery, voices and music, pictures. Then the monkey, budgets, the PR (`release:minor`).
