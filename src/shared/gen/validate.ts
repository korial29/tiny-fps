// What a generated capture-the-flag map must get right before it is played (gen/): every spawn
// stands on a top with room for a body, and the bots' mesh (nav/) takes each spawn to the other
// team's flag and that flag home. A draw that fails gives way to the next seed. No DOM, no Node API.
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { navOf } from '../nav/build';
import { locate } from '../nav/locate';
import { ground } from '../relief';
import type { Nav } from '../nav/types';
import { build } from '../world';
import type { World, WorldDef } from '../world';

type Vec3 = [number, number, number];

/** The rectangles reached from rectangle `s` (the mesh's portals and links, one way each). */
const reach = (nav: Nav, s: number): Uint8Array => {
  const seen = new Uint8Array(nav.polys.length);
  const todo = [s];
  seen[s] = 1;
  while (todo.length) {
    for (const { to } of nav.out[todo.pop()!]) {
      if (!seen[to]) {
        seen[to] = 1;
        todo.push(to);
      }
    }
  }
  return seen;
};

/** Whether a body stands at `p`: a top at its feet, or the relief's ground, and nothing in its height. */
const stands = (def: WorldDef, w: World, [x, y, z]: Vec3): boolean =>
  (def.brushes.some(
    b => b.max[1] === y && b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2],
  ) ||
    (!!def.relief && Math.abs(ground(w, x, z) - y) < 1e-4)) &&
  !def.brushes.some(
    b =>
      b.min[0] < x + PLAYER_R &&
      b.max[0] > x - PLAYER_R &&
      b.min[2] < z + PLAYER_R &&
      b.max[2] > z - PLAYER_R &&
      b.min[1] < y + PLAYER_H &&
      b.max[1] > y + 1e-6,
  );

/**
 * What is wrong with a generated map, one line each; nothing when it is fit to play. `w` is its
 * world when already built (its mesh is then built once for the room too).
 */
export const faults = (def: WorldDef, w: World = build(def)): string[] => {
  const out: string[] = [];
  const nav = navOf(w);
  const at = (p: Vec3) => locate(nav, w, p)[0];
  for (const [t, team] of def.teams.entries()) {
    const other = def.teams[1 - t];
    const own = at(team.base);
    const flag = at(other.base);
    if (own < 0 || flag < 0) {
      out.push(`team ${t}: a flag base off the mesh`);
      continue;
    }
    if (!reach(nav, flag)[own]) {
      out.push(`team ${t}: no way home from the other flag`);
    }
    for (const [n, [x, y, z]] of team.spawns.entries()) {
      if (!stands(def, w, [x, y, z])) {
        out.push(`team ${t}, spawn ${n}: no room to stand`);
      }
      const s = at([x, y, z]);
      if (s < 0 || !reach(nav, s)[flag]) {
        out.push(`team ${t}, spawn ${n}: no way to the other flag`);
      }
    }
  }
  return out;
};
