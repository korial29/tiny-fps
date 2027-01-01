// Fails when code meant for a lazy chunk is pulled back into an entry. A chunk's root is a file
// some `import()` loads on demand (classes/classes.ts, the maps' scenery, ...). Two rules:
// - no entry reaches the root through a run-time import (an `import type` is fine: kit.ts types
//   `kit` from classes.ts that way);
// - no entry reaches a file the root imports at run time: that file would leave the chunk for the
//   entry, and the code under it with it. A file the root shares with the entry on purpose (a hub,
//   a constant the simulation uses too) is listed in SHARED with its reason.
// The size budgets (size.mjs) catch the bytes after a build; this names the import to undo, before.
import { join, relative } from 'node:path';
import { SRC, readGraph } from './graph.mjs';

// What the browser libraries start from (vite.config.ts): the client and the same-browser host.
const ENTRIES = ['client/index.ts', 'local/index.ts'];

// The run-time imports a chunk's root shares with the entry on purpose, by root (paths from src/).
const SHARED = {
  'client/classes/classes.ts': [
    // inv(), which the gait in the entry uses too: handed to survival's chunk (`kit.poses`).
    'client/body/constants.ts',
  ],
  'client/landfall/landfall.ts': [
    // The kit's hub, and the detail tiles the ground's shader (render/ground.ts) draws on every map.
    'client/mesh.ts',
    'client/render/detail/tiles.ts',
    // The foliage's draw layers, which the renderer's shader pieces (render/shader/pieces.ts) read,
    // and Landfall's numbers, which its registration (landfall/scenery.ts) reads before the chunk.
    'client/foliage/layers.ts',
    'client/landfall/constants.ts',
  ],
  // The Jarl's den: its places, which his room and the bots in the entry play on, the beach's ground and
  // rocks, the roles and the maths they are built with. No drawing.
  'client/den/index.ts': [
    'shared/beach.ts',
    'shared/den/data.ts',
    'shared/kit.ts',
    'shared/maths/hash.ts',
    'shared/moon.ts',
  ],
  // The Dreadnought's yard: its places, which its room and the bots in the entry play on. No drawing.
  'client/yard/index.ts': ['shared/yard/data.ts'],
  // Kazehime's nave: the classes' numbers, whose emblem its banners show (kit.ts ROLE). No drawing.
  'client/altar/index.ts': ['shared/kit.ts'],
  // The open Seraphfall's scenery: the sides' tint (TEAM_TINT), a constant of the map's hub, which
  // the entry's maps read too.
  'client/seraph/open/sanctuary.ts': ['shared/map.ts'],
  // The open Tranquility's, the same, and the palette its ground's tint is packed in (tints()).
  'client/moonscape/open/outpost.ts': ['shared/map.ts', 'shared/world.ts'],
  // The open Landfall's, the same as Tranquility's; the hand-made map's depth (ZED), which its room
  // reads too; and the kit's hub and the foliage's draw layers, as the hand-made map's root above.
  'client/landfall/open/clearing.ts': [
    'shared/beach.ts',
    'shared/map.ts',
    'shared/world.ts',
    'client/mesh.ts',
    'client/foliage/layers.ts',
  ],
  // Auto's measure: the settings it picks (the Display options), what it keeps and its numbers, which the
  // entry reads to draw them; the kit, the physics' spawn and the map's roles it places its views with. No timing.
  'client/auto/index.ts': [
    'client/options/pixel.ts',
    'client/auto/data.ts',
    'client/auto/state.ts',
  ],
  // The caves' evacuation ships: the kit's hub, the roles they are chosen by, and the numbers of the tactics'
  // dropship, whose place on the ground they share. No drawing.
  'client/caves/ship/index.ts': ['client/mesh.ts', 'shared/kit.ts', 'shared/twice.ts'],
  // Each faction's ship, loaded by that hub for his faction alone: the roles, and the teams' colours (the Terrans' paint).
  'client/caves/ship/terran-ship.ts': ['shared/kit.ts', 'client/flag/flag.ts'],
  'client/caves/ship/krigare-ship.ts': ['shared/kit.ts'],
  'client/caves/ship/hyoko-ship.ts': ['shared/kit.ts'],
  // The rank panel (character screen) and the XP summary (end screen): the profile's data, its
  // standing() and the insignia are the live bar's and the name tags' too (the user, 2026-12-16).
  'client/profile/panel.ts': [
    'client/profile/data.ts',
    'client/profile/insignia.ts',
    'client/profile/store.ts',
    // The rank table, which the join and the kits read in the entry.
    'shared/rank/data.ts',
  ],
  // The live bar: the same shared pieces, and the rank's data and the run's Gain type.
  'client/profile/hud.ts': [
    'client/profile/data.ts',
    'client/profile/insignia.ts',
    'client/profile/store.ts',
    'shared/rank/data.ts',
  ],
  'client/profile/summary.ts': [
    'client/profile/data.ts',
    'client/profile/insignia.ts',
    'shared/rank/data.ts',
  ],
  // The character screen's armour paper doll (the user, 2026-12-19): the rank table and its
  // ladder, which the join reads in the entry; the pictures' framing (render/shots.ts), which the
  // renderer draws with; the profile's words, which the live bar's code in the entry reads.
  'client/hud/inventory/slots.ts': [
    'shared/rank/data.ts',
    'shared/rank/ladder.ts',
    'client/render/shots.ts',
    'client/profile/data.ts',
  ],
  // Who crosses with the landing's leader: the barges' clock and places, which the host's room and the predictor read;
  // the mix's decibels. No drawing.
  'client/assault/leader/crew.ts': [
    'shared/assault/index.ts',
    'shared/assault/barge.ts',
    'shared/assault/lanes.ts',
    'shared/constants/core.ts',
    'client/sfx/audio.ts',
  ],
  // The leader himself: the rig, the vertices, the piece store's maths and the warm-up's steps, which every body is drawn and built
  // with; the classes' and the weapons' kits, empty until their own chunks are in; the physics' body at rest.
  'client/assault/leader/figure.ts': [
    'shared/constants/core.ts',
    'shared/physics.ts',
    'client/classes/kit.ts',
    'client/render/shots.ts',
    'client/render/late/asked.ts',
    'client/rig.ts',
    'client/shape/ease.ts',
    'client/shape/slices.ts',
    'client/shape/vec.ts',
    'client/verts.ts',
    'client/weapons/kit.ts',
  ],
  // An uprising's relays and gate: the textures' list, the relays' number, which the room and the predictor read
  // in the entry, and the piece store the renderer draws the map's own parts from.
  'client/uprising/relays.ts': [
    'shared/types.ts',
    'shared/uprising/data.ts',
    'client/render/store.ts',
  ],
  // The landing's bunker guns (issue #961): the guns' numbers and their list (gun.ts) and the snapshot's types, which the
  // host's room and the predictor read in the entry; the kit's hub (mesh.ts) and its glow
  // (flag/flag.ts), which the renderer draws with; the prompt's time (hud/text.ts OUT_HINT), which
  // the rovers' prompt reads; the piece store and the quaternion maths, which the renderer draws
  // the rigid parts with (render/store.ts, shape/vec.ts), the model's parts being stored there.
  'client/assault/gunpost.ts': [
    'shared/assault/gun.ts',
    'client/render/store.ts',
    'client/shape/vec.ts',
    'shared/assault/data.ts',
    'shared/types.ts',
    'client/mesh.ts',
    'client/flag/flag.ts',
    'client/hud/text.ts',
  ],
  // The landing's shell fire (issue #964): the shells' numbers, which the host's room reads in the
  // entry; the kit's hub and its glow, as the guns'; the rocket's fireball kept off the faces
  // (combat/rocket.ts clear()), which the balls' code in the entry uses; the sound ids.
  'client/assault/shells/index.ts': [
    'shared/assault/data.ts',
    'client/combat/rocket.ts',
    'client/flag/flag.ts',
    'client/mesh.ts',
    'client/sfx/sounds.ts',
  ],
  // The landing barges heard (the user, 2026-12-22): the hull's numbers (OFF), which the host's room
  // and the predictor read in the entry; the sound ids.
  'client/assault/barge/wake.ts': ['shared/assault/hull.ts', 'client/sfx/sounds.ts'],
  // The night infiltration heard (the user, 2026-12-28): the guards' states and the silent kill's rule,
  // which the HUD and the host's room read in the entry, the locks' lengths, the fade by distance the
  // sound's own mix uses, the sound ids; how far a blow on a weak spot is heard, the room's rule.
  'client/sfx/night/index.ts': [
    'shared/constants/health.ts',
    'shared/infiltration/silent.ts',
    'shared/infiltration/types.ts',
    'shared/weak/data.ts',
    'client/sfx/presence/index.ts',
    'client/sfx/sounds.ts',
  ],
  // The landing's leader (the user, 2026-12-31): the classes' numbers, by which his faction is told.
  'client/voice/leader/chief.ts': ['shared/kit.ts'],
  // The storm over the landing heard (the user, 2026-12-31): the beach's frame, which the map in the entry is laid by, and the
  // ray up to a roof (world.ts), which the predictor shoots with; the kit's clamp; the noise, the loops' seam, the rate and the
  // level that the entry's own sounds are made with, the mix's decibels, and the sound ids.
  'client/sfx/storm/index.ts': [
    'shared/beachhead/frame.ts',
    'shared/world.ts',
    'shared/maths/clamp.ts',
    'client/sfx/audio.ts',
    'client/sfx/music.ts',
    'client/sfx/sounds.ts',
  ],
  // The Dictator's palace's scenery: the world's build() and the renderer's palette(), which every
  // map's drawing runs in the entry, and the palace's tints (shared/palace/layout.ts), which its
  // brushes in the entry's map list are painted with.
  'client/palace/palace.ts': [
    'shared/world.ts',
    'client/render/level.ts',
    'shared/palace/layout.ts',
  ],
  // The night fort's scenery: the same two.
  'client/fort/fort.ts': ['shared/world.ts', 'client/render/level.ts'],
  // The insurgent city's: the same two, and its numbers, which its brushes in the entry's map list read.
  // And the textures' list, for the cords of the market's bulbs.
  'client/revolt/revolt.ts': [
    'shared/types.ts',
    'shared/world.ts',
    'client/render/level.ts',
    'shared/revolt/data.ts',
  ],
  // The caves' scenery: the same two, and the players' types' constants.
  'client/caves/caves.ts': ['shared/world.ts', 'shared/types.ts', 'client/render/level.ts'],
  // The marks of shots: the task slicer (drive()) their index is built with, which the entry's own
  // load runs on.
  'client/marks/index.ts': ['client/render/tasks.ts'],
  // The sun's light in the air: the program linker and the full-screen triangle's vertex shader, which
  // the renderer's own passes in the entry use (the pixel and anti-aliasing chunks' passes too).
  'client/shafts/index.ts': ['client/render/program.ts', 'client/render/shader.ts'],
  'client/render/pixel/pixel.ts': [
    // PIXEL, the programs' flag the pixel mode turns on (Programs.flag), beside the renderer's own.
    'client/render/programs.ts',
    // The Options tab's grain (pixelSize()), which the entry reads too: the pictures draw at it
    // (the user, 2026-12-20).
    'client/options/pixel.ts',
  ],
};

