// The evacuation ship's landing as the rules have it (docs/CAVES.md, The way out; the user, 2026-12-29: it lands once
// the Dictator's guards are beaten), by the ticks since then (CavesWire.came): when he may board, and the wind of its rotors, which
// lets nobody under it before its ramp is down. How it is drawn is client/caves/ship/arrival.ts.
import { TICK_HZ } from '../constants/core';
import { f32, len } from '../physics/maths';
import type { PlayerState } from '../types';
import { setSolid } from '../world';
import type { World } from '../world';
import { LAND, WASH } from './data';
import { beaten } from './state';
import type { CavesState } from './state';

/** Some of a world's brushes, and whether they are in its grid. */
interface Part {
  all: number[];
  solid: boolean;
}
/** Which are the ship's (Brush.lands) and the rockfall's (Brush.falls): as built, the first are in the grid, the others not. */
const parts = new WeakMap<World, Record<'ship' | 'rock', Part>>();

const turn = (w: World, part: Part, solid: boolean): void => {
  if (part.solid !== solid) {
    part.solid = solid;
    part.all.forEach(i => setSolid(w, i, solid));
  }
};

/**
 * The ship's boxes stop bodies and shots from its touch-down on: before it, its place is the clearing's air. The rock behind him
 * does once it has come down (rockfall.ts).
 */
export const settle = (w: World): void => {
  const s = w.caves;
  if (!s) {
    return;
  }
  let own = parts.get(w);
  if (!own) {
    const of = (k: 'lands' | 'falls') => w.def.brushes.flatMap((b, i) => (b[k] ? [i] : []));
    own = { ship: { all: of('lands'), solid: true }, rock: { all: of('falls'), solid: false } };
    parts.set(w, own);
  }
  turn(w, own.ship, s.came >= LAND.TOUCH);
  turn(w, own.rock, s.fell);
};

/** One tick more since the call and the last guard's fall, after his steps: the host's, and his page's after each of his. */
export const comes = (w: World): void => {
  const s = w.caves;
  if (s?.called && s.came < LAND.LONG && beaten(s)) {
    s.came++;
  }
  settle(w);
};

/** Whether it stands with its ramp down. */
export const open = (s: CavesState): boolean => s.came >= LAND.OPEN;

/**
 * The wind it blows out from under it until its ramp is down, on a step of `p` begun at (x, z): the nearer, the slower he
 * comes in, and never nearer than WASH.R, whatever he runs, leaps or swings with. It throws nobody out, so nobody into a wall.
 */
export const buffet = (p: PlayerState, s: CavesState | undefined, x: number, z: number): void => {
  if (!s?.came || p.down || open(s)) {
    return;
  }
  const [ox, , oz] = s.def.ship.at;
  const was = len(x - ox, z - oz);
  const r = was - (Math.max(0, was - WASH.R) * WASH.K) / TICK_HZ;
  const [dx, dz] = [p.x - ox, p.z - oz];
  const d = len(dx, dz);
  if (d >= r || d < 1e-6) {
    return;
  }
  const [nx, nz] = [dx / d, dz / d];
  [p.x, p.z] = [f32(ox + nx * r), f32(oz + nz * r)];
  // What is left of his speed inward is what he came in by.
  const over = p.vx * nx + p.vz * nz + (was - r) * TICK_HZ;
  if (over < 0) {
    [p.vx, p.vz] = [f32(p.vx - over * nx), f32(p.vz - over * nz)];
  }
};
