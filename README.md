# tiny-fps

[![npm version](https://img.shields.io/npm/v/@korial29/tiny-fps.svg)](https://www.npmjs.com/package/@korial29/tiny-fps)
[![npm downloads](https://img.shields.io/npm/dm/@korial29/tiny-fps.svg)](https://www.npmjs.com/package/@korial29/tiny-fps)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@korial29/tiny-fps)](https://bundlephobia.com/package/@korial29/tiny-fps)
[![CI](https://github.com/korial29/tiny-fps/actions/workflows/ci.yml/badge.svg)](https://github.com/korial29/tiny-fps/actions/workflows/ci.yml)
[![CodSpeed](https://img.shields.io/endpoint?url=https://codspeed.io/badge.json)](https://app.codspeed.io/korial29/tiny-fps?utm_source=badge)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)
[![license](https://img.shields.io/npm/l/@korial29/tiny-fps.svg)](LICENSE)
[![play the demo](https://img.shields.io/badge/demo-play%20now-ff6b35)](https://korial29.github.io/tiny-fps/)

**▶ Play it now: https://korial29.github.io/tiny-fps/** (also on itch.io: https://korial29.itch.io/tiny-fps)

A tiny multiplayer first-person shooter for the browser, with free-running parkour across rooftops. It is written in TypeScript on raw WebGL2, with zero runtime dependencies. All geometry, textures and lights are generated in code, so there are no images or fonts to serve.

- **Main modes**: capture the flag between two teams, survival together against waves of xeno bots, and deathmatch, first to 20 frags.
- **More modes**: a beach assault on Landfall, king of the hill, assassination, escort and a boss fight against the Dictator.
- **Solo conquest** (in the demo): take a planet territory by territory, earn ranks and armour, and finish in the Dictator's palace.
- **Tactics**: command squads from above in real time, then press Tab to fight through your hero's eyes. Play it against the computer, or in the conquest as the offensive.
- **Four maps**:
  - Highline: symmetric city rooftops ([plan](docs/PLAN.md)).
  - Tranquility: a moon base in a crater ([moon](docs/MOON.md)).
  - Landfall: a Caribbean beach split by a crashed ship ([beach](docs/BEACH.md)).
  - Seraphfall: a fallen angel hung in chains between Heaven and Hell ([seraph](docs/SERAPH.md)).
- **Five classes**: marine, ninja, astronaut, xeno and Hunter ([characters](docs/CHARACTERS.md), [Hunter](docs/HUNTER.md)).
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

#### Server settings

Environment variables set the defaults of every new room:

| Variable     | Values                                                                                                        | Default                         |
| ------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `PORT`       | The port to listen on.                                                                                        | `8787`                          |
| `MAP`        | `highline`, `tranquility`, `landfall`, `seraphfall`, or `revolt` (deathmatch, survival and capture the flag). | `highline`                      |
| `MODE`       | A mode's key, such as `ctf`, `survival` or `deathmatch`.                                                      | `ctf`, or `assault` on Landfall |
| `BOTS`       | Fills the room with bots up to this many players.                                                             | none                            |
| `BOT_SKILL`  | How well the bots aim, react and dodge, 0 (novice) to 7 (godlike).                                            | `4`                             |
| `ROOM_QUERY` | `0` ignores the settings in the creator's URL.                                                                | on                              |

The player who creates a room can override them in the URL:

```
wss://host/arena?mode=survival&map=landfall&bots=6&title=Beach%20night
```

- `map`, `mode`, `bots` and `botSkill` replace the server's defaults. An unknown map plays the default one, and out-of-range numbers are capped.
- `title` names the room in the list, up to 32 characters, whatever `ROOM_QUERY` says.
- Later joiners' settings are ignored. A URL never changes the player cap, the limits or the map lock.

#### Bots

Bots play while at least one person is in the room, and one leaves each time a person joins. They even out the teams, run the routes, take the flag and fight. In local mode, set them with the `bots` and `botSkill` rules of `localSocket()`.

#### Room list

`GET /rooms` on the server's port lists the games with people in them, as JSON open to any origin:

```ts
[{ id, title, map, mode, players, max, bots }];
```

`id` is the path to join, and `players` counts people, not bots. `serve({ server })` adds no list to a server you own: mount `listing(() => roomList(rooms))` from `src/server/list.ts` yourself.

### The host picks the map

The player who has been in the room the longest is its **host**. When they leave, the next oldest takes over.

- The host picks the next map in the pause menu (Esc). It is played from the next match on.
- Everyone else sees the pick but cannot change it: the server ignores picks that do not come from the host.
- Clients follow on the same connection, so players keep their id, their team and the host role.
- The `map` and `mode` options are only used until the room's first roster arrives. In local mode, the tab that hosts starts the room on its own.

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

| Option     | Type         | Description                                                                                                                                                                                                                    |
| ---------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`     | `string`     | Player name shown above your head (16 characters max). A taken name gets a suffix (`Bob 2`).                                                                                                                                   |
| `url`      | `string`     | WebSocket URL, room in the path. Ignored when `socket` is given.                                                                                                                                                               |
| `socket`   | `SocketLike` | Any WebSocket-like object, e.g. `localSocket('room')`.                                                                                                                                                                         |
| `map`      | `string`     | The map's key (`'highline'`, the default, `'tranquility'`, `'landfall'`, `'seraphfall'`, or `'revolt'` in deathmatch, survival and capture the flag), built until the roster names the one the room plays (the roster's wins). |
| `mode`     | `GameMode`   | `'ctf'` (the default), `'survival'`, `'deathmatch'`, `'zone'`, `'assassination'`, `'escort'`, `'boss'` or `'assault'`, until the roster names the room's (the roster's wins).                                                  |
| `body`     | `number`     | The character's look: the man (0, the default) or the woman (1).                                                                                                                                                               |
| `role`     | `ClassKey`   | `'marine'`, `'ninja'`, `'astronaut'`, `'xeno'` or `'hunter'`: the class sent in the join and preselected on the title and character screens. One the map or mode does not offer falls back to the map's default.               |
| `cast`     | `boolean`    | Opens on the character screen; the map loads once its Start is pressed.                                                                                                                                                        |
| `seed`     | `number`     | The seed of a generated variant of the map (`Rules.seed`), until the roster names the room's (the roster's wins).                                                                                                              |
| `def`      | `WorldDef`   | A definition played in place of the map's own, for that key alone and without a seed. The host's room must play the same one (`new Room(rules, def)`, `localSocket(room, rules, def)`).                                        |
| `lockRole` | `boolean`    | With `role`: the class is final. The character screen offers its tile alone and the pause menu no other class.                                                                                                                 |
| `ranked`   | `boolean`    | Plays the conquest's progression (`Rules.ranked`): rank panel on the character screen, the rank's kit and armour, no racks, the XP bar. The roster's word wins.                                                                |
| `perks`    | `Perk[]`     | The conquest's region bonuses held (`'highline'`, `'landfall'`, `'tranquility'`, `'seraphfall'`), sent in the join: only a ranked room plays them.                                                                             |
| `xpBonus`  | `number`     | A fraction added to a won match's XP (the conquest's win streak).                                                                                                                                                              |
| `quitNote` | `string`     | A line under the pause menu's Quit, to warn of what it costs.                                                                                                                                                                  |
| `pacing`   | `boolean`    | `false`: every animation frame draws, whatever the display's refresh (for measures). On by default.                                                                                                                            |
| `voices`   | `boolean`    | `false`: no announcer and no players' voices, and their sprites (about 190 KB) are never downloaded.                                                                                                                           |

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

`frags()` is a live `ReadonlyMap` of each player's frags by id. It is filled in deathmatch and empty in the other modes, and resets at each new match. Follow it with the `frag` and `roster` events.

`result()` tells how the last match ended. Read it on `end`; it is `undefined` before the first one.

| Field          | What it holds                                                         |
| -------------- | --------------------------------------------------------------------- |
| `score`        | Red's and blue's captures, `[0, 0]` outside capture the flag.         |
| `players`      | Each player's `{ id, name, team, caps, returns, frags }`.             |
| `top`          | Deathmatch: the ids at the top. One id is the winner, several a draw. |
| `wave`, `lost` | Survival's results.                                                   |
| `win`          | Assassination's winning team, which the score does not tell.          |

```ts
game.on('end', () => {
  const { top = [], players } = game.result()!;
  const names = players.filter(p => top.includes(p.id)).map(p => p.name);
  console.log(top.length === 1 ? `${names[0]} wins` : 'Draw');
});
```

### `players()`

Everyone in the room, you included. Fields marked `?` may be absent.

| Field                     | What it holds                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `id`, `name`              | The player's id and name.                                                                                                      |
| `team`                    | 0 (red) or 1 (blue). In survival, 0 is the humans and 1 the xenos. In deathmatch, a number of 2 or more, unique to the player. |
| `color`                   | The CSS colour of the team, or of the player in deathmatch.                                                                    |
| `body?`, `tone?`, `hair?` | The look picked. Absent: the man, or a look drawn from the id.                                                                 |
| `role?`                   | The class. Absent: the map's default.                                                                                          |
| `bot?`                    | Set for a bot.                                                                                                                 |
| `rank?`, `perks?`         | Conquest: the rank (1 to 10), which sets the weapons, health and armour, and the bonuses.                                      |
| `champion?`, `nemesis?`   | Conquest: a capital's champion, and the foe that comes back.                                                                   |
| `kind?`, `of?`            | Survival: a crawler, and the zombie of a player's body.                                                                        |

### `you()`

Your own player's id in `players()`, `undefined` before the room's first roster.

### `nemesis()` and `stars()`

The conquest's reading of the last match, to read on `end`. `nemesis()` is `{ foe?, slain }`: the foe that downed you most, and whether you put the match's nemesis down. `stars()` is the stars the last match earned, as a bit mask (1, 2, 4), 0 outside the conquest or before an end.

### `setRole(role)`

Changes the class at once, keeping the build, tone and hair. A class the map or mode does not offer falls back to the default. Call it once the game has joined (after Start when `cast` is set).

### Catalogue

For your own menus, the client entry exports these without the maps' geometry:

| Export                  | What it is                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `MAP_LIST`, `MAP_KEYS`  | The maps, `{ key, name, helmets }[]`, and their keys for the `map` option.                |
| `MODES`                 | The three modes of the title page, `{ key, name }[]`. The others are set by `Rules.mode`. |
| `CLASSES`               | The classes, `{ key, name }[]`.                                                           |
| `classesFor(map, mode)` | The class keys a map offers in a mode, the default first.                                 |
| `loadClasses()`         | Fetches the classes' models early.                                                        |
| `loadWeapons()`         | Fetches the weapons' and vehicles' drawing code early.                                    |
| `loadGenerators()`      | Fetches the generators of the maps drawn from a seed.                                     |

`tinyFps()` calls the loaders itself; a page may call them sooner, once its menu is painted. The entry also exports the types `TinyFpsOptions`, `TinyFps`, `TinyFpsEvent`, `MatchResult`, `PlayerInfo`, `SocketLike` and `ClassKey`.

```ts
import { classesFor, tinyFps } from '@korial29/tiny-fps';

const game = tinyFps(el, { name: 'Bob', url, map: 'tranquility', role: 'hunter' });
classesFor('tranquility', 'ctf'); // ['astronaut', 'xeno', 'hunter']
game.setRole('astronaut');
```

### `destroy()`

Leaves the game, stops rendering, releases the pointer and removes the game's DOM. Safe to call twice.

### `localSocket(room, rules?, map?)`: `@korial29/tiny-fps/local`

A same-browser socket for `tinyFps`.

- `rules` apply to the game the tab hosts, so pass the same ones from every tab.
- `map` is the `WorldDef` to play when `rules.seed` draws a variant: build it with the client's generators (`loadGenerators()`), which this entry does not carry. A seed without it plays the hand-made map.

### `serve({ port | server, rules? })`: `@korial29/tiny-fps/server`

Starts the WebSocket server and returns an async `stop()`. Each URL path is a room; the query is not part of its name.

`rules` is a `Partial<Rules>` for every room, or a function `(room, url) => Partial<Rules>` called when a room is created. One server can then host different modes:

```ts
serve({
  port: 8787,
  rules: room => (room.startsWith('zombies') ? { mode: 'survival', bots: 4 } : { mode: 'ctf' }),
});
```

### `Room`: `@korial29/tiny-fps/room`

The host without the WebSocket server, to run behind a transport you already have (Socket.io, a worker…).

- **`new Room(rules?, def?)`** takes `Partial<Rules>` and, optionally, the `WorldDef` to play instead of the map's own.
- **`start()`** runs the clock and **`stop()`** ends it.
- **`connect(conn)`**, **`receive(conn, data)`** and **`disconnect(conn)`** handle a peer, a `Conn` (`{ send(data) }`). Pass text frames as a string and binary ones as an `ArrayBuffer` of exactly their bytes.
- **Deathmatch**: `room.ctf.top()` gives the leaders' ids, `room.ctf.winner()` the winner's team number (-1 for a draw) and `room.ctf.tally()` each player's frags.

The entry also exports `MAPS`, `RULES` (the default rules) and the types `Conn` and `Rules`.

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
| `map`           | `'highline'` | The map's key: `highline`, `tranquility`, `landfall`, `seraphfall`, or `revolt` (deathmatch, survival, capture the flag).                             |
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
| `survival`      | The humans hold out against xeno waves.                                                                                     | none, 300 s               |
| `deathmatch`    | One player's frags.                                                                                                         | 20, 480 s                 |
| `zone`          | King of the hill: a team alone in the zone in the middle of the map scores; the seconds held.                               | 90, 300 s                 |
| `assassination` | Red hunts the blue officer, drawn in gold: the times he is downed. Blue wins at the end of the clock; no draw.              | 2, 240 s                  |
| `escort`        | Red escorts its VIP, who walks on only with a red player within 6 m, to blue's flag stand; blue downs him 3 times or waits. | 3, 300 s                  |
| `boss`          | The Dictator's fight in his palace (the map is `palace`): guards in waves, then his saber, his storm and his stone shell.   | 1, 600 s                  |
| `assault`       | The landing, offered on Landfall: two rounds of 6 minutes with the sides swapped, bunkers, then the summit.                 | none, 722 s               |

A value you set wins over the mode's. `{ ...RULES, mode: 'deathmatch' }` therefore carries `scoreLimit: 3` over and ends the match at 3 frags: pass `{ mode: 'deathmatch' }` alone, or set `scoreLimit` yourself.

---

## Controls

| Action  | Keys                                                                                                                                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Look    | Mouse (click the game to lock the pointer, Esc to release it)                                                                                                                                                                                                                                          |
| Move    | WASD, or the arrow keys                                                                                                                                                                                                                                                                                |
| Sprint  | Shift, with forward: the top speed builds over about a second                                                                                                                                                                                                                                          |
| Jump    | Space. Press it again in the air for a second jump                                                                                                                                                                                                                                                     |
| Dash    | A move key pressed twice quickly, or Q (A on AZERTY): a short burst, once a second                                                                                                                                                                                                                     |
| Crouch  | C. At sprint speed it is a slide, low enough to go under a 1.2 m slot                                                                                                                                                                                                                                  |
| Fire    | Left button: click to fire the gun, hold to charge it; click to cut with the sword                                                                                                                                                                                                                     |
| Weapon  | Marine, astronaut: 1 the fists, 2 the laser sabre, 3 the gun, 4 the laser rifle, 5 the rail gun, 6 the flak shotgun, 7 the rocket launcher, or the wheel                                                                                                                                               |
| Class   | Ninja: 1 katana, 2 shuriken, 3 yumi, 4 kusarigama, 5 bombs, 6 repeating crossbow. Hunter: 1 wrist blades, 2 pistol, 3 wrist laser, 4 cannon, 5 disc, 6 harpoon                                                                                                                                         |
| Reload  | R: a new battery in the gun or the rifle, a new capsule on the rail gun, two shells in the flak shotgun (also dry)                                                                                                                                                                                     |
| Use     | E: get in and out of a rover or a ship, man or leave a bunker's gun                                                                                                                                                                                                                                    |
| Special | G or right click: the gun's burst of 3, the rail gun's shock ring, the laser rifle's grenade, the flak shotgun's both barrels, the rocket launcher's bouncing grenades, the shuriken's volley, the kusarigama's hook, a smoke bomb with the bombs, the yumi's and the harpoon's zoom (the xeno's tail) |
| Vision  | V: the Hunter's thermal and xeno-detecting visions                                                                                                                                                                                                                                                     |
| Bots    | B: see through a bot's eyes, again for the next one                                                                                                                                                                                                                                                    |
| Swim    | In the sea on Landfall: forward and back dive and climb where you look                                                                                                                                                                                                                                 |
| Mute    | M (remembered)                                                                                                                                                                                                                                                                                         |
| Render  | P: Classic or Pixel, in turn (remembered)                                                                                                                                                                                                                                                              |

**Ledges**: in the air, facing a ledge 1.2 to 2.4 m above your feet, you take hold of it. Forward or Space climbs, back or C lets go, and Space while looking away jumps off.

**Wall-runs**: jump while running along a wall, within half a metre and about 50 degrees of it. Hold forward to keep going for about a second; Space kicks off.

**Katana and laser sabre**: the move key held picks the cut. Hold G or the right button for the guard: the sabre's opens a shield of light that also stops the shots from the front.

| Move key      | Cut                            | Double click                                                                 |
| ------------- | ------------------------------ | ---------------------------------------------------------------------------- |
| Left or right | A diagonal cut from that side. | A heavy cut that throws an arc of energy 15 m ahead and knocks the foe down. |
| Forward       | A thrust.                      | A lunge, which spends the dash.                                              |
| None or back  | A downward slash.              | A leap and a blow before landing.                                            |

- Hold the button for at least a quarter of a second to charge the cut: slower, wider, 2 health harder and half a metre longer.
- Two cuts that meet face to face lock the blades. Click fast: the first 8 clicks ahead throws the other back for 3 health. Hold a side or back key for 0.4 s to step out.

Ctrl is not used, since Ctrl+W closes the tab.

Keys are read by their position (`KeyboardEvent.code`), so on an AZERTY keyboard WASD is ZQSD with nothing to set.

---

## How a game plays

By default, two teams play capture the flag with parkour moves, and you stop a carrier with a tackle or a weapon.

### Game modes

The title page offers capture the flag, survival, deathmatch, tactics and, on Landfall, the landing. The other modes come from a room's rules (`Rules.mode`) and are played in the conquest.

| Mode                                | Goal                                                                                          | A match ends                                                                                                                                |
| ----------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Capture the flag** (`ctf`)        | Bring the enemy flag to your base while yours is there.                                       | At 3 captures or after 8 minutes.                                                                                                           |
| **Survival** (`survival`)           | The humans hold out together against waves of xeno bots.                                      | After 5 minutes, or when the humans are overrun.                                                                                            |
| **Deathmatch** (`deathmatch`)       | Everyone for himself, the most frags.                                                         | At 20 frags or after 8 minutes.                                                                                                             |
| **The landing** (`assault`)         | Land from the sea, take a bunker, then the summit.                                            | After two rounds of 6 minutes, sides swapped: the faster to the summit wins. In the conquest, one round of 5 minutes: the summit or defeat. |
| **Tactics** (`tactics`)             | Command squads against the computer or another player, hold most of three control points.     | When one side has held most of them for 4 minutes in all or is wiped out, or when time runs out.                                            |
| **King of the hill** (`zone`)       | Hold the zone in the middle of the map alone.                                                 | At 90 seconds held or after 5 minutes.                                                                                                      |
| **Assassination** (`assassination`) | Red hunts the blue officer, drawn in gold, who has half as much health again as his class.    | When he is down twice (red wins) or after 4 minutes (blue wins).                                                                            |
| **Escort** (`escort`)               | Red walks its VIP to blue's flag stand. He moves only with a red player within 6 m.           | When he arrives (red wins), is down three times or after 5 minutes (blue wins).                                                             |
| **The Dictator** (`boss`)           | Beat him in his palace: three waves of guards, then his saber, his storm and his stone shell. | When he falls or after 10 minutes.                                                                                                          |

**Capture the flag**

- Touch the enemy flag to take it. Touch your own dropped flag to send it home; left alone, it goes home after 10 seconds.
- A carrier who falls, leaves or is tackled drops the flag. After a tackle nobody can send it home for 2 seconds, but the carrier's teammates can grab it.
- A joiner goes to the smaller team, up to 16 players in all.
- The result shows for 10 seconds, then the next match starts on the map the host picked.

**Survival** ([`docs/SURVIVAL.md`](docs/SURVIVAL.md))

- Each wave brings one more xeno per human than the last, and the bots' skill goes up a level.
- A human who goes down is back after 8 seconds. Humans may not play the xeno.
- A fallen xeno leaves a pool of acid that burns until the next wave. Killed at close range, it splashes the humans around it.

**Deathmatch**

- Every player has his own colour, on his armour, his name and the ranking.
- You start with a loaded pistol as the marine or the astronaut; the other weapons are on the racks.
- A player put down comes back far from his enemies and out of their sight. A tie at the top is a draw.

**The landing** ([`docs/ASSAULT.md`](docs/ASSAULT.md))

- The attackers land from barges every 10 seconds and cross a beach under shell fire. Holding a bunker alone for 15 seconds takes it, opens the summit and moves their landing point up.
- Holding the summit for 20 seconds wins the round.
- The defenders man the bunkers' laser machine guns. A fallen bunker's gun turns on the hill.

**Tactics** ([`src/shared/tactics/`](src/shared/tactics/tactics.ts))

- Spend a budget on one to four squads, then order them from above to the relay, the generator and the landing pad.
- Tab drops you into your hero's eyes, and Tab again brings you back above.

### The conquest

The demo's solo campaign: pick a faction (Terran with the marine, Hyōkō with the ninja, Krigare with the Hunter) and take a planet of 12 territories in 4 regions, one match at a time.

- **Territories**: each sets its mode and keeps up to three stars. A capital plays the hand-made map and has a champion; the others play generated variants.
- **Rivals**: they may counter-attack, and the foe that downed you most may come back as a nemesis.
- **Region bonuses**: a region held whole gives an armour point, health, a shorter count down or an escort.
- **Ranks**: frags, flags, stars and wins earn XP, through ten ranks from Recruit to General. A rank unlocks weapons and health, and you spawn with all you have unlocked: there are no racks.
- **Armour**: a helmet at rank 2, a chest plate at 5, shoulder plates at 9.
- **The offensive**: some battles are played as tactics, with squads of your own faction, on an open generated map.
- **The ending**: taking every territory opens the Dictator's palace ([`docs/PALACE.md`](docs/PALACE.md)).

### Maps

**Highline** ([`docs/PLAN.md`](docs/PLAN.md)): city rooftops, 94 by 240 m, the blue half mirroring the red one. Each team holds a tower, and three routes meet at the plaza in the middle:

| Route                  | What it asks for                                               | Time by sprint |
| ---------------------- | -------------------------------------------------------------- | -------------- |
| **The Spine** (west)   | A dash or a double jump, a wall-run, a beam over the plaza.    | About 25 s     |
| **Midtown** (centre)   | Short gaps and ledges to grab.                                 | About 36 s     |
| **The Lowline** (east) | Stairs, short gaps and a sign to slide under. No special move. | About 39 s     |

A miss costs time: ledges lead back up, and only a fall into the street puts you back at your tower.

**Tranquility** ([`docs/MOON.md`](docs/MOON.md)): a moon base in a crater of 600 by 720 m, with an arena of 160 by 280 m in the middle.

- Gravity is half the Earth's, so jumps go twice as high and twice as long.
- A rille cuts the arena in two: cross it by the bridge, a long jump or the stepping stones.
- Each base can be walked into, with a domed hall, a mezzanine, two modules and automatic doors.
- Two rovers a base carry a driver and a passenger. They have twin lasers, drift on the handbrake, jump off the ramps and run enemies over.
- Two combat ships a base, with lasers and missiles, climb out of the crater to fight in orbit.
- A rover or a ship has 10 hit points, then blows up with its crew.

**Landfall** ([`docs/BEACH.md`](docs/BEACH.md)): a beach of 110 by 250 m between a lagoon and a palm forest, cut in two by a crashed ship.

- The wreck is the parkour: go over its decks and wings, along the sand or through the water.
- You can swim, dive and climb out onto the islets.
- Each camp has an armoured buggy, and the forest hides a bunker.

**Seraphfall** ([`docs/SERAPH.md`](docs/SERAPH.md)): the parkour map, a giant angel held in mid-fall by seven chains, 80 by 200 m.

- Each team camps on a wing tip, and falling into Hell below puts you down.
- Three routes cross the body: the Halo over the back, the Ribs through the ribcage, the Chains under it.
- Each passage links several moves, such as zigzag wall-kicks or a slide into a double jump.

**The strike**, a side mission on Tranquility and Landfall:

1. Reach the console and press E. It is in the orbital station on Tranquility, by ship, and in the forest bunker on Landfall, on foot.
2. The other team has 60 seconds to cancel it at the same console.
3. If nobody does, their whole team goes down and is back after 15 seconds. The mission recharges for 90 seconds.

### Classes

| Class         | What sets it apart                                                 | Where                        |
| ------------- | ------------------------------------------------------------------ | ---------------------------- |
| **Marine**    | The guns, the laser sabre with its shield, and the flak shotgun.   | Every map but Tranquility    |
| **Ninja**     | Faster, with a parry. Spawns with a katana.                        | Every map but Tranquility    |
| **Astronaut** | The marine's counterpart on the moon.                              | Tranquility                  |
| **Xeno**      | Runs on all fours, walks on walls, fights with its claws and tail. | Every map (bots in survival) |
| **Hunter**    | Spawns with wrist blades and has a thermal vision.                 | Every map                    |

The character screen (`cast`) also picks a body, a skin and a haircut ([`docs/CHARACTERS.md`](docs/CHARACTERS.md), [`docs/HUNTER.md`](docs/HUNTER.md)).

### Weapons

In capture the flag you spawn without a gun. Weapons wait on racks in your team's armoury, on a plinth past your flag, with the flak shotgun on the third route. Each class takes its own weapons from the same racks. Full rules in [`docs/WEAPON.md`](docs/WEAPON.md).

| Marine and astronaut | How it fires                                                                                                                            | Ammo                            |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| **Plasma gun**       | Click for a ball (1 health), or hold for one second to charge a shot that puts any enemy down.                                          | 60 shots, 15 a battery          |
| **Laser sabre**      | Cuts for 2 to 4 health and makes the foe stumble. Its shield sends back a shot now and then, and stops them held up.                    | None                            |
| **Rail gun**         | A bolt of lightning up to 30 m, from 3 to 10 health a second the longer it holds. Its shock ring slows and hurts. Overheats after 2 s.  | 8 s of lightning in three cells |
| **Laser rifle**      | 20 balls a second up to 60 m, 1 health every two hits.                                                                                  | 240 rounds, 60 a cell           |
| **Flak shotgun**     | Eight shards that bounce off walls, or both barrels at once: 14 pellets that put a full-health player down at close range. Marine only. | 24 shells, 2 at a time          |
| **Rocket launcher**  | One rocket, or hold to load up to 6. Also throws bouncing grenades.                                                                     | See the doc                     |

- **Ninja**: a bow with a sniper zoom, shuriken, explosive and smoke bombs, and a kusarigama that reaps enemies around him, hooks one from afar or pulls him to a wall.
- **Hunter**: a pistol, a harpoon, a shoulder cannon, a returning disc and a wrist laser.
- **Xeno**: claws and a tail only.

### Health and packs

- You have 5 health points. There is no friendly fire and no regeneration.
- At 0 you lie down for 2 seconds, drop the flag, lose every weapon and come back at a team spawn.
- A health pack gives 2 points, an ammo pack 20 shots, a rail cell a third of the rail gun's charge. Packs are back after 20 seconds, ammo after 10.
- Two power-ups on every map: double damage for 20 seconds, and a super armour that fills the armour to 8.

### Moves, looks and sound

- **Moves**: sprint, dash, double jump, ledge climb, wall-run and slide, all with momentum. Yours show at once and are corrected to the host's state.
- **Looks**: Options picks the render, the anti-aliasing (FXAA by default, MSAA or SMAA), the size of the art pixels and the level of detail (the marks shots leave on the world). Pixel art is the default, and P switches to Classic at full resolution.
- **Sound**: effects are synthesised and placed left or right, over 8-bit style music. Sound starts with the click that locks the pointer.
- **Announcer**: a calm voice calls the match, the flags, the captures and the takedown runs. Its 16 lines load after the first click (41 KB in Opus, 74 KB in MP3).

---

## Features

**Play**

- [x] Multiplayer over WebSocket, or between tabs of one browser with no server
- [x] Nine game modes, from capture the flag to the Dictator's fight
- [x] A solo conquest: 12 territories, three factions, ranks, armour, story scenes and real-time tactics battles
- [x] Four maps, plus the Dictator's palace and generated variants
- [x] Five classes, each with its own body, kit and weapons, and a character screen
- [x] Bots that run the routes, carry the flag, fight, and climb walls as xenos (`BOTS`, `BOT_SKILL`)
- [x] Rovers, buggies and ships to drive, and a sea to swim

**Feel**

- [x] Parkour moves predicted exactly, and your own body in first person
- [x] Melee specials and saber locks, reloads animated by hand, ragdolls and cut limbs
- [x] A pixel face over the health that shows wounds, glances, rage and the flag, in the spirit of DOOM's
- [x] Synthesised effects in stereo, music for each map and a spoken announcer

**Engine**

- [x] A pixel-art render with a painted palette, ambient occlusion and ink lines, and a classic one with bloom, tone mapping and film grain
- [x] Procedural materials with bump mapping, a sky with a blooming sun, and shadows that follow you
- [x] Players skinned on a rig, with planted feet and every parkour move
- [x] Client-side prediction, interpolation and lag compensation, resolved by the host
- [x] Shadow DOM, zero runtime dependencies, size-gated in CI

---

## How it works

- **The host is authoritative**: the Node server, or the host tab in local mode. It runs the players on the map.
- **Inputs, not positions**: each client sends one 12-byte input per step at 60 Hz: its keys, its view angles and the moment it sees the others at. It predicts its own player and replays what the host has not acknowledged yet.
- **Responsive local movement**: between steps, the view previews the next one. The preview never sends an input or changes the predicted state.
- **Snapshots** go out at 30 Hz in a compact binary format: the players, the match, the flags, the packs and the plasma balls in flight.
- **The others** are drawn 100 ms in the past, interpolated between snapshots.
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

The demo reads `?name=`, `?mode=local|server` and `?url=` from its URL, which makes testing several players in several tabs quick. It looks for its game server in this order:

1. `?server=ws://host:8787` in the link.
2. The address typed under Advanced.
3. `VITE_SERVER`, set when the demo is built (`VITE_SERVER=wss://play.example.com npm run build:demo`).
4. Port 8787 of the host that serves the page.

Pull requests need one release label (`release:major`, `release:minor`, `release:patch` or `release:skip`). Merging one into `master` publishes the matching npm release. See [`.github/CI.md`](.github/CI.md).

---

## License

[Apache-2.0](LICENSE)

The announcer's voice is generated with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), voice `af_heart`.
