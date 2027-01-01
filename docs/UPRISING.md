# The uprising: a level for the conquest's rebellions

The user (2027-01-01) asked for a level of its own for the rebellions and agreed to a first playable
version ("POC") of the insurgent city. Today an uprising draws deathmatch or escort; the conquest keeps
them until the user has judged this version. Every number below is a proposal.

## The idea

A land just taken rises. The rebels hold the city by night and speak through three transmitters. The player,
alone, leaves his garrison and takes them down in the order he likes, by the streets or by the roofs. Each
one that falls calms its quarter: its rebels stop coming back. With the third, the leader comes out.

## Rules (`Rules.uprising`, mode `assassination`, `src/shared/uprising/`)

- One human alone, red. Blue: 9 rebels, 3 a quarter, and their leader, bots of the three classes mixed.
- A relay breaks under 3 melee blows, as a weak spot does (`src/shared/weak/`). It stays down after a death.
- A dead rebel comes back 8 s later at a spawn of his quarter while its relay is up, never in the player's
  sight. Once it is down he stays dead. Those alive when it falls fight on.
- A rebel holds his quarter: he comes to what he sees or hears near him and does not chase across the city.
  No stealth gauge nor alarm: this is a street fight.
- The leader waits behind his gate, which no blow nor shot opens. The third relay opens it and he comes out to
  the square. He is a tougher fighter (`hp` by the boss or officer means that exist), not a new boss.
- His death wins at once. The third death of the player, or 10 minutes, loses.

## The city (`src/shared/revolt/`, arena key `revolt`, `WorldDef.revolt`)

- About 90 by 90 m, by night. The garrison to the south, the square and the leader's hall in the middle,
  one quarter west, one north, one east, each with its own shape so that one knows where one is:
  narrow lanes and stairs; a covered market; a building site with its crane and scaffolding.
- Each relay is reached by the street and by the roofs, at least, and the roofs link the three quarters in
  a loop. The masts' red lights show over the roofs from the garrison's gate: they are the guide.
  No arrow nor text explains the level (the user's rule for the solo levels, 2026-12-29).
- Top left, in place of the frags: a red lamp a relay, out once it is broken, and the leader's gold crown, dim
  until his gate opens. Once he is out, his gold bar shows at the top and a gold mark points to him. He wears
  the champions' gold (the user, 2027-01-01, who had not understood that there was a leader), and his cloth and
  plates are gold themselves (`src/client/uprising/gold/gold.ts`), so that he shows across the square without his mark.
- Barricades give cover and close streets so that the way bends. No civilians.
- First version: plain volumes with the existing materials and scenery, readable, no fine dressing.

## Out of the first version

The opening siege of the garrison, the choice to execute or spare the leader and its effect on the map, the
rebels' broadcast voice, the fires dying and the banners going back up, regional dress, briefing picture,
conquest wiring, budgets, frame times.

## Playing it

`?conquest=uprising&faction=terran|hyoko|krigare` on the dev server starts it at once.

## Code

- Rules: `src/shared/uprising/` (`data.ts` the numbers, `match.ts` the lives and what each rebel
  knows). A rebel sees `SIGHT` metres, hears shots, sprints, hard landings and blows on a relay,
  and looks for the player `MEMORY_TICKS` on his own quarter's ground (`GROUND_R`). No alarm is
  shared. Marines hold their post and shoot from it; the others come.
- The relays and the gate are weak spots (`src/shared/weak/`), so the host and the page that
  predicts open them on the same step; the third relay opens the gate in `batter()`. They add
  their own brushes: the map leaves those boxes empty.
- Room: `src/shared/room/uprising.ts`; orders: `src/shared/bot/uprising/`; wire:
  `src/shared/protocol/uprising.ts`; drawing of relays, masts' lights and gate:
  `src/client/uprising/`, on whatever scenery the map has.
- Dev URL: `?conquest=uprising&faction=terran|hyoko|krigare`. With `&territory=<id>` it shows
  the conquest's older uprising's briefing. No conquest draws the level, and nothing is saved.
