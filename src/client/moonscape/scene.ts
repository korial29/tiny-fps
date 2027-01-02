import { craterOf } from '../../shared/moon';
import { Z } from './constants';
import { TEX } from '../../shared/types';
import { tints } from '../../shared/world';
import type { WorldDef } from '../../shared/world';
import { STRIDE, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { mirrorZ } from '../shape/mirror';
import { pebbles } from './pebbles';
import { base } from './props';
import { ranges } from './ranges';
import { rift } from './rift';
import { crag, pillar } from './rocks';
import { craters } from './craters';
import { crests, dressing, rims } from './rims';
import { ravine, sites, soil, terrain } from './terrain';

/** The moon's scenery vertices, in the renderer's format. */
export const moonscape = (def: WorldDef): number[] => {
  const g = moonscaping(def);
  let n = g.next();
  while (!n.done) {
    n = g.next();
  }
  return n.value;
};

/** moonscape(), pausing (yield) between its parts: a few tens of milliseconds each (tasks.ts drive()). */
export function* moonscaping(def: WorldDef): Generator<undefined, number[], undefined> {
  const c = craterOf(def);
  const red: number[] = [];
  base(red);
  if (def.relief) {
    ravine(red, def);
  }
  // Red's boulders, after the rille (whose facets take their tone from where they fall in the list). shared/moon.ts collides with them.
  const at = def.relief?.at ?? (() => 0);
  c.crags.forEach(k => crag(red, k, at));
  const o = red.concat(mirrorZ(red, Z));
  yield;
  if (def.relief) {
    pebbles(o, def);
  }
  // The stone on the centre line is its own twin.
  for (const [x0, z0, x1, z1, y] of c.pillars) {
    if (z0 < 140 && z1 > 140) {
      pillar(o, x0, z0, x1, z1, y, 401);
    }
  }
  // The spires with the power-ups, in the middle of the rille, each its own twin.
  c.spires.forEach(([x0, z0, x1, z1, y], i) => pillar(o, x0, z0, x1, z1, y, 402 + i));
  craters(o, def);
  yield;
  if (def.relief) {
    rift(o, def);
    yield;
    const large = crests(def);
    const vert = soil(def, dressing(large));
    rims(o, def, large, vert);
    yield;
    terrain(o, def, vert);
    yield;
    sites(o, def);
  }
  ranges(o, unit(def.sun.dir as Vec3));
  if (c.regolith) {
    // A generated map's regolith tint (Crater.regolith) on the ground: its light packed with the
    // tint's index in the shader's palette, 2 * index + light (render/level.ts). Not on the rocks,
    // whose basalt is dark already: tinted too, a dark palette drew them black.
    const k = tints(def).findIndex(t => `${t}` === `${c.regolith}`);
    for (let i = 0; k > 0 && i < o.length; i += STRIDE) {
      if (o[i + 8] === TEX.STONE && o[i + 9] < 2) {
        o[i + 9] += 2 * k;
      }
    }
  }
  return o;
}