const { graph, lazy } = readGraph();
const path = file => relative(SRC, file);

// The files each entry reaches at run time, each with the file that first imported it.
const from = new Map();
const queue = ENTRIES.map(e => join(SRC, e));
for (const e of queue) {
  from.set(e, undefined);
}
for (const file of queue) {
  for (const dep of graph.get(file)) {
    if (!from.has(dep)) {
      from.set(dep, file);
      queue.push(dep);
    }
  }
}
const chain = file => {
  const links = [];
  for (let f = file; f; f = from.get(f)) {
    links.unshift(path(f));
  }
  return links.join('\n    -> ');
};

const fails = [];
for (const [root, loaders] of lazy) {
  const name = path(root);
  const shared = new Set(SHARED[name] ?? []);
  if (from.has(root)) {
    fails.push(
      `${name}, loaded by import() in ${loaders.map(path).join(', ')}, is in the entry:\n    ${chain(root)}`,
    );
    continue;
  }
  for (const dep of graph.get(root)) {
    if (from.has(dep) && !shared.has(path(dep))) {
      fails.push(`${path(dep)}, imported by the lazy ${name}, is in the entry:\n    ${chain(dep)}`);
    }
  }
  for (const s of shared) {
    const dep = join(SRC, s);
    if (!graph.get(root).has(dep) || !from.has(dep)) {
      fails.push(
        `SHARED lists ${s} for ${name}, which no longer shares it with the entry: drop it`,
      );
    }
  }
}
for (const name of Object.keys(SHARED)) {
  if (![...lazy.keys()].some(root => path(root) === name)) {
    fails.push(`SHARED lists ${name}, which no import() loads: drop it`);
  }
}

for (const fail of fails) {
  console.log(`FAIL ${fail}`);
}
if (fails.length) {
  process.exit(1);
}
console.log(`ok: ${lazy.size} lazy chunks stay out of the entries`);
