// What stands on a generated Highline half's roofs (plan.ts): the tower's spawns, flag and racks,
// the routes' racks and packs, and the cover crates, each on a free spot of its roof.
// No DOM, no Node API.
import { box, row } from '../../highline/brushes';
import { TEX } from '../../types';
import type { Brush, Spawn } from '../../world';
import type { Draw } from '../random';
import { overlaps } from './connect';
import type { Pass } from './connect';
import { landmarks } from './landmarks';
import {
  CLEAR,
  CRATE_H,
  CRATE_SIDE,
  CRATES,
  HUT_H,
  HUT_SIDE,
  HUTS,
  INSET,
  MID_HUTS,
  MID_TERRACES,
  PLAZA_TERRACES,
  SCREEN_H,
  SCREEN_T,
  SCREEN_W,
  SCREENS,
  SPOT,
  TERRACES,
  TRIES,
} from './data';
import { routes } from './routes';
import { runsOf, terraces } from './tiers';
import type { Range } from '../random';
import type { Palette } from './data';
import type { Block, Plan, Rect, Vec3 } from './types';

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
  /** The crates of the half; the plaza's, written with their twins. */
  brushes: Brush[];
  plaza: Brush[];
}

/** A free spot on the roof of `b`, kept from then on (SPOT each way); none when there is no room. */
const spot = (d: Draw, b: Block): Vec3 | undefined => {
  const [x0, z0, x1, z1] = b.q;
  if (x1 - x0 < 2 * INSET || z1 - z0 < 2 * INSET) {
    return undefined;
  }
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

/** A free spot on the centre line of the plaza, kept from then on; none when there is no room. */
const onLine = (d: Draw, b: Block, zed: number): Vec3 | undefined => {
  for (let k = 0; k < TRIES; k++) {
    const x = d.step([b.q[0] + INSET, b.q[2] - INSET]);
    const q: [number, number, number, number] = [x - SPOT, zed, x + SPOT, zed + SPOT];
    if (!b.kept.some(r => overlaps(r, q))) {
      b.kept.push(q);
      return [x, b.h, zed];
    }
  }
  return undefined;
};

/** The sizes (across, along the map) and the look of a crate, a hut and a screen (data.ts). */
const COVER = {
  crate: { w: CRATE_SIDE, l: CRATE_SIDE, h: CRATE_H, top: TEX.STEEL, face: TEX.STEEL },
  hut: { w: HUT_SIDE, l: HUT_SIDE, h: HUT_H, top: TEX.CONCRETE, face: TEX.CONCRETE },
  screen: {
    w: SCREEN_W,
    l: [SCREEN_T, SCREEN_T] as const,
    h: SCREEN_H,
    top: TEX.CONCRETE,
    face: TEX.CONCRETE,
  },
};

/** A cover crate or a hut on the roof of `b`, kept CLEAR round; none when there is no room. */
const crate = (d: Draw, b: Block, kind: keyof typeof COVER = 'crate'): Brush | undefined => {
  const [x0, z0, x1, z1] = b.q;
  const c = COVER[kind];
  const [w, l, h] = [d.step(c.w), d.step(c.l), d.step(c.h, 0.1)];
  if (x1 - x0 < w + 2 * INSET || z1 - z0 < l + 2 * INSET) {
    return undefined;
  }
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
      return box([x, b.h, z], [x + w, b.h + h, z + l], c.top, c.face);
    }
  }
  return undefined;
};

/** The tower's flag, racks and spawns, from its footprint. */
const camp = (tower: Block) => {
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
  return { base, rack, blade, spawns, mid, x0, x1, z1 };
};

/** Keeps the tower's spawns, flag and racks clear, before any crossing takes its lane there. */
export const reserve = (tower: Block): void => {
  const { base, rack, blade, mid, x0, x1, z1 } = camp(tower);
  tower.kept.push(
    [x0, z1 - FRONT_ROW - 2, x1, z1],
    [mid - RING, base[2] - RING, mid + RING, base[2] + RING],
    ...[rack, blade].map(([x, , z]): Rect => [x - SPOT, z - SPOT, x + SPOT, z + SPOT]),
  );
};

/** Everything placed on red's half, after the crossings kept their lanes (and the tower its camp, reserve()); none when something finds no room. */
export const place = (d: Draw, p: Plan, passes: Pass[], palette: Palette): Placed | undefined => {
  const { blocks, zed } = p;
  const tower = blocks[0];
  const plaza = blocks[p.plaza];
  const cells = blocks.filter(b => b.kind === 'cell');
  const { base, rack, blade, spawns } = camp(tower);
  // The line's own, each its own twin: across the plaza, off the pylons (walls.ts) and each other.
  const line = {
    packs: [] as Vec3[],
    vests: [] as Vec3[],
    cells: [] as Vec3[],
    ammo: [] as Vec3[],
  };
  for (const l of Object.values(line)) {
    const v = onLine(d, plaza, zed);
    if (!v) {
      return undefined;
    }
    l.push(v);
  }
  // The rail, the rifle and the flak shotgun, over the columns, each on its column's roof nearest the plaza.
  const columns = d.shuffle([...new Set(cells.map(b => b.col))]);
  const far = (col: number) =>
    cells.filter(b => b.col === col).reduce((a, b) => (b.row < a.row ? b : a));
  const [rail, rifle, flak] = [0, 1, 2].map(k => spot(d, far(columns[k % columns.length])));
  const rocket = spot(d, plaza);
  // A health pack a column, an ammo pack a roof, a rail cell on two of the side roofs.
  const packs = columns.map(c => spot(d, d.pick(cells.filter(b => b.col === c))));
  const all = [rail, rifle, flak, rocket, ...packs];
  if (all.some(v => !v)) {
    return undefined;
  }
  // The terraces next, off the routes' runs (routes.ts, drawn from the crossings alone; the
  // pick-ups below may stand beside them), then, where there is room: an ammo pack a roof, a rail
  // cell on two of the side roofs, cover.
  const runs = runsOf(routes(p, passes, base));
  const crates: Brush[] = cells.flatMap(b =>
    terraces(d, b, runs, b.row === 0 ? MID_TERRACES : TERRACES, palette),
  );
  const decks = terraces(d, plaza, runs, PLAZA_TERRACES, palette);
  const ammo = cells.map(b => spot(d, b)).filter(v => !!v);
  const charges = d
    .shuffle(cells.filter(b => b.col !== tower.col))
    .map(b => spot(d, b))
    .filter(v => !!v)
    .slice(0, 2);
  // The landmarks, then cover where there is room: a crate that finds none is left out.
  crates.push(...landmarks(d, cells, palette.glass, palette.steel));
  // None on the tower: the gun rack stays in sight of every spawn (test/pickups.ts).
  // A hut first on each roof, which hides a body, then the crates.
  // The roofs next to the plaza, in the middle third, get screens and more huts.
  const n = (r: Range, k: keyof typeof COVER) => Array.from({ length: d.int(r) }, () => k);
  const mid = (b: Block) =>
    b.row === 0 || b === plaza ? [...n(MID_HUTS, 'hut'), ...n(SCREENS, 'screen')] : [];
  for (const b of cells) {
    const kinds = [...n(HUTS, 'hut'), ...mid(b), ...n(CRATES, 'crate')];
    crates.push(...kinds.map(k => crate(d, b, k)).filter(c => !!c));
  }
  const pairs = [
    ...decks,
    ...[...mid(plaza), 'hut' as const, 'crate' as const, 'crate' as const]
      .map(k => crate(d, plaza, k))
      .filter(c => !!c),
  ];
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
    brushes: crates,
    plaza: pairs,
  };
};
