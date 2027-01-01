# The uprising: a level for the conquest's rebellions

The user (2027-01-01) asked for a level of its own for the rebellions and agreed to a first playable
version ("POC") of the insurgent city. The user then decided (2027-01-01): "yes, this level must
replace the deathmatch". A conquest's rebellion draws this city or escort, in every region, and never
deathmatch. Every number below is a proposal.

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

- About 90 by 90 m, by night, at the feet of Highline's towers. The garrison to the south, the plaza and the
  lobby of the leader's tower in the middle, one quarter west, one north, one east, each with its own shape so
  that one knows where one is (see The look).
- Each relay is reached by the street and by the roofs, at least, and the roofs link the three quarters in
  a loop. The masts' red lights show over the roofs from the garrison's gate: they are the guide.
  No arrow nor text explains the level (the user's rule for the solo levels, 2026-12-29).
- Ways up (the user, 2027-01-01: "improve the parkour side, we can't climb on some scenery or buildings"): every
  awning holds a man and gives its roof; six fire escapes (`shared/revolt/climbs.ts`), their rail open where one
  climbs, by a ladder and a lamp; a builders' tower under the station's broken skylight. Easy ways are a jump and a
  grab; the fast ones are leaps from the east roofs into the scaffolding and the two wall runs along the leader's
  tower's sides to the market's roof. `routes.ts` lists them for the bots' mesh, and its test flies each with the
  marine, the ninja and the Hunter. The towers stay out of reach: nothing over the scaffolding's 7.2 m holds a foot.
- Top left, in place of the frags: a red lamp a relay, out once it is broken, and the leader's gold crown, dim
  until his gate opens. Once he is out, his gold bar shows at the top and a gold mark points to him. He wears
  the champions' gold (the user, 2027-01-01, who had not understood that there was a leader), and his cloth and
  plates are gold themselves (`src/client/uprising/gold/gold.ts`), so that he shows across the square without his mark.
- Barricades give cover and close streets so that the way bends. No civilians.
- Dressed: the west quarter, the plaza's leader's tower, the garrison's wall and the whole skyline. The north, the
  east and the plaza's ground keep plain volumes until the user has judged the style on the west.

### The look

The user's words (2027-01-01): "I rather pictured a level among the skyscrapers, in the streets, with cars stopped
along the sides or burnt-out carcasses, looted shops, etc.", then "it would be Highline, but seen from below". And
of every detail: "improve the level's details, no angular or square scenery, go all out on the details without
restrictions".

The bottom of a canyon of towers, after hours of riot. It is Highline's city (`ROOFTOPS`) from its streets: its
facades and materials (`client/highline/surface/`), its amber and cold windows, its lit roof edges, its teal
viaduct, crane, masts and traffic's paints, all out of reach overhead. Highline itself does not change. Its plain
boxes become lofts here: round corners, setbacks, fins, crowns; some storeys burn.

- **West: the shopping street.** An avenue of parked, wrecked and burnt cars under low shops, their windows
  smashed and shelves emptied. A bus bars it, a footbridge with its middle fallen crosses it, a clothes shop is
  run through to the plaza's side. The roofs' way: shop roofs, the cinema's canopy, the footbridge, the bus.
- **North: the station's hall.** Two aisles under brick vaults on round iron columns, a nave under one curve, its
  skylight broken over the relay; looted stalls under striped cloths, benches, ticket machines, the way down to
  the trains shut by a lattice, a stopped clock. Its roofs stay flat on top, for the run; crates climb to one.
- **East: a skyscraper being built.** Floors with round corners on round columns, scaffolding of tubes and boards,
  the next three storeys out of reach over them with their nets and bare rods, a lattice crane, a hoist, a digger,
  a mixer, pipes, a drum of cable.
- **The middle: a plaza** paved in rings round a basin one steps into, the drum of the statue the revolt pulled down
  hiding the gate from the south street, and the tallest tower, whose top is seen
  from everywhere. The leader holds its lobby: marble, columns, a ribbed vault, a desk with the three relays' sets,
  cots, a chandelier shot down.
- **The statue** is a fighter of the player's own faction in bronze (the user, 2027-01-01): the marine and his rifle,
  the ninja and his katana, the Hunter and his claws, about 6 m tall before the fall. His shins still stand on the drum in
  their irons; he lies across the street's way into the plaza, on broken paving, his rifle's end, his blade or his
  forearm on the other side of the basin. It is the game's own model (`client/revolt/statue/`): posed by `data.ts`, drawn
  once by `soldier()` while the level loads (`model.ts`), torn in pieces that show their thickness and a dark hollow
  (`cut.ts`), laid down (`lay.ts`) and cast in one bronze. Only the player's faction's is built (the crests' first,
  `emblem/crests.ts`; the marine's when nobody says); its boxes, `FALLEN` in `shared/revolt/data.ts`, are the same for all.
- **The garrison's yard**, where one starts: huts, a gate wide enough to show the street and the leader's tower.

Every long wall has its bays, its shops, its drawings or its bills (`street/walls.ts`, `street/feet.ts`). Lamps, shop
windows, signs, headlights and fires light the streets (`glow.ts`); the red masts stay the clearest signs.

After rain, by night (`client/revolt/wet/`, compiled into this map's ground program only): asphalt with grain,
cracks, patches and tyre marks, a damp sheen, puddles, neon that lives. A puddle's pixel follows one ray through a
constant list of the city's largest boxes (lit windows drawn by chance, as the towers') and its nearest lights,
drawn as stretched glows; nothing is rendered twice. Water lies where `street/data.ts` PUDDLES says, and in thin films on the
roads. Each lit sign takes a number (`wet/signs.ts` `lightUp()`), its own temper, and throws its light round it. The
cheaper setting is `MIRRORED` in `wet/data.ts`.

What stops a body is what is seen (the user, 2027-01-01: "another pass on the collision boxes, which sometimes
stick out"). Cars are a box for each length of hood, cabin and boot (`shared/revolt/cars.ts`); posts, trees and
crates have their own; what one plain box does not fit is in `shared/revolt/solids.ts`, read by the collisions
and by the drawing. `client/revolt/solid.test.ts` stands a body everywhere and measures the air between it and
what is drawn: 20 cm at most over half of a box's contacts, 32 cm for the worst; feet within 16 cm. Held to
less: the fallen statue (three fighters share its boxes), treads, and what gives way (cloth, twigs, ropes).

## Out of the first version

The opening siege of the garrison, the choice to execute or spare the leader and its effect on the map, the
rebels' broadcast voice, the fires dying and the banners going back up, regional dress, a briefing
picture of its own, budgets, frame times.

## Playing it

`?conquest=uprising&faction=terran|hyoko|krigare` on the dev server starts it at once. In a conquest, hold a
land taken less than `UPRISING_TURNS` ago until it rises.

## In the conquest (`src/client/conquest/`)

- Its `Mission` is `'uprising'`, conquest's alone as `'offensive'` is: in `Pending.mode`, `'assassination'` still
  means the night infiltration, which has its own lands, seed, briefing and stars. The room plays mode
  `assassination` in both.
- `uprisingRules()` (`uprising.ts`) is the only source of the room's rules: `rulesOf()` returns it for the pending
  match, and the dev URL calls it. The match has no seed: a reload plays the same city and the same ranks.
- Tranquility's lands draw it too: it has its own map and gravity. Where escort has no route, the city is played.
- Won, the land stays; lost or quit, it falls to no one, as any lost uprising. No nemesis in it nor after it.
- An uprising saved as a deathmatch, waiting or announced, becomes the city (`store.ts` `risen()`).
- Stars (`src/client/profile/stars.ts`): the win, half the time, no life lost.
- Briefing: the rising's picture and the advisors' recorded words, which name no mode.

## The city in deathmatch and survival

Offered in these two modes alone (the user, 2027-01-01: "can we add it to the maps available in the deathmatch, CTF
and survival modes?"): `SOME_MODES` in `src/shared/mode.ts` says so to the menus, to a server's `MAP` and to a
room's map pick. `MAPS` leaves the city out, so neither the rotation nor the conquest's draws meet it. Capture the
flag has its own section below.

`src/shared/revolt/arena.ts` is the uprising's `WorldDef` to the last brush without `revolt`: no relay, no lives, no
leader. The hall stands open, and `WorldDef.masts` draws the three masts as scenery.

- **Racks.** Six a side. Red's: the avenue's south end, the shop, the relay's street, the west roofs, the plaza.
  Blue's: the garrison, the hall, the site's two floors, the market and its roofs. Both sides' racks serve everybody.
- **Pick-ups.** 12 packs, 13 ammo, 5 cells, 3 vests, the double damage over the market's nave, the super armour
  over the west.
- **Deathmatch.** 37 spawns on the ground and the roofs of every quarter, beside those the mode draws from the
  bots' mesh.
- **Survival.** The players start at the avenue's south end: of eleven places tried with bots alone, it is where
  they last longest. The waves come in from every side, 20 m off at least.
- **No safe top.** A man can get up on lamps, signs, drums and rails that the xenos' mesh leaves out. `WorldDef.perches`
  (`revolt/perches.ts`) gives the xeno alone a leap to each, checked against the physics, and survival's xenos
  claw in the air at a man up there (`Bot.swipe()`).

The title page's card is `demo/maps/revolt.png`, 720 by 405 in pixel art as the others: camera `avenue` of the
`revolt` target (`--size 720x405 --pixel`), in 64 colours.

## The city in capture the flag

The user asked for it on 2027-01-01. `src/shared/revolt/ctf.ts` is the arena above with two bases, not mirrored: red in
the relay's court to the west, blue in the site's yard to the east.

- **Ways.** `WAYS`, flag to flag: the square, the avenue and the south street, the station, the roofs by the
  footbridge. `WorldDef.lanes` says where each crosses the city's middle, so that a side's bots spread over them.
- **Balance.** By where things stand, not by a rule. `ctf.test.ts` walks each way both ways with the real physics, by
  the bots' own pilot: a marine and a Hunter take the same time for both sides within 5 %, a ninja within 6 %, and so
  does a bot by the way it plans itself. Sheets on a rope over the court's street (`SHEETS`) hide red's flag from the
  roofs, which looked down on it from twice as many places as on blue's.
- **What times do not show.** Bots based east won more captures, whichever team they were (2027-01-01, matches with the
  bases swapped): 3.3 more a match. Two spots of the map were unequal. Red's flag stood in the main street's line, in an
  attacker's view for 6 s from 60 m against 0.6 s for blue's: it now stands 1 m further north, and the test holds the
  time in view. The double damage lay at the west end of the footbridge, where red's men come back: it is now in the
  middle. Over 28 matches the gap is 1.3, the east still ahead.
- **Coming back.** `WorldDef.camps` names 16 places a side: 6 s from his own flag and 9 s from the other's on the mean,
  for both. Every haven round the flag, as elsewhere, would have brought blue back 0.8 s nearer its own.
- **What is added** (`revolt/bases.ts`), to the yards alone: an emblem's plinth and a wall of sandbags each, the sheets, and crates
  by which blue climbs onto its shed and over a container to the roofs, as red does by the court's fire escapes. The
  drawing is in `client/revolt/bases/`: dishes, banners, the sides' lights.
- **The mesh.** With `lanes`, it leaves out the ground beneath a flight of steps (`nav/portals.ts`), where a man who
  goes down has no room; its fire escapes are taken at a run (`RUN_JUMPS`); its ways go straight from sight to sight
  (`nav/path.ts`); and a bot that caught a post's or a signal's top steps off it (`nav/off.ts`). The other modes keep
  their mesh.

`npm run shots -- --target revolt-ctf` renders both bases, from their starts and from the ways in.

## Code

- Its maps (`revolt/revolt-maps.ts`) come in a lazy chunk, as the caves' do: `revolt/registry.ts` is the entries'
  tie to it, `load.ts` what the page (`client/play/late.ts`) and the same-browser host (`local/index.ts`) await,
  `ready.ts` what the server calls as it starts. Without it a page says that the map did not load and a host
  makes no room, never Highline in its place; a host's pick of the city waits for it, and is dropped if it
  fails. The menus tell it from `revolt/card.ts`, which the maps spread: write its words there.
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
- The city: numbers in `src/shared/revolt/` (`data.ts` the blocks, `cars.ts`, `street.ts`, `layout.ts` the
  brushes); drawing in `src/client/revolt/`: `towers/`, `cars/`, `shops/`, `street/`, each with its `data.ts`.
  `drawn.ts` lists the brushes drawn by these instead of plainly; near details go by tiles (`STEPS`), whole near
  the eye and in few pieces past it (`Site.coarse`); `sight.ts` leaves out the runs that stand behind a house or a
  tower (add a new solid building to its `HIDES`), and no tower's back is built.
- Dev URL: `?conquest=uprising&faction=terran|hyoko|krigare`. With `&territory=<id>` it shows
  a rising's briefing there, which starts the same match. Nothing is saved.
