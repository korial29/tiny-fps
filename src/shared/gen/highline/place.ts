// What stands on a generated Highline half's roofs (plan.ts): the tower's spawns, flag and racks,
// the routes' racks and packs, and the cover crates, each on a free spot of its roof.
// No DOM, no Node API.
import { box, pad, row } from '../../highline/brushes';
import { RED } from '../../highline/constants';
import { TEX } from '../../types';
import type { Brush, Spawn } from '../../world';
import type { Draw } from '../random';
import { overlaps } from './connect';
import { CLEAR, CRATE_H, CRATE_SIDE, CRATES, INSET, SPOT, TRIES, TRIM, TRIM_H } from './data';
import type { Block, Plan, Vec3 } from './types';

/** Metres from the tower's back to its spawns' rows and its flag, and from the flag to its two racks. */
const BACK_ROW = 4;
const FRONT_ROW = 9;
const FLAG = 16;
const RACKS = 7;
/** The flag's ring and pole kept clear, metres each way. */
const RING = 3;

/** Red's things on its half: the team's places and the packs. */
export interface Placed {
  base: Vec3;
  spawns: Spawn[];
  rack: Vec3;
  blade: Vec3;
  rail: Vec3;
  rifle: Vec3;
  flak: Vec3;
  rocket: Vec3;
  packs: Vec3[];
  ammo: Vec3[];
  cells: Vec3[];
  /** On the centre line: a pack, an ammo pack, a rail cell and an armour, each its own twin. */
  line: { packs: Vec3[]; ammo: Vec3[]; cells: Vec3[]; vests: Vec3[] };
  /** The tower's trims and the crates of the half; the plaza's crates, written with their twins. */
  brushes: Brush[];
  plaza: Brush[];
}

/** A free spot on the roof of `b`, kept from then on (SPOT each way); none when there is no room. */
const spot = (d: Draw, b: Block): Vec3 | undefined => {
  const [x0, z0, x1, z1] = b.q;
  for (let k = 0; k < TRIES; k++) {
    const [x, z] = [d.step([x0 + INSET, x1 - INSET]), d.step([z0 + INSET, z1 - INSET])];
    const q: [number, number, number, number] = [x - SPOT, z - SPOT, x + SPOT, z + SPOT];
    if (!b.kept.some(r => overlaps(r, q))) {
      b.kept.push(q);
      return [x, b.h, z];
    }
  }
  return undefined;
};

/** A cover crate on the roof of `b`, kept CLEAR round; none when there is no room. */
const crate = (d: Draw, b: Block): Brush | undefined => {
  const [x0, z0, x1, z1] = b.q;
  const [w, l, h] = [d.step(CRATE_SIDE), d.step(CRATE_SIDE), d.step(CRATE_H, 0.1)];
  for (let k = 0; k < TRIES; k++) {
    const [x, z] = [d.step([x0 + INSET, x1 - INSET - w]), d.step([z0 + INSET, z1 - INSET - l])];
    const q: [number, number, number, number] = [
      x - CLEAR,
      z - CLEAR,
      x + w + CLEAR,
      z + l + CLEAR,
    ];
    if (!b.kept.some(r => overlaps(r, q))) {
      b.kept.push(q);
      return box([x, b.h, z], [x + w, b.h + h, z + l], TEX.STEEL);
    }
  }
  return undefined;
};

/** The tower's team trims round its deck, as Highline's tower's. */
const trims = ({ q: [x0, z0, x1, z1], h }: Block): Brush[] => [
  pad(x0, h, z0, x1, h + TRIM_H, z0 + TRIM, RED),
  pad(x0, h, z1 - TRIM, x1, h + TRIM_H, z1, RED),
  pad(x0, h, z0 + TRIM, x0 + TRIM, h + TRIM_H, z1 - TRIM, RED),
  pad(x1 - TRIM, h, z0 + TRIM, x1, h + TRIM_H, z1 - TRIM, RED),
];

