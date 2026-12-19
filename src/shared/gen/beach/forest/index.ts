// A generated Landfall's forest seed (the user, 2026-12-17): the play goes inland, into a plaza with
// a pyramid in ruins on the centre line and clearings joined by wide paths, strewn with ruins, palms
// and boulders: short sight lines and close fights, against the beach's open ones. Its layout is
// drawn until the clearings fit, the routes keep off the pyramid and neither the pyramid's top nor
// its shrine's roof sees both flags. Since 2026-12-18 (the user: recentre the flags, play in the
// forest) the flags and the spawns stand in a home clearing of each half, and terraces in tiers
// stand in the plaza and the clearings. No DOM, no Node API.
import { MID, ZED } from '../../../beach/constants';
import { crown, forestSolid, lineGround, off } from '../../../beach/forest';
import { EDGE, FOREST } from '../../../beach/frame';
import type { Brush } from '../../../world';
import type { Draw } from '../../random';
import { WADE } from '../data';
import type { P2 } from '../types';
import { CELL } from '../../../beach/ground';
import { EYE, HOME_FLAT, HOME_SPAWNS, LAYOUTS, ROUTE_CLEAR } from './data';
import { layout } from './layout';
import { sees } from './sight';
import { offRoutes, strew } from './strew';
import { temple, templeDraw } from './temple';
import type { Forest, Quad } from './types';

type Ground = (x: number, z: number) => number;

const twin = ([x0, z0, x1, z1]: Quad): Quad => [x0, ZED - z1, x1, ZED - z0];
/** The hand-made glade over the bunker's hatch (beach/frame.ts FOREST): kept, the station's way in. */
const GLADE: Quad = [
  FOREST.glade[0],
  MID - FOREST.glade[2],
  FOREST.glade[1],
  MID + FOREST.glade[2],
];

/** Whether every run of the routes stays on ground a runner wades at worst (field.ts lanes()). */
const dry = (gy: Ground, lanes: P2[][]) =>
  lanes.every(l =>
    l.slice(1).every((b, i) => {
      const a = l[i];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
      return Array.from({ length: n + 1 }, (_, s) => s / n).every(
        t => gy(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) > WADE,
      );
    }),
  );

/**
 * A forest seed drawn on the ground `make([])` gives, its solid with it, and the flats its homes
 * level (`make(flats)` the ground it stands on); none when no layout fits in LAYOUTS draws.
 */
export const forestOf = (
  d: Draw,
  make: (flats: number[][]) => Ground,
): { forest: Forest; solid: Brush[]; flats: number[][] } | undefined => {
  const bare = make([]);
  for (let k = 0; k < LAYOUTS; k++) {
    const t = templeDraw(d);
    const lay = layout(d, t.half);
    if (!lay || !dry(bare, lay.lanes)) {
      continue;
    }
    // The home's floor level round the flag, as the camp's sand is (beach/ground.ts FLATS): its
    // base's square lies flat on it, and the spawns and racks round it stand at one height, their
    // mirror twins' to the float.
    const [fx, fz] = lay.flag;
    const z = HOME_FLAT;
    const flats = [[fx - z, fz - z, fx + z, fz + z, bare(fx, fz)]];
    const gy = make(flats);
    const pyramid = temple(gy, t);
    // The stair's foot well inside the plaza, the routes clear of the pyramid.
    if (pyramid.quad[0] < lay.plaza[0] + 5.5 || !offRoutes(lay.lanes, pyramid.quad, ROUTE_CLEAR)) {
      continue;
    }
    const { ruins: strewn, palms, rocks, terraces } = strew(d, gy, lay, pyramid.quad);
    // The spawns behind the flag, facing the centre line; the racks round it (x, z).
    const spawns = HOME_SPAWNS.rows.flatMap((r, k) =>
      HOME_SPAWNS.xs.map((u): [number, number, number, number] => {
        const [x, z] = [fx + u + k * HOME_SPAWNS.shift, fz + r];
        return [x, gy(x, z), z, 0];
      }),
    );
    const r = HOME_SPAWNS.racks;
    const racks = [
      [fx + r, fz],
      [fx - r, fz],
      [fx - r, fz - CELL],
      [fx + r, fz - CELL],
    ].map(([x, z]): [number, number, number] => [x, gy(x, z), z]);
    const ruins = [...strewn, ...terraces.flatMap(t => t.blocks)];
    const red = [...lay.clearings, lay.home, ...lay.paths];
    const walked: Quad[] = [lay.plaza, GLADE, ...red, ...red.map(twin)];
    const solid = forestSolid(walked);
    // No eye on the pyramid sees both flags (the user, 2026-12-17: no camping spot over both): the
    // trees' solid, their crowns and the stones stand between.
    const stones = [
      ...pyramid.blocks,
      ...ruins,
      ...ruins.map(([a, b, c, e, f, g]) => [a, b, ZED - g, e, f, ZED - c]),
    ].map(([x0, y0, z0, x1, y1, z1]) => ({ min: [x0, y0, z0], max: [x1, y1, z1] }));
    const boxes = [...solid, ...stones];
    const flags: [number, number, number][] = [fz, ZED - fz].map(z => [fx, gy(fx, fz) + 1, z]);
    // Off the clearings and paths the palms' crowns stand as the forest's mass with nothing walked.
    const over = (x: number, z: number) =>
      x > EDGE.east && off(x, z, walked) > 1 ? crown(x, z, lineGround(z), gy(x, z), []) : gy(x, z);
    const seen = pyramid.eyes.some(([x, y, z]) =>
      flags.every(f => sees([x, y + EYE, z], f, boxes, over)),
    );
    if (seen) {
      continue;
    }
    return {
      forest: {
        walked,
        plaza: lay.plaza,
        lanes: lay.lanes,
        out: lay.out,
        temple: pyramid.blocks,
        ruins,
        palms,
        rocks,
        terraces: terraces.map(t => t.blocks),
        climbs: terraces.map(({ from, legs }) => ({ from, legs })),
        base: [fx, gy(fx, fz), fz],
        spawns,
        racks,
        packs: lay.packs,
      },
      solid,
      flats,
    };
  }
  return undefined;
};
