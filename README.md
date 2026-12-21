# tiny-fps

[![npm version](https://img.shields.io/npm/v/@korial29/tiny-fps.svg)](https://www.npmjs.com/package/@korial29/tiny-fps)
[![npm downloads](https://img.shields.io/npm/dm/@korial29/tiny-fps.svg)](https://www.npmjs.com/package/@korial29/tiny-fps)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@korial29/tiny-fps)](https://bundlephobia.com/package/@korial29/tiny-fps)
[![CI](https://github.com/korial29/tiny-fps/actions/workflows/ci.yml/badge.svg)](https://github.com/korial29/tiny-fps/actions/workflows/ci.yml)
[![CodSpeed](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://app.codspeed.io/korial29/tiny-fps?utm_source=badge)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)
[![license](https://img.shields.io/npm/l/@korial29/tiny-fps.svg)](LICENSE)
[![play the demo](https://img.shields.io/badge/demo-play%20now-ff6b35)](https://korial29.github.io/tiny-fps/)

**▶ Play it now: https://korial29.github.io/tiny-fps/**

A tiny multiplayer first-person shooter for the browser, with Mirror's Edge-style parkour. It is written in TypeScript on raw WebGL2, with zero runtime dependencies. All geometry, textures and lights are generated in code, so there are no images or fonts to serve.

- **Main modes**: capture the flag between two teams, survival together against waves of xenomorph bots, and deathmatch, first to 20 frags.
- **More modes**: a D-Day-style landing on Landfall, king of the hill, assassination, escort and a boss fight against the Dictator.
- **Solo conquest** (in the demo): take a planet territory by territory, earn ranks and armour, and finish in the Dictator's palace.
- **The offensive** (in the conquest): command squads from above in real time, then press Tab to fight through your hero's eyes.
- **Four maps**:
  - Highline: symmetric city rooftops ([plan](docs/PLAN.md)).
  - Tranquility: a moon base in a crater ([moon](docs/MOON.md)).
  - Landfall: a Caribbean beach split by a crashed ship ([beach](docs/BEACH.md)).
  - Seraphfall: a fallen angel hung in chains between Heaven and Hell ([seraph](docs/SERAPH.md)).
- **Five classes**: marine, ninja, astronaut, xenomorph and Hunter ([characters](docs/CHARACTERS.md), [Hunter](docs/HUNTER.md)).
- **Weapons by class**: from the plasma gun, rail gun and rocket launcher to the ninja's bow and the Hunter's harpoon ([weapons](docs/WEAPON.md)).
- **Two looks**: painted pixel art with ink lines by default, or the classic render (P switches).

It started as a co-op shooter inspired by carlini's [Yet Another Doom Clone](https://github.com/carlini/js13k2019-yet-another-doom-clone) (js13k 2019). Only the ideas were reused, not the code. The renderer, the netcode and the sound come from that first game.

![The flak shotgun firing on Tranquility, a Hunter and astronauts fighting by the dome, the Earth in the black sky](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-flak.jpg)

|                                                                                                                                                                                 |                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The rail gun's lightning striking a ninja on a Highline roof, the city in the haze](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-rail.jpg)      | ![The electric katana lit in hand, a ninja cutting by the red flag among Seraphfall's ruins](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-katana.jpg) |
| ![A melee in the burning wreck on Landfall, ninjas and a Hunter around the plasma gun](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-gun.jpg)      | ![The Dictator's palace, the laser rifle firing at his guards before the throne](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-rifle.jpg)              |
| ![The offensive seen from above: squads fighting for a generator on Highline's roofs](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-offensive.jpg) | ![A red combat ship flying over the craters and the base of Tranquility](https://raw.githubusercontent.com/korial29/tiny-fps/master/docs/screenshot-orbit.jpg)                      |

## Framework-agnostic, light to add

`tinyFps()` mounts the game into any element, inside its own Shadow DOM: React, Vue, Angular, Svelte or a plain page, nothing leaks in or out. The game draws everything on one WebGL2 canvas that fills the container.

| Entry                       | What it is                                                             | Size (gzip) |
| --------------------------- | ---------------------------------------------------------------------- | ----------- |
| `@korial29/tiny-fps`        | The game client: rendering, lights and shadows, input, prediction, HUD | ~274 KB     |
| `@korial29/tiny-fps/local`  | Same-browser multiplayer, no server: the host runs in a tab            | ~122 KB     |
| `@korial29/tiny-fps/server` | Node WebSocket server (needs `ws`)                                     | Node only   |
| `@korial29/tiny-fps/room`   | The authoritative `Room` alone, no `ws`: bring your own transport      | Node only   |

The numbers are the budget of each entry, plus chunks loaded on demand (maps, voices). CI checks them on every pull request (`npm run size`, limits in [`scripts/size.mjs`](scripts/size.mjs)).

## Live demo

https://korial29.github.io/tiny-fps/

1. Open the page, pick a name and play: you have the rooftop to yourself.
2. To play with someone on one machine, open it in a second tab of the same browser and join with another name: the tabs play together, with no server.
3. To play across devices, pick the server mode and give it the URL of a running `tiny-fps-server`.

---

## Installation

```sh
npm install @korial29/tiny-fps
```

The unscoped name `tiny-fps` belongs to another package. The server entry also needs [`ws`](https://github.com/websockets/ws), an optional peer dependency:

```sh
npm install ws
```

---

## Basic usage

### Tabs of the same browser, no server

```ts
import { tinyFps } from '@korial29/tiny-fps';
import { localSocket } from '@korial29/tiny-fps/local';

const game = tinyFps(document.getElementById('game')!, {
  name: 'Ana',
  socket: localSocket('my-room'),
});
```

Every tab that opens `localSocket('my-room')` joins the same game over a [`BroadcastChannel`](https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel). One tab hosts the game, elected with [`navigator.locks`](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API); when it closes, another tab takes over with a fresh game. `navigator.locks` needs a secure context: on `http://` from a LAN address, each tab plays alone.

### Across devices, with a WebSocket server

```ts
// server.ts (Node)
import { serve } from '@korial29/tiny-fps/server';

const stop = serve({ port: 8787 }); // or serve({ server: existingHttpServer })
```

```ts
// in the browser
import { tinyFps } from '@korial29/tiny-fps';

tinyFps(document.getElementById('game')!, {
  name: 'Ana',
  url: 'wss://your-host.example/my-room',
});
```

Each URL path is its own room: `/my-room` and `/other` are two separate games. A ready-made server ships as a command:

```sh
PORT=8787 npx tiny-fps-server
```

`MAP=tranquility`, `MAP=landfall` or `MAP=seraphfall` starts a new room on the moon map, the beach or the fallen angel (the default is `highline`). `MODE=survival` makes survival, against xenomorph waves, the default mode, and `MODE=deathmatch` makes the free for all the default (otherwise capture the flag). The URL of the player who creates a room sets its `map`, `mode`, `bots` and `botSkill` (`wss://host/arena?mode=survival&map=landfall&bots=6`, or `?mode=deathmatch`) over those defaults (`ROOM_QUERY=0` turns this off): an unknown map plays the default, bots are capped at the room size and `botSkill` at 0 to 7. Only the creator's query counts, later joiners' are ignored, and a query never sets the player cap, the limits or the map lock. `?title=` (32 characters at most) names the room in the list, whatever `ROOM_QUERY` says.

`GET /rooms` on the server's own HTTP port (`http://localhost:8787/rooms`) lists the games with people in them as JSON, open to any origin: `[{ id, title, map, mode, players, max, bots }]`, where `id` is the path to join, `map` and `mode` are what the room plays now, and `players` counts people, not bots. `serve({ server })` adds no listing to a server you own: mount `listing(() => roomList(rooms))` from `src/server/list.ts` yourself. In local mode the tab that hosts the room starts it on its client's `map` and `mode` options, which the demo's Map and Mode steps set.

`BOTS=8` fills each room with bots up to 8 players while at least one person plays: the bots even out the teams (in deathmatch they are more players of the free for all), and each one leaves when a person joins. In local mode it is the `bots` rule of `localSocket()`, which the demo's Bots menu sets. `BOT_SKILL` (0 to 7, 4 when unset) sets how well they aim, react and dodge, as UT2004's bot skill does: the `botSkill` rule, which the demo's Bot level menu sets in local mode (Novice to Godlike). A bot takes the gun at its rack, runs the routes of Highline (jumps, dashes and wall-runs included) or the lanes of the Moon, takes the flag, chases the one who has its own and shoots the enemies it sees.

### The host picks the map

The player in the room the longest is its **host**; when they leave, the next oldest player takes over. Press Esc in a game: the maps sit in the Game panel of the title screen. The host's are buttons, and the one they pick is played from the next match on, never in the middle of one (or from the next join when the room empties). Everyone else sees the maps read-only, with the host's name and pick, and the end screen says the map of the next match. The server checks that the pick comes from the host: anyone else's is ignored.

The client follows the room: when the roster names another map, it builds that map on the same connection, so players keep their id, their team and the host role. The `map` and `mode` options are only what is built until the roster comes: the roster's map and mode win.

### Sizing

The canvas fills its container, at any size and ratio. Give the container a size:

```css
#game {
  width: 100vw;
  height: 100dvh;
}
```

---

## API

### `tinyFps(container, options)`

Mounts the game and joins. Returns `{ on, players, you, frags, result, nemesis, stars, setRole, destroy }`.

| Option     | Type         | Description                                                                                                                                                                                                      |
| ---------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`     | `string`     | Player name shown above your head (16 characters max). A taken name gets a suffix (`Bob 2`).                                                                                                                     |
| `url`      | `string`     | WebSocket URL, room in the path. Ignored when `socket` is given.                                                                                                                                                 |
| `socket`   | `SocketLike` | Any WebSocket-like object, e.g. `localSocket('room')`.                                                                                                                                                           |
| `map`      | `string`     | The map's key (`'highline'`, the default, `'tranquility'`, `'landfall'` or `'seraphfall'`), built until the roster names the one the room plays (the roster's wins).                                             |
| `mode`     | `GameMode`   | `'ctf'` (the default), `'survival'`, `'deathmatch'`, `'zone'`, `'assassination'`, `'escort'`, `'boss'` or `'assault'`, until the roster names the room's (the roster's wins).                                    |
| `body`     | `number`     | The character's look: the man (0, the default) or the woman (1).                                                                                                                                                 |
| `role`     | `ClassKey`   | `'marine'`, `'ninja'`, `'astronaut'`, `'xeno'` or `'hunter'`: the class sent in the join and preselected on the title and character screens. One the map or mode does not offer falls back to the map's default. |
| `cast`     | `boolean`    | Opens on the character screen; the map loads once its Start is pressed.                                                                                                                                          |
| `seed`     | `number`     | The seed of a generated variant of the map (`Rules.seed`), until the roster names the room's (the roster's wins).                                                                                                |
| `def`      | `WorldDef`   | A definition played in place of the map's own, for that key alone and without a seed. The host's room must play the same one (`new Room(rules, def)`, `localSocket(room, rules, def)`).                          |
| `lockRole` | `boolean`    | With `role`: the class is final. The character screen offers its tile alone and the pause menu no other class.                                                                                                   |
| `ranked`   | `boolean`    | Plays the conquest's progression (`Rules.ranked`): rank panel on the character screen, the rank's kit and armour, no racks, the XP bar. The roster's word wins.                                                  |
| `perks`    | `Perk[]`     | The conquest's region bonuses held (`'highline'`, `'landfall'`, `'tranquility'`, `'seraphfall'`), sent in the join: only a ranked room plays them.                                                               |
| `xpBonus`  | `number`     | A fraction added to a won match's XP (the conquest's win streak).                                                                                                                                                |
| `quitNote` | `string`     | A line under the pause menu's Quit, to warn of what it costs.                                                                                                                                                    |
| `pacing`   | `boolean`    | `false`: every animation frame draws, whatever the display's refresh (for measures). On by default.                                                                                                              |
| `voices`   | `boolean`    | `false`: no announcer and no players' voices, and their sprites (about 190 KB) are never downloaded.                                                                                                             |

The player can still change the class in the game, on the title screen or, with `cast`, on the character screen (with the body, the skin and the haircut).

Without WebGL2 the game stays connected and says so on screen.

### `on(event, callback)`

| Event    | When                                                     |
| -------- | -------------------------------------------------------- |
| `open`   | Connected.                                               |
| `close`  | Disconnected.                                            |
| `roster` | A player joined or left; read the list with `players()`. |
| `quit`   | The player left from the pause menu (Esc, then Quit).    |
| `start`  | The character screen's Start was pressed (`cast`).       |
| `frag`   | A player put another down; `frags()` is up to date.      |
| `end`    | A match is over; `result()` tells who won.               |

```ts
game.on('roster', () => console.log(game.players().map(p => p.name)));
```

The events carry no payload: read the state they announce with `players()`, `frags()` and `result()`.

### `frags()` and `result()`

`frags()` is a live `ReadonlyMap` of each player's frags by id this match, filled in deathmatch and empty in the other modes; follow it with the `frag` and `roster` events (a roster at each new match resets it). `result()` is how the last match ended, `undefined` before the first one does (read it on `end`): `{ score, players, top?, wave?, lost?, win? }`. `score` is red's and blue's captures, `[0, 0]` outside capture the flag. `players` holds each player's `{ id, name, team, caps, returns, frags }`. In deathmatch `top` lists the ids at the top: one id is the winner, several a draw. `wave` and `lost` are survival's, and `win` is assassination's winning team, which the score does not tell.

```ts
game.on('end', () => {
  const { top = [], players } = game.result()!;
  const names = players.filter(p => top.includes(p.id)).map(p => p.name);
  console.log(top.length === 1 ? `${names[0]} wins` : 'Draw');
});
```

### `players()`

Everyone in the room, you included: `{ id, name, team, color, body?, tone?, hair?, role?, rank?, perks?, bot?, champion?, nemesis?, kind?, of? }[]`. `team` is 0 (red) or 1 (blue), and `color` is the team's CSS colour. In deathmatch every player is a team of his own: `team` is 2 or more and unique to him while he is in the room, and `color` is his own colour. `bot` is set for a bot, `body`, `tone` and `hair` for the look picked (absent: the man, or one picked by the id), and `role` for the class on the maps that offer the choice (absent: the map's default). `rank` (1 to 10) and `perks` are the conquest's: in a ranked room the rank sets the weapons, the health and the armour worn. `champion` marks a capital's champion and `nemesis` the conquest's grudge, a foe that comes back. `kind` and `of` are survival's crawlers and the zombie of a player's body. In survival the humans are team 0 and the xenomorphs team 1.

### `you()`

Your own player's id in `players()`, `undefined` before the room's first roster.

### `nemesis()` and `stars()`

The conquest's reading of the last match, to read on `end`. `nemesis()` is `{ foe?, slain }`: the foe that downed you most, and whether you put the match's nemesis down. `stars()` is the stars the last match earned, as a bit mask (1, 2, 4), 0 outside the conquest or before an end.

### `setRole(role)`

Changes the class at once, keeping the build, tone and hair. A class the map or mode does not offer falls back to the default. Call it once the game has joined (after Start when `cast` is set).

### Catalogue

For your own menus, exported from the client entry without the maps' geometry: `MAP_LIST` (`{ key, name, helmets }[]`, the keys the `map` option takes) and `MAP_KEYS`, `MODES` (`{ key: GameMode, name }[]`, the three the title page picks: capture the flag, survival and deathmatch; the other modes are set by `Rules.mode`), `CLASSES` (`{ key, name }[]`) and `classesFor(map, mode)`, the class keys a map offers in a mode, the default first. The moon (Tranquility) offers the astronaut instead of the marine and the ninja, and survival keeps the xenomorph to the bots (deathmatch offers every class, the xenomorph too). The entry also exports the types `TinyFpsOptions`, `TinyFps`, `TinyFpsEvent`, `MatchResult`, `PlayerInfo`, `SocketLike` and `ClassKey`, and three loaders that fetch a lazy chunk ahead of the game: `loadClasses()` (the classes' models), `loadWeapons()` (the weapons' and vehicles' drawing code) and `loadGenerators()` (the maps drawn from a seed). `tinyFps()` calls them itself; a page may ask earlier, once its menu is painted.

```ts
import { classesFor, tinyFps } from '@korial29/tiny-fps';

const game = tinyFps(el, { name: 'Bob', url, map: 'tranquility', role: 'hunter' });
classesFor('tranquility', 'ctf'); // ['astronaut', 'xeno', 'hunter']
game.setRole('astronaut');
```

### `destroy()`

Leaves the game, stops rendering, releases the pointer and removes the game's DOM. Safe to call twice.

### `localSocket(room, rules?, map?)`: `@korial29/tiny-fps/local`

A same-browser socket for `tinyFps`. `rules` apply to the game the tab hosts, so pass the same ones from every tab. `map` is the `WorldDef` the room plays when the page has it already: a map drawn from `rules.seed`, built with the client's generators (`loadGenerators()` fetches them), so that this entry carries none. A seed without it plays the hand-made map.

### `serve({ port | server, rules? })`: `@korial29/tiny-fps/server`

Starts the WebSocket server, one room per URL path (the query is not part of the room's name: `/room?mode=survival` joins `/room`), and returns an async `stop()`. `rules` is a `Partial<Rules>` for every room, or a function `(room, url) => Partial<Rules>` called once when a room is created, with the room's name and the creator's `URL`, so one server can host a capture-the-flag room next to a survival one and a deathmatch:

```ts
serve({
  port: 8787,
  rules: room => (room.startsWith('zombies') ? { mode: 'survival', bots: 4 } : { mode: 'ctf' }),
});
```

### `Room`: `@korial29/tiny-fps/room`

The host without the WebSocket server, to run behind a transport you already have (Socket.io, a worker…). Each peer is a `Conn` (`{ send(data) }`): pass it to `connect()`, its frames to `receive()` (text as a string, binary as an `ArrayBuffer` of exactly its bytes) and call `disconnect()` when it leaves. `start()` runs the clock, `stop()` ends it. In deathmatch `room.ctf.top()` gives the ids of the leaders, `room.ctf.winner()` the leader's own team number (-1 for a draw) and `room.ctf.tally()` the frags of each player. `new Room(rules?, def?)` takes `Partial<Rules>` and, optionally, the `WorldDef` the room plays instead of the map's own (a seeded map the page built). The entry also exports `MAPS` (the maps, each with its `name`), `RULES` (the default rules) and the types `Conn` and `Rules`.

```ts
import { Room } from '@korial29/tiny-fps/room';

const room = new Room({ map: 'tranquility', lockMap: true });
room.start();
io.on('connection', socket => {
  // Snapshots may be lost (the next one replaces them), the texts (join, roster) may not.
  const conn = {
    send: (data: string | ArrayBuffer) =>
      typeof data === 'string' ? socket.emit('fps', data) : socket.volatile.emit('fps', data),
  };
  room.connect(conn);
  socket.on('fps', data => room.receive(conn, data));
  socket.on('disconnect', () => room.disconnect(conn));
});
```

On the client, a `SocketLike` that relays the same events goes into `tinyFps(el, { socket })`.

### `SocketLike`

The subset of `WebSocket` the client uses: `binaryType`, `onopen`, `onclose`, `onmessage`, `send(data)` and `close()`. A real `WebSocket` and `localSocket()` both fit, and so does a relay over a transport you already have. Text frames are JSON, and binary frames (inputs, snapshots) must arrive as an `ArrayBuffer` of exactly their bytes.

### Rules

| Rule            | Default      | Description                                                                                                                                           |
| --------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maxPlayers`    | `16`         | Players in a room; the next ones are told the room is full.                                                                                           |
| `scoreLimit`    | `3`          | Captures that end a match at once; in deathmatch one player's frags (default 20).                                                                     |
| `timeLimit`     | `480`        | Seconds a match lasts. The team with more captures wins, a level score is a draw (deathmatch: the most frags, a tie at the top is a draw; 480 s too). |
| `map`           | `'highline'` | The map's key: `highline`, `tranquility`, `landfall` or `seraphfall`.                                                                                 |
| `lockMap`       | `false`      | The room plays `map` for its whole life: the host's picks are ignored.                                                                                |
| `mode`          | `'ctf'`      | `'ctf'`, `'survival'`, `'deathmatch'`, `'zone'`, `'assassination'`, `'escort'`, `'boss'` or `'assault'` (see below).                                  |     |
| `bots`          | none         | Fills the room with bots up to this many players while a person is in it.                                                                             |
| `botSkill`      | `4`          | The bots' skill, 0 (novice) to 7 (godlike).                                                                                                           |
| `seed`          | none         | Plays a variant of `map` drawn from this seed (the conquest's lesser territories). A map with no generator plays the hand-made one.                   |
| `waves`         | none         | Survival: the match is won once this many waves are over. Absent, only the clock and being overrun end it.                                            |
| `ranked`        | `false`      | The conquest's progression: rank loadouts and health, armour by rank, class lock, escort, no racks.                                                   |
| `botRoles`      | none         | `{ mates?, foes? }`: the class (a `ROLE` number) the bots play on the humans' side, and the ones taken in turn by the others.                         |
| `botRankSpread` | none         | The bots' ranks as offsets round the lead human's, counted apart on each side. Absent, a bot's rank comes from its skill.                             |
| `champion`      | none         | The first foe bot in comes this many ranks over the lead human's and is flagged in the roster (a conquest capital's champion).                        |
| `nemesis`       | none         | `{ name, role, rank }`: the conquest's grudge, the first foe bot of that class, flagged in the roster.                                                |
| `landFirst`     | `0`          | The team that lands in the first round of the landing (`1`: the conquest's counter-attack on Landfall).                                               |
| `crawlers`      | none         | `'only'`: a debug switch of survival, every bot of every wave a crawler.                                                                              |

Each mode sets its own `scoreLimit` and `timeLimit` when you leave them unset:

| Mode            | Goal                                                                                                                        | `scoreLimit`, `timeLimit` |
| --------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `ctf`           | Captures between two teams.                                                                                                 | 3, 480 s                  |
| `survival`      | The humans hold out against xenomorph waves.                                                                                | none, 300 s               |
| `deathmatch`    | One player's frags.                                                                                                         | 20, 480 s                 |
| `zone`          | King of the hill: a team alone in the zone in the middle of the map scores; the seconds held.                               | 90, 300 s                 |
| `assassination` | Red hunts the blue officer, drawn in gold: the times he is downed. Blue wins at the end of the clock; no draw.              | 2, 240 s                  |
| `escort`        | Red escorts its VIP, who walks on only with a red player within 6 m, to blue's flag stand; blue downs him 3 times or waits. | 3, 300 s                  |
| `boss`          | The Dictator's fight in his palace (the map is `palace`): guards in waves, then the saber, then his bunker and rockets.     | 1, 600 s                  |
| `assault`       | The landing, offered on Landfall: two rounds of 6 minutes with the sides swapped, bunkers, then the summit.                 | none, 722 s               |

In deathmatch the rules read differently: `scoreLimit` counts one player's frags and `timeLimit` the seconds, and when you leave them unset the defaults are 20 frags and 480 s. A value you set wins, so `{ ...RULES, mode: 'deathmatch' }` carries `RULES.scoreLimit` (3) over and ends the match at 3 frags: pass only `{ mode: 'deathmatch' }` (or set `scoreLimit` yourself).

---

## Controls

| Action  | Keys                                                                                                                                                                                                                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Look    | Mouse (click the game to lock the pointer, Esc to release it)                                                                                                                                                                                                                                               |
| Move    | WASD, or the arrow keys                                                                                                                                                                                                                                                                                     |
| Sprint  | Shift, with forward: the top speed builds over about a second                                                                                                                                                                                                                                               |
| Jump    | Space. Press it again in the air for a second jump                                                                                                                                                                                                                                                          |
| Dash    | A move key pressed twice quickly, or Q (A on AZERTY): a short burst, once a second                                                                                                                                                                                                                          |
| Crouch  | C. At sprint speed it is a slide, low enough to go under a 1.2 m slot                                                                                                                                                                                                                                       |
| Fire    | Left button: click to fire the gun, hold to charge it; click to cut with the katana                                                                                                                                                                                                                         |
| Weapon  | Marine, astronaut: 1 the fists, 2 the katana, 3 the gun, 4 the laser rifle, 5 the rail gun, 6 the flak shotgun, 7 the rocket launcher, or the wheel                                                                                                                                                         |
| Class   | Ninja: 1 katana, 2 shuriken, 3 yumi, 4 kusarigama, 5 bombs. Hunter: 1 wrist blades, 2 pistol, 3 harpoon, 4 cannon, 5 disc, 6 wrist laser                                                                                                                                                                    |
| Reload  | R: a new battery in the gun or the rifle, a new capsule on the rail gun, two shells in the flak shotgun (also dry)                                                                                                                                                                                          |
| Use     | E: get in and out of a rover or a ship, man or leave a bunker's gun                                                                                                                                                                                                                                         |
| Special | G or right click: the gun's burst of 3, the rail gun's shock ring, the laser rifle's grenade, the flak shotgun's both barrels, the rocket launcher's bouncing grenades, the shuriken's volley, the kusarigama's hook, a smoke bomb with the bombs, the yumi's and the harpoon's zoom (the xenomorph's tail) |
| Vision  | V: the Hunter's thermal and xenomorph-detecting visions                                                                                                                                                                                                                                                     |
| Bots    | B: see through a bot's eyes, again for the next one                                                                                                                                                                                                                                                         |
| Swim    | In the sea on Landfall: forward and back dive and climb where you look                                                                                                                                                                                                                                      |
| Mute    | M (remembered)                                                                                                                                                                                                                                                                                              |
| Render  | P: Classic or Pixel, in turn (remembered)                                                                                                                                                                                                                                                                   |

Facing a ledge between 1.2 and 2.4 m above your feet in the air, you take hold of it: forward or Space climbs, back or C lets go, and Space looking away jumps off it. Jumping while running next to a wall, up to half a metre away and not more than about 50 degrees off it, starts a wall-run along its side (about a second, hold forward, Space kicks off). Ctrl is not used, since Ctrl+W closes the tab.

The katana's cut follows the move key held: left or right cuts down on a diagonal from that side, forward thrusts, otherwise it slashes down. Held, the button stops the cut at the top of its wind-up and charges it; let go after a quarter of a second, the rest of the cut is slower, wider, 2 health harder and half a metre longer. A double click turns the cut into its special: the thrust into a lunge (it spends the dash), the cut across into a heavy diagonal cut that throws an arc of energy 15 m ahead (it hurts and knocks the foe down, and a carrier drops the flag), the slash into a leap and a blow down before landing. Two cuts that strike at the same time face to face lock the blades, as in Jedi Outcast: both click as fast as they can, and the first 8 clicks ahead throws the other back for 3 health; holding a side or back key for 0.4 s steps out of the lock.

Keys are read by their position (`KeyboardEvent.code`), so on an AZERTY keyboard WASD is ZQSD with nothing to set.

---

## How a game plays

The game is the movement and a capture the flag on top of it, with a tackle, a gun and a katana to stop a carrier ([`docs/PLAN.md`](docs/PLAN.md), [`docs/WEAPON.md`](docs/WEAPON.md)).

- **Game modes**: three, plus the landing on Landfall, picked on the demo's title page, which goes in three steps (the mode, the map, the settings). A room's rules (`Rules.mode`) offer four more, which the conquest plays: king of the hill, assassination, escort and the Dictator's fight (below). **Capture the flag** is the default and what the rest of this section describes. In **survival** ([`src/shared/survival/`](src/shared/survival/index.ts)) the humans play together, in white, against waves of xenomorph bots, in red: there are no flags, and the humans win when they hold out for 300 seconds. Each wave brings one more xenomorph per human than the last, in lairs at least 30 m from every human where the map allows, and the bots' skill goes up a level a wave. A human who goes down is back after 8 seconds, so a group can be overrun, and may not play the xenomorph. A fallen xenomorph lies in a pool of acid until the next wave, which burns whoever stands in it, and one killed at close range splashes the humans around it.
- **Deathmatch** ([`src/shared/deathmatch/`](src/shared/deathmatch/index.ts)): everyone for himself. Each player is a team of his own with his own colour on his armour, his name tag, the kill feed and the ranking, and every other player is a foe. There are no flags and no bases. A match starts with everybody spread over the map, and a player put down comes back at a random place far from his enemies and out of their sight. The marine (the astronaut on the moon) comes in with his pistol loaded; the other weapons are on the racks. The HUD shows your frags and the leader's, with the top five and your own line in player colours. A match ends at 20 frags or after 8 minutes, when the most frags win and a tie at the top is a draw; the end screen names the winner in his colour and tables every player by frags. Every class can be picked, the xenomorph too. His colour is painted on part of his armour: the marine's and the astronaut's plates, the ninja's breastplate, the Hunter's shoulder plates and chest armour. The xenomorph wears it on its tail's sting alone.
- **The landing** (`'assault'`, Landfall's default mode when none is asked; capture the flag stays in the list; [`docs/ASSAULT.md`](docs/ASSAULT.md)): a D-Day assault on a map of its own, asymmetric, from the sea to a hill. The attackers land from barges, a wave every 10 s, cross a beach of cover and shell fire, and hold a bunker's zone alone for 15 s to take it. That unlocks the summit and brings the next waves back at the fallen bunker; holding the summit for 20 s wins the round. The defenders man the bunkers' laser machine guns, which only a player or a bot fires; a fallen bunker's gun turns on the hill. Two rounds of 6 minutes, the sides swapped: the faster to the summit wins. Bots land, defend and man the guns.
- **King of the hill** (`'zone'`): a zone in the middle of the map; a team alone in it scores, both inside is contested. First to 90 seconds held wins, or the longer holder after 5 minutes.
- **Assassination** (`'assassination'`): red hunts the blue officer, drawn in gold with his health over his head (half as much again as his class). Red wins once he is down twice; blue, if he holds out 4 minutes. Other kills score nothing.
- **Escort** (`'escort'`): red escorts its VIP from its flag stand to blue's. He walks on only with a red player within 6 m and never fights back; he has double health. Red wins when he gets there; blue, once he is down three times or after 5 minutes.
- **The Dictator** (`'boss'`, [`docs/PALACE.md`](docs/PALACE.md)): the conquest's final fight, in his palace on the rim of a volcano. He watches from his throne while his guards attack in three waves of 3, 4 and 5, comes down to fight with the saber, then falls back to his bunker and fires rockets. His health is 220 times a fighter's, shown in a bar; he and his guards are bots and never come back. Ten minutes to bring him down.
- **The conquest** (the demo, solo, a faction picked once: Terran with the marine, Hyōkō with the ninja, Krigare with the Hunter): a planet of 12 territories in 4 regions, the Highline, Landfall, Tranquility and Seraphfall regions, taken one match at a time in a mode each territory sets. A capital keeps its hand-made map, a lesser territory plays a generated variant of it. A rival may counter-attack, a region held whole gives a bonus (an armour point, health, a shorter count down, an escort), a capital has a champion, the foe that downed you most may come back as a nemesis, and each territory keeps up to three stars. Story scenes in pixel art tell the factions and the territories; taking every territory opens the Dictator's palace and, once he falls, the credits.
- **The offensive** (the conquest only, [`src/shared/tactics/`](src/shared/tactics/tactics.ts)): a real-time tactics battle that some territories draw, in all four regions. Spend a requisition budget on one to four squads of your faction (Assault, Scouts, Heavy), then order them from above to the three control points. Tab drops you into your hero's eyes and back. The first side to hold most of the points for 4 minutes in all wins.
- **Ranks and armour** (conquest only, `Rules.ranked`): XP from frags, flags, stars and wins climbs ten ranks, from Recruit to General, one rank for every class. A rank unlocks the weapons of each class and more health, and no weapon lies on the racks: a player spawns with all he has unlocked. The armour is worn and drawn by rank: a helmet at rank 2, a chest plate at 5, shoulder plates at 9. The character screen shows these slots on a paper doll, beside the body, skin, haircut and class.
- **Looks**: the Options tab picks the render, the anti-aliasing and the pixel grain, each kept for the next visit. Pixel (the default, P switches) draws the game in 3D pixel art, with a painted palette, painted strokes on the textures of every map, ambient occlusion and a thin brown ink line; Classic is the full-resolution render. The pixel grain (Quality: Low, Medium or High, the default) sets the CSS pixels to an art pixel. The anti-aliasing is FXAA by default, or MSAA 2×, MSAA 4× or SMAA.
- **Teams**: red and blue in capture the flag. A joiner goes to the smaller team (red on a tie), up to 16 players in all. Each team starts on its own tower and wears its colour, name tags included.
- **Capture the flag**: touch the enemy flag, at its base or where it was dropped, to take it, and carry it to your own base while your own flag is there: that is a capture, and the flag goes home. Touch your own dropped flag to send it home at once; left alone it goes home after 10 seconds. A carrier who falls off the roofs or leaves drops it where he last stood. A tackled carrier drops it too, and it lies there for 2 seconds: nobody can send it home, and the carrier's teammates can grab it. There is a ring of light on each base, a marker toward each flag (and toward your base while you carry), a banner for each event and a sound for a take, a drop, a return and a capture.
- **A match** ends at 3 captures or after 8 minutes, then everyone sees the result and each player's captures and returns for 10 seconds, and a new match starts with everyone back at their spawn, on the map the host picked.
- **The map**: Highline, 94 by 240 m under an open sky, the same for both teams (the blue half is the mirror of the red one). Each team holds a 26 m tower with its flag and eight spawns. Three routes lead to the other tower, and they meet at the plaza in the middle. The **Spine** (west, 26 m) is the fast one, about 25 s by sprint: an 11 m gap that takes a dash or a double jump, a 17 m viaduct along a wall that takes a wall-run and a dash, a beam over the plaza. **Midtown** (centre, 19 to 21 m) is roofs, short gaps and ledges to grab, about 36 s. The **Lowline** (east, 14.5 m) is stairs, short gaps and a sign to slide under, about 39 s, and needs no special move. A miss costs time: roofs under the gaps and ladders of ledges lead back up, and only a fall into the street puts you back at your tower.
- **Landfall**, the beach map: 110 by 250 m of pale sand between a turquoise lagoon and a forest of palms, with granite headlands at each end. A ship has crashed across the middle, its hollow hull, broken wings, fallen engine and fires cutting the sand between the two camps: its debris is the parkour, with ways along the sand, the decks, the wing rails and the lagoon. The sea can be swum, with a breaststroke, a dive and a view under the water, splashes and wash, caustics on the seabed in the shallows, and granite islets behind the tail that a swimmer climbs out onto. Each camp has an armoured buggy that drives up the plane's wings, and in the forest a bunker with a hatch station (see the strike below). Full gravity, as on Highline ([`docs/BEACH.md`](docs/BEACH.md)).
- **Seraphfall**, the parkour map: a seraph the size of a city, struck down and caught mid-fall by seven chains, 80 by 200 m between Heaven above and Hell below (the kill floor, 30 m under). Each team camps on a wing tip; three routes cross the body at three heights, the Halo over the feathers and the back, the Ribs through the ribcage and the Chains link to link under it, and each passage asks for several moves at once: wall-kicks in zigzag, a slide into a double jump, a wall-run from rib to rib, a dash at the top of a jump. Full gravity and no vehicle. The angel is sculpted over the collision: a body, wings of feathers, forged links and a curtain of chains, a ribcage, a heart, a skull and a sword. Its air is a high wind and a far choir above, Hell's rumble and embers below, and its music a dirge for organ and bell ([`docs/SERAPH.md`](docs/SERAPH.md)).
- **Classes**: the marine, the ninja (faster, with a parry, a katana that runs down quickly), the astronaut (moon maps), the xenomorph (a creature on all fours that fights with its tail and walks on walls) and the Hunter (wrist blades, a pistol, a harpoon, a shoulder cannon, a returning disc and a thermal vision). The character screen (`cast`) picks a body (man or woman), a skin, a haircut and a class, and the title screen picks the class too; Tranquility offers the astronaut, the xenomorph and the Hunter, the other maps the marine, the ninja, the xenomorph and the Hunter, and the astronaut has no skin or haircut to pick. A class changes the kit the host and the predictor share, and takes its own weapons from the racks ([`docs/CHARACTERS.md`](docs/CHARACTERS.md), [`docs/HUNTER.md`](docs/HUNTER.md)).
- **Tranquility**, the moon map: an arena of 160 by 280 m in the middle of a crater 600 by 720 m across, under a black sky with the Earth and the stars, in a hard low sun. Gravity is half the Earth's, so a jump floats twice as high and twice as long, and everyone wears a space helmet with a glowing visor. Each team has a round dome with its flag in front, a landing pad with its shuttle, two modules joined by tubes, light masts and rovers. A rille cuts the middle: a bridge, a long jump on the west side, stepping stones on the east. Outside the arena the regolith rolls away in hills and craters to a wall nobody climbs past, with three ranges of mountains on the horizon all round behind it: the Bowl with a wrecked lander at its bottom, a long ridge to the east, an antenna array on a hill, a field of pebbles, and seven jump ramps marked by orange lamps. No ground is level for long: hummocks and shallow pans up to half a metre cover the floor outside the bases and the measured jumps. The arena's field is no longer flat: mounds up to 2.6 m roll between the bases and the rille and each half has a hollow 2 m deep. The rille wanders, its lips following a meander with bights up to 6.5 m under a rim of broken rock, its walls dropping in strata to a dark bottom; two mounds on each side ramp up to its lip, so a rover with a long run-up flies the 16 m gap. A few rounded boulders stand in the field and outside, cover you are stopped by where they are drawn; pebbles of three sizes lie strewn on the floor, thickest in clusters and round each boulder, and nothing collides with them. Thirty-one craters pit the crater floor, their rims outlined by a drawn band; three hold a pit 18 m deep, where a rover that drives in stays and its crew climbs out by the steps on the east wall. The regolith's texture does not repeat: the shader fetches its tile twice at offsets drawn from a noise and blends them, and darkens the slopes. Its tone varies by noise computed in the shader and, with distance, the tile fades to its mean colour, so far hills carry shading and no pattern. The ground is one lattice of heights for the physics and the drawing (`relief.ts`), so what you see is what you stand on. The bases are dressed from outside like a ship's hull: twelve dark spines up each dome to a collar round its aerial, traces of light up every other one, angled panel cuts between them, hatches and vents, round portholes, a dish and whip aerials on the module roofs, sensors and lamps over the airlocks, strips of light round each dome's foot and door, and lights in the ground leading to the doors. The dome's door and the modules' airlocks have automatic doors: two panels slide into the wall when a player or a driven rover comes near and shut a second after the last one leaves; a shut door stops shots and sight but never a body. Each base can be walked into: the dome holds a hall 40 m across under a 10.5 m roof, entered by a door facing the flag, with a mezzanine 3.5 m up along its walls (a health pack on its north balcony), stairs facing the door and crates for cover; two tubes run from the hall to the modules, each with an airlock to the outside, and the tube tops and module roofs are still walked on. Two rovers are parked at each base: E gets you in (the wheel first, else the seat beside it) and out. The rover goes where its driver looks, from a camera behind it: W and S are the throttle and the brake, Space the handbrake that swings the tail round, and above a jog the tyres let go and it drifts. It rides on four long, soft springs, flies close to two seconds off a ramp in the half gravity and levels out to land on its wheels. The driver's own weapons are put away and he cannot touch a flag, but the rover carries a laser on each side: holding the left button fires green bolts from both, seven salvos a second, that cross 50 m ahead where he looks and graze like the laser rifle's; the rider keeps his weapons and may carry one; a rover at speed runs enemies over. It is an open two-seat buggy of white panels and gold foil on a bare tube frame, with fenders in its team's colour, headlights and a trail of dust. A player on foot walks into a rover's body and can stand on it, and a rover stops on another. A rover or a ship has 10 hit points: every weapon but the fists takes some from an enemy one, and at 0 it blows up, its crew goes down, and its wreck lies 5 s before a fresh one is parked in its place. A combat ship waits on each landing pad, armed with lasers and missiles: E boards it, and it climbs out of the crater into orbit, where the ships fight over the globe of the moon ([`docs/MOON.md`](docs/MOON.md)).
- **The strike**: a side mission on Tranquility and Landfall. On Tranquility a pilot flies up to the orbital station over the rille, finds its command post and presses E; on Landfall the console is in the bunker in the forest, on foot. A countdown of 60 seconds runs for everyone, and the other team can cancel it by pressing the same button. If nobody does, a laser from the station (a flash from the bunker) puts down the whole other team, who are back after 15 seconds, and the mission recharges for 90 seconds. Bots send one of their own to arm it or to cancel it ([`docs/MOON.md`](docs/MOON.md), [`docs/BEACH.md`](docs/BEACH.md)).
- **Power-ups**: on every map, a double damage that doubles every point its holder deals for 20 seconds, and a super armour that fills the armour to 8; ([`docs/WEAPON.md`](docs/WEAPON.md)).
- **Ragdolls**: a runner who goes down falls limp and is thrown by the weapon that put him down; a head or a limb cut off leaves the body as it is.
- **Weapons**: each team's armoury is a plinth 1.5 m high past its flag, in sight of the spawns, with a gun rack, a katana rack, a rail gun rack and a laser rifle rack, a flak shotgun rack on the third route and a rocket launcher rack: run and jump up to take them. You spawn with none and carry each once taken. Each class takes its own weapons from the same racks, as below. The first time a weapon comes to hand you switch it on, each its own way: the right thumb presses the plasma gun's button and the katana's, the left index the laser rifle's, the left hand turns the rail gun's capsule; it lights up with its sound. Drawn again, or after a swap, it lights up at once.
  - The **plasma gun** holds 60 shots, 15 at a time in a battery in its grip: an empty one, or R, swaps it in 1.3 s, the gun dark until the new one is in: the spent battery falls to the floor, the left hand takes a new one out of a pouch on the hip and puts it in, a pause, a slap of the palm, a jolt and the gun back in aim. A click fires a plasma ball at 40 m/s that bursts on the first wall or enemy it touches, and the view kicks up with each one. Held, the button charges the next ball, with a rising whine and the gun shaking, shown by a gauge under the ammo counter, and letting go fires it: up to 5 shots' worth in one second, which takes 5 health and puts any enemy down.
  - The **electric katana** needs no ammo; its whole blade lights up when it is switched on. A cut takes 2 to 4 health by the cut, reaches 2.2 to 3.2 m, and shocks a foe it does not put down: a short stumble the way the blade goes. A cut that puts a foe down takes off the limb the blade crosses, head, arm or leg, drawn only, with no blood.
  - The **rail gun** is a two-handed Tesla gun with a stock, humming in your hands: hold the button and a bolt of lightning goes out, up to 30 m, for 8 s in all, a glass cell screwed on its top holding a third of it, and two smaller ones along its flanks showing the rest, each lit as high as its charge: an empty one, or R, is thrown off and a new one screwed on in 1.5 s. Fired for 2 s on end it overheats: its insulators glow, its cells flicker red, smoke rises off its coils and it cannot fire for 2 s; its counter stays steady. Each pulse of the arc kicks it, and it shakes harder as it heats. The longer it holds an enemy, the faster it hurts him: from 3 to 10 health a second over 1.5 s. Its shock ring is what electrocutes: 1 health at once, then 1 a second for 3 seconds, walking no faster than 3 m/s meanwhile. One it kills is disintegrated. Rail cells on every route refill a third of it.
  - The **laser rifle**, after Halo's assault rifle, is held in both hands: hold the button and it fires 20 red plasma balls a second, to 60 m, every two hits taking 1 health, drifting a little off the crosshair. Each bursts in a big red splash of sparks with a heavy thud. It carries 240 rounds, 60 at a time in a power cell under its body (R or empty: 1.6 s to swap), its count on a counter on top. Ammo packs refill it too.
  - The **ninja** takes none of these: his racks give him the yumi, a recurve bow (hold to draw, let go to loose the arrow, and a sniper zoom), shuriken (a stream, or 3 in a line), a kusarigama (hold to whirl its sickle round him and reap every enemy near; its special hooks one from afar and pulls him onto the blade, which takes his head if it kills him; thrown at a wall or a roof, its chain pulls him there, but not with the flag), explosive bombs and smoke bombs (which blind the bots too), and he spawns with the katana.
  - The **Hunter** spawns with his wrist blades and finds the rest on the racks: a pistol (the gun rack), a harpoon (the katana rack), a shoulder cannon (the rail gun rack) and a returning disc (the laser rifle rack) and a wrist laser (the rocket launcher rack). The xenomorph takes nothing from them: claws and a tail.
  - The **flak shotgun**, the marine's, a sawed-off double barrel from a rack on each team's third route: the button fires one barrel of eight hot shards that bounce twice off the walls over 25 m, G fires both at once, a point-blank blast of fourteen pellets that puts a full-health player down. It carries 24 shells, two in the barrels (R or empty: 1.3 s to break it open and reload).
  - The **rocket launcher**, after Unreal Tournament's, for the marine and the astronaut (key 7, a rack on every map): the button fires a rocket, held it loads up to 6 and launches them together; G during the load bundles them, G alone throws bouncing grenades loaded the same way. No knockback, no lock-on. Rules in [`docs/WEAPON.md`](docs/WEAPON.md).
- **Health**: 5 points, a plasma hit takes 1, no friendly fire, no regeneration. At 0 a player lies down for 2 seconds, drops a carried flag, loses every weapon and comes back at a team spawn. Health packs give 2 points, ammo packs 20 shots and rail cells a third of the rail gun's lightning; a taken pack is back after 20 seconds, an ammo pack after 10.
- **Moving**: momentum, sprint, dash, double jump, ledge grab and climb, wall-run, slide, coyote time and a jump buffer. The host decides where everyone is. Your own moves show at once (the client predicts them) and are corrected to the host's state, to the bit.
- **The others**: drawn 100 ms in the past, interpolated between snapshots, as runners with one continuous skinned body, a face that blinks and grimaces, a combat stance, a natural gait and every parkour move (leaning well out on a wall-run, the feet on it), in their team colour, with the weapon in their hands.
- **The city**: the street lies far below the roofs, with roads, their markings and traffic out into the haze, and a fog that thickens toward it; parks of tall branched trees in some blocks, and a skyline of towers around the map.
- **Sound**: a synthesiser and a mixer that places sounds left or right by where they come from, and an airy music loop of slow pads and soft bells. Steps, jumps, the deep plasma shot, the katana's draw, swish and zap, the guns' reloads and power-up, hits, pickups and the flag events all have their sound. The sound starts with the click that locks the pointer.
- **Announcer**: a calm voice tells the match starting and its last minute, the flags and the captures from your team's side, two or three takedowns in quick succession, five and ten in a row, a run of plasma shots that mostly hit, and the result. Its 16 lines are generated offline by `scripts/voice.py` and loaded after the first click, apart from the game: about 41 KB in Ogg Opus at 12 kbps, or 74 KB in MP3 where the browser cannot decode Opus.

---

## Features

- [x] Multiplayer over WebSocket, or between tabs of one browser with no server
- [x] A brush world under an open sky: roofs at any height, gaps, floating platforms and overhangs, steps, falls back to a spawn; eight procedural materials (brick, tile, lava, stone, metal, wood, moss, grating) with bump mapping and per-material highlights; a sky with a blooming sun, a sun shadow that follows you, daylight from the sky
- [x] Highline, the capture-the-flag map: two towers, three routes at three heights, a plaza, wall-run and dash gaps, ledge ladders and stairs, ways back up after a miss; ROOFTOPS, a parkour course, stays as the test course of the moves
- [x] Tranquility, a moon base in a crater: half gravity, space helmets, domes, a rille to cross, the Earth in a black sky
- [x] Tranquility's crater of 600 by 720 m with relief, a base to walk into, rovers to drive and ships that fight in orbit over the moon
- [x] Landfall, a beach with a crashed ship, dunes, granite headlands, a forest with a bunker, islets, buggies and a sea to swim and climb out of
- [x] Survival, a second game mode: the humans together against waves of xenomorph bots, with acid pools
- [x] Deathmatch, a third game mode: everyone for himself, a colour each, a live ranking, first to 20 frags
- [x] The strike, a mission to arm a laser (the orbital station, the bunker) that the other team has 60 seconds to cancel
- [x] Power-ups on every map: double damage and super armour
- [x] Ragdolls: limp bodies thrown by the weapon that put them down, with cut limbs
- [x] The landing, a D-Day assault on Landfall: barges from the sea, bunkers with laser machine guns, a summit to hold, two rounds with the sides swapped
- [x] King of the hill, assassination and escort, three more modes played by a room's rules and by the conquest
- [x] A solo conquest of a planet: 12 territories in 4 regions, three factions, generated map variants, region bonuses, a champion and a nemesis, stars, story scenes in pixel art
- [x] The Dictator, the conquest's final fight: a palace arena, three phases (throne and guards, saber, bunker and rockets), bots, victory scene and credits
- [x] Ranks and armour: ten ranks with XP, weapons and health unlocked by rank, a helmet, a chest plate and shoulder plates worn by rank, shown on a paper doll in the character screen
- [x] A pixel-art render, the default: painted palette, ambient occlusion, ink lines, a grain to pick (Low, Medium, High); the classic render one key away (P)
- [x] The offensive, a real-time tactics battle in the conquest: a Ground Control-style camera, squads to requisition and command, control points with buildings, reinforcements by dropship, and Tab into the hero's eyes
- [x] Seraphfall, a parkour map on a fallen angel hung in chains: three routes, nine passages, a sculpted body, wings and chains, its air and its music
- [x] Five classes: marine, ninja, astronaut, xenomorph and Hunter, each with its own body, kit and weapons, and a character screen (body, skin, haircut, class)
- [x] Bots that fill a room, run the routes, carry the flag and fight, miss a share of shots by skill, and as xenomorphs climb walls and lie in wait (`BOTS`, `BOT_SKILL`)
- [x] Client-side prediction, exact to the bit, and the other players interpolated
- [x] A per-tick history of the players on the host, for lag compensation
- [x] Daylight: a sky with a blooming sun, a sun shadow that follows you, a light colour per box, haze toward the horizon
- [x] Post-processing: bloom, tone mapping, vignette, film grain; anti-aliasing to pick (FXAA by default, MSAA 2×/4×, SMAA)
- [x] Parkour moves, predicted exactly: momentum, sprint, dash, double jump, ledge grab and climb, wall-run, slide, coyote time and jump buffer
- [x] Your own body in first person, Mirror's Edge style: arms that pump with the stride, hands on the ledge, legs when you look down; a camera that kicks its field of view, dips on landings, leans into wall-runs; speed lines
- [x] The other players as skinned runners: one continuous skin on a rig, a natural walk, run and sprint with planted feet, and every parkour move
- [x] Weapons taken at each team's armoury (and the fists and the Hunter's own), a plasma gun, an electric katana, a rail gun and a laser rifle: plasma balls, charged shots, three cuts and their specials, a bolt of lightning, a saber lock, a shock, limb cuts, health and ammo packs, all predicted on the client and resolved by the host with lag compensation; magazines and reloads drawn by hand, each weapon switched on its own way
- [x] A city around the roofs: a street far below with traffic and markings to the horizon, a height fog, parks of branched trees and a skyline
- [x] Sound: a jsfxr-style synthesiser for steps, jumps, dashes, landings, grabs, climbs, slides and the wind of speed, placed in stereo; a looped music; M mutes
- [x] A title screen with a menu (the mode, the map and the settings in three steps; the character to play; the controls), a muted mark, a player count and name tags
- [x] A pixel face over the health, in the spirit of DOOM's (its own look, drawn in code): 42 frames, 5 levels of wounds, glances, a turn toward the side a hit comes from, an ouch, a grin at a new weapon, a rage with the trigger held, a glow carrying the flag, and dead
- [x] Teams and capture the flag: bases with a glowing ring, flags that wave and ride on a carrier's back, a score and a clock, markers toward the flags, banners, an end screen and synth sounds
- [x] An announcer: a calm, generated voice for the match, the flags, takedown runs, the aim and the result
- [x] Shadow DOM, zero runtime dependencies, size-gated in CI

---

## How it works

- **The host is authoritative**: the Node server, or the host tab in local mode. It runs the players on the map.
- **Inputs, not positions**: each client sends one 12-byte input per step at 60 Hz, holding its keys, view angles and the moment it sees the others at. It predicts its own player at once and replays what the host has not acknowledged yet.
- **Responsive local movement**: between steps, the client's view previews the next movement step using the held inputs and collision world. The preview never sends an input or changes the predicted state; vehicles, knockdowns and locked animations keep their existing interpolation.
- **Snapshots** go out at 30 Hz: a 4-byte head, 58 bytes per player (position, speed, look angles, the movement state and its timers, health, ammo and magazines, weapons and swing), then the match: the captures, the clock, the packs and the two flags, 12 bytes when both are home, then the plasma balls in flight, 10 bytes each, in a compact binary format. The other players are drawn 100 ms in the past, interpolated between snapshots.
- **Rendering**: one WebGL2 shader program and one vertex buffer, up to 16 lights, with up to 4 shadow maps drawn by the same program.

---

## Development

Node 24 (see `.nvmrc`).

```sh
npm install
npm start            # demo with hot reload (Vite)
npm run dev:server   # WebSocket server on :8787
npm test             # Vitest, with coverage
npm run test:ci      # Vitest, without coverage
npm run lint         # oxfmt, oxlint, tsc (TypeScript 7)
npm run build        # dist/: client, local, server, types
npm run size         # gzip budgets
```

The demo reads `?name=`, `?mode=local|server` and `?url=` from its URL, which makes testing several players in several tabs quick. The demo's Games step finds its game server on its own: `?server=ws://host:8787` in the link, else the address typed under Advanced, else `VITE_SERVER` set when the demo is built (`VITE_SERVER=wss://play.example.com npm run build:demo`), else port 8787 of the host that serves the page.

Pull requests need one release label (`release:major`, `release:minor`, `release:patch` or `release:skip`). Merging one into `master` publishes the matching npm release. See [`.github/CI.md`](.github/CI.md).

---

## License

[Apache-2.0](LICENSE)

The announcer's voice is generated with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), voice `af_heart`.