/** Everything placed on red's half, after the crossings kept their lanes; none when something finds no room. */
export const place = (d: Draw, p: Plan): Placed | undefined => {
  const { blocks, zed } = p;
  const tower = blocks[0];
  const plaza = blocks[p.plaza];
  const cells = blocks.filter(b => b.kind === 'cell');
  const [x0, , x1, z1] = tower.q;
  const mid = (x0 + x1) / 2;
  const base: Vec3 = [mid, tower.h, z1 - FLAG];
  const rack: Vec3 = [mid - 1.25, tower.h, base[2] - RACKS];
  const blade: Vec3 = [mid + 6, tower.h, base[2] - RACKS];
  const w = x1 - x0;
  const spawns = row(
    [1, 2, 3, 4, 5].map(k => x0 + (w * k) / 6),
    [1, 2, 3].map(k => x0 + (w * k) / 4),
    tower.h,
    0,
    z1 - BACK_ROW,
    z1 - FRONT_ROW,
  );
  tower.kept.push(
    [x0, z1 - FRONT_ROW - 2, x1, z1],
    [mid - RING, base[2] - RING, mid + RING, base[2] + RING],
    ...[rack, blade].map(([x, , z]): [number, number, number, number] => [
      x - SPOT,
      z - SPOT,
      x + SPOT,
      z + SPOT,
    ]),
  );
  // The line's own: in the plaza's middle, kept on red's side (their twins are themselves).
  const [px0, , px1] = plaza.q;
  const pm = (px0 + px1) / 2;
  const line = {
    vests: [[pm, plaza.h, zed]] as Vec3[],
    packs: [[pm - 10, plaza.h, zed]] as Vec3[],
    ammo: [[pm + 10, plaza.h, zed]] as Vec3[],
    cells: [[pm + 20, plaza.h, zed]] as Vec3[],
  };
  for (const [x, , z] of Object.values(line).flat()) {
    plaza.kept.push([x - SPOT, z - SPOT, x + SPOT, z + SPOT]);
  }
  // The rail, the rifle and the flak shotgun, one a column, each on its column's roof nearest the plaza.
  const columns = d.shuffle([0, 1, 2]);
  const far = (col: number) =>
    cells.filter(b => b.col === col).reduce((a, b) => (b.row < a.row ? b : a));
  const [rail, rifle, flak] = columns.map(c => spot(d, far(c)));
  const rocket = spot(d, plaza);
  // A health pack a column, an ammo pack a roof, a rail cell on two of the side roofs.
  const packs = [0, 1, 2].map(c => spot(d, d.pick(cells.filter(b => b.col === c))));
  const all = [rail, rifle, flak, rocket, ...packs];
  if (all.some(v => !v)) {
    return undefined;
  }
  // Where there is room: an ammo pack a roof, a rail cell on two of the side roofs, cover.
  const ammo = cells.map(b => spot(d, b)).filter(v => !!v);
  const charges = d
    .shuffle(cells.filter(b => b.col !== 1))
    .map(b => spot(d, b))
    .filter(v => !!v)
    .slice(0, 2);
  // Cover where there is room: a crate that finds none is left out.
  const crates: Brush[] = [];
  // None on the tower: the gun rack stays in sight of every spawn (test/pickups.ts).
  for (const b of cells) {
    const n = d.int(CRATES);
    for (let k = 0; k < n; k++) {
      crates.push(...[crate(d, b)].filter(c => !!c));
    }
  }
  const pairs = [crate(d, plaza), crate(d, plaza)].filter(c => !!c);
  return {
    base,
    spawns,
    rack,
    blade,
    rail: rail!,
    rifle: rifle!,
    flak: flak!,
    rocket: rocket!,
    packs: packs as Vec3[],
    ammo,
    cells: charges,
    line,
    brushes: [...trims(tower), ...crates],
    plaza: pairs,
  };
};
