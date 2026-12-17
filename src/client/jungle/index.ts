// Landfall's scenery (docs/BEACH.md): the forest along the beach and the headlands' rocks, drawn
// once from the lists of shared/beach.ts and an integer hash. The rocks of ROCKS and the palms of
// TRUNKS stand where the map collides with them; everything else is drawn only, behind them: the
// rocks past the headland's line and out in the sea, the trees and the undergrowth past EDGE.
// Lit paint (layer -1) but the rocks: TEX.ROCK, which Landfall's shader paints as granite (granite.ts GRANITE).
import { BUNKER, TRUNKS, WALKED, ZED } from '../../shared/beach';
import { off } from '../../shared/beach/forest';
import { ground, raise } from '../../shared/relief';
import { hash } from '../../shared/maths/hash';
import type { World, WorldDef } from '../../shared/world';
import { CLEARING } from '../burnt/clearing';
import { cleared } from '../bunker/clear';
import { flowers } from '../foliage/flower';
import { burn, rise } from '../../shared/beach/canopy';
import { canopy } from './canopy';
import { EDGE, LEN, edge, singe, spot } from './constants';
import { ease } from '../shape/ease';
import type { Ground } from './constants';
import { fern } from './models';
import { mound } from './mound';
import { expand, planter } from '../palms/build';
import { islets, spires } from './islet';
import { cape, rock } from './rocks';
import { mirrorZ } from '../shape/mirror';
import { snag } from './snag';
import { flagstones } from '../landfall/flagstones';
/**
 * Landfall's forest and headlands by part, each its vertices in the renderer's format: the
 * headlands' rocks, the undergrowth and the far canopy, and what the crash broke and burnt of them
 * round the nose, past the first trunks; and its palms by instance (palms/): the first row's
 * (TRUNKS and their twins) and the rows behind. The lists and the relief are read here, at the call.
 */
export const parts = (def: WorldDef) => {
  const w = def.relief && ({ relief: raise(def.relief) } as World);
  /** Where a foot stands: on the relief, or on the slab's top where there is none. */
  const gy: Ground = (x, z) => {
    const g = w ? ground(w, x, z) : 0;
    // In the hole, the bunker's roof (shared/beach/bunker.ts), level with the ground round it.
    return g > -1e9 ? g : def.station?.kind === 'bunker' ? BUNKER.ROOF : 0;
  };
  // A generated beach's field (WorldDef.cove): its boulders, red's drawn on red's ground and mirrored, as the headland's.
  const cove = def.cove;
  // Its forest's clearings and paths, or the hand-made glade and paths.
  const walked = cove?.walked ?? WALKED;
  const field: number[] = [];
  cove?.rocks.forEach(r => rock(field, gy, r, 4));
  const rocks = cape(gy, 0, gy).concat(
    mirrorZ(
      cape((x, z) => gy(x, ZED - z), 1, gy),
      ZED,
    ),
    field,
    mirrorZ(field, ZED),
  );
  // The islets behind the tail, red's and their mirror (the user, 2026-11-28); a generated beach's own.
  const isles = islets(gy, cove?.isles);
  const shoal = isles.concat(mirrorZ(isles, ZED), spires(gy));

  // The palms by instance (palms/): a few numbers each, a few variants drawn by the vertex shader,
  // near or far by their distance from the eye (instances/cull.ts).
  const trees = planter();
  const plant = trees.add;
  // A palm on each solid trunk, leaning toward the sea, each its own; none on a forest seed's paths
  // (shared/gen/beach/index.ts leaves their trunks out).
  TRUNKS.forEach(([x, z, r], i) => {
    if (cove?.walked && (off(x, z, walked) < 1 || off(x, ZED - z, walked) < 1)) {
      return;
    }
    for (const k of [0, 1]) {
      const [s, at] = [i * 2 + k, k ? ZED - z : z];
      const lean = 1.2 + 2.6 * hash(s, 1, 70);
      plant(x, gy(x, at), at, r, s, 2, -lean, lean * (2 * hash(s, 2, 70) - 1));
    }
  });

  // A generated beach's palms on the sand, each its own lean.
  cove?.palms.forEach(([x, z, r], i) => {
    for (const k of [0, 1]) {
      const [s, at] = [5000 + i * 2 + k, k ? ZED - z : z];
      const lean = 0.8 + 2.4 * hash(s, 1, 71);
      plant(
        x,
        gy(x, at),
        at,
        r,
        s,
        2,
        lean * (2 * hash(s, 3, 71) - 1),
        lean * (2 * hash(s, 2, 71) - 1),
      );
    }
  });

  // Behind the line: rows of trees, palms in front and broadleaves further in, cheaper with the distance.
  const snags: number[] = [];
  // Seven rows, close, so their crowns meet over a forest (the user, 2026-11-27). Each row is a
  // layer of fronds the GPU shades over the last: more lagged at the user's resolution, the
  // crowns behind hidden by those in front all the same.
  // Denser by instance (the user, 2026-11-27): nine rows, a palm every 3.5 to 4 m along each; eleven
  // and four more at the back cost some 2 ms of GPU over the seven of before.
  [2, 4.5, 7, 10, 13, 16.5, 20.5, 25, 30].forEach((d, row) => {
    const step = row < 2 ? 3.5 : 4;
    for (let i = 0; i * step < LEN; i++) {
      const h = (k: number) => hash(i, k, 80 + row);
      const s = (i + h(1)) * step;
      const far = d + 3 * h(2);
      const [x, z, k] = spot(s, far);
      // None on the forest's paths and glade (bunker/clear.ts): palms line them instead, below.
      if (h(3) > 0.85 * k || cleared(x, z, 1.5, walked)) {
        continue;
      }
      // Where the fire went through, what is left of it.
      const b = burn(x, z);
      if (b > 0.3) {
        if (!cleared(x, z, 1, walked)) {
          snag(snags, gy, x, z, 1000 + row * 1000 + i);
        }
        continue;
      }
      // Deep in the mass a tree stands in it: its crown comes out, its trunk is not seen.
      const y = gy(x, z) + Math.max(k * (1 - ease(2.5 * b)) * rise(far) - 5, 0);
      const [, , nx, nz] = edge(s);
      const seed = 1000 + row * 1000 + i;
      // Palms only (the user, 2026-11-27): no broadleaf among them.
      const lean = 1 + 2.5 * h(5);
      const [lx, lz] = [-nx * lean + 2 * h(6) - 1, -nz * lean + 2 * h(7) - 1];
      plant(x, y, z, 0.28, seed, row < 5 ? 1 : 0, lx, lz);
      // In the first rows, a young palm half a step on, under the crowns: the forest's middle storey, so the trunks
      // do not stand bare from the ground to the fronds (the user, 2026-11-27: denser).
      const [yx, yz, yk] = spot(s + step / 2, far + 1.5 * (h(8) - 0.5));
      if (
        row &&
        row < 4 &&
        h(9) < 0.75 &&
        yk > 0.3 &&
        burn(yx, yz) < 0.3 &&
        !cleared(yx, yz, 1.5, walked)
      ) {
        const ys = 0.35 + 0.25 * h(10);
        const yl = 0.4 + 0.8 * h(11);
        plant(
          yx,
          gy(yx, yz) + Math.max(yk * rise(far) - 5, 0) * 0.5,
          yz,
          0.16,
          seed + 50000,
          1,
          yl * (2 * h(12) - 1),
          yl * (2 * h(13) - 1),
          ys,
        );
      }
    }
  });

  // The forest along its paths and round its glade (the user, 2026-11-29: five times the trees):
  // rows of palms OUTS metres out from their edges, one every 3 to 4.5 m along each, none on
  // another leg nor within GAP of another. The two nearer rows are the rows' fine palms (level 1),
  // the deeper the back's cheaper ones (level 0): they stand in the mass, their crowns over it.
  const OUTS = [1.8, 4, 6.5, 9.5, 13];
  const GAP = 2.2;
  const taken = new Map<number, [number, number][]>();
  const cell = (x: number, z: number) => Math.floor(x / GAP) * 4096 + Math.floor(z / GAP);
  const free = (x: number, z: number) => {
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        for (const [u, v] of taken.get(cell(x + a * GAP, z + b * GAP)) ?? []) {
          if (Math.hypot(u - x, v - z) < GAP) {
            return false;
          }
        }
      }
    }
    return true;
  };
  walked.forEach(([x0, z0, x1, z1], n) => {
    const sides: [number, number, number, number][] = [
      [x0, z0, x1, z0],
      [x0, z1, x1, z1],
      [x0, z0, x0, z1],
      [x1, z0, x1, z1],
    ];
    sides.forEach(([ax, az, bx, bz], e) => {
      const len = Math.hypot(bx - ax, bz - az);
      const [ox, oz] = [ax === bx ? (e === 2 ? -1 : 1) : 0, az === bz ? (e === 0 ? -1 : 1) : 0];
      OUTS.forEach((o, row) => {
        for (let t = 0.5 + 1.5 * row; t < len + o;) {
          const h = (k: number) => hash(n * 31 + e * 7 + row, Math.round(t * 10), 90 + k);
          const out = o + 1.2 * (h(1) - 0.5);
          // Past the side's ends too, round the corners, by as far as the row is out.
          const u = t - o / 2;
          const [x, z] = [
            ax + ((bx - ax) * u) / len + ox * out,
            az + ((bz - az) * u) / len + oz * out,
          ];
          t += 3 + 1.5 * h(2);
          if (x < EDGE + 2 || cleared(x, z, 1.2, walked) || burn(x, z) > 0.3 || !free(x, z)) {
            continue;
          }
          const k = cell(x, z);
          taken.set(k, [...(taken.get(k) ?? []), [x, z]]);
          const lean = (0.8 + 1.8 * h(3)) * (row < 2 ? 1 : 0.5);
          plant(
            x,
            gy(x, z),
            z,
            row < 2 ? 0.26 : 0.3,
            70000 + n * 5000 + e * 1000 + row * 200 + Math.round(t),
            row < 2 ? 1 : 0,
            ox * lean + h(4) - 0.5,
            oz * lean + h(5) - 0.5,
            row < 2 ? 1 : 0.9 + 0.3 * h(6),
          );
        }
      });
    });
  });

  // More of them in the clearing the nose made, on each side of it.
  for (const [x, z, s] of CLEARING) {
    if (!cleared(x, z, 1, walked)) {
      snag(snags, gy, x, z, s);
    }
  }

  // Before the line, among the first trunks: ferns, then the broad leaves and the bushes the wall of leaves stands behind.
  const brush: number[] = [];
  /**
   * The same plants as they are drawn far off, a few triangles each (models.ts tuft()), and under
   * those on the sand a block of leaves (mound.ts): far off the block is the cover, near the eye
   * the fronds are and there is no block to see (the user, 2026-11-30).
   */
  const low: number[] = [];
  // Many of them along the sand's edge (the user, 2026-11-27): two a metre.
  for (let i = 0; i < 2 * LEN; i++) {
    const h = (k: number) => hash(i, k, 86);
    const [x, z, k] = spot((i + h(1)) / 2, -0.5 - 3 * h(2) * h(2));
    if (h(3) < k && burn(x, z) < 0.3 && !cleared(x, z, 0.5, walked)) {
      // Seen from the beach: the way back across the line.
      const [, , ex, ez] = edge((i + h(1)) / 2);
      mound(low, x, gy(x, z), z, i, [-ex, -ez]);
      fern(brush, x, gy(x, z), z, i, 0, 7, 4, low);
      // And flowers by one in three.
      if (h(4) < 0.33) {
        flowers(brush, x + 0.6, gy(x + 0.6, z), z + 0.4, 9000 + i, low);
      }
    }
  }
  for (let i = 0; i * 1.6 < LEN; i++) {
    const h = (k: number) => hash(i, k, 87);
    const [x, z, k] = spot((i + h(1)) * 1.6, 0.8 - 2.3 * h(2));
    if (h(3) > k || burn(x, z) > 0.3 || cleared(x, z, 0.5, walked)) {
      continue;
    }
    // Banana leaves or a fern: no round bush (the user, 2026-11-27: they read as rocks).
    const [, , ex, ez] = edge((i + h(1)) * 1.6);
    mound(low, x, gy(x, z), z, 500 + i, [-ex, -ez], h(5) < 0.6 ? 1.25 : 1);
    fern(brush, x, gy(x, z), z, 500 + i, h(5) < 0.6 ? 1 : 0, 6, h(5) < 0.6 ? 8 : 6, low);
  }

  // Ferns at the foot of the banks along the paths and round the glade, one every 0.7 m, and a
  // clump of red flowers by one in three (the user, 2026-11-29): undergrowth, drawn near the eye
  // only (Decor.grass).
  walked.forEach(([x0, z0, x1, z1], n) => {
    for (const [ax, az, bx, bz, ox, oz] of [
      [x0, z0, x1, z0, 0, -1],
      [x0, z1, x1, z1, 0, 1],
      [x0, z0, x0, z1, -1, 0],
      [x1, z0, x1, z1, 1, 0],
    ]) {
      const len = Math.hypot(bx - ax, bz - az);
      for (let k = 0; k * 0.7 < len; k++) {
        const h = (c: number) => hash(n * 4 + ox * 2 + oz + 9, k, 120 + c);
        const out = 0.3 + 1.9 * h(1) * h(1);
        const t = (k + h(2)) * 0.7;
        const [x, z] = [
          ax + ((bx - ax) * t) / len + ox * out,
          az + ((bz - az) * t) / len + oz * out,
        ];
        if (x < EDGE || cleared(x, z, 0.25, walked)) {
          continue;
        }
        // Seen from the path it grows along.
        mound(low, x, gy(x, z), z, 20000 + n * 3000 + k, [-ox, -oz]);
        fern(brush, x, gy(x, z), z, 20000 + n * 3000 + k, 0, 7, 4, low);
        if (h(3) < 0.33) {
          flowers(brush, x + 0.4 * ox, gy(x, z), z + 0.4 * oz, 30000 + n * 3000 + k, low);
        }
      }
    }
  });

  const far: number[] = [];
  canopy(far, brush, gy, low, walked);
  [brush, low, far].forEach(singe);
  // A forest seed's plaza paved (landfall/flagstones.ts), a fern in half the gaps a missing slab leaves.
  const flags = flagstones(gy, cove);
  flags.gaps.forEach(
    ([x, z], i) => hash(i, 1, 54) < 0.5 && fern(brush, x, gy(x, z), z, 60000 + i, 0, 7, 4, low),
  );
  return {
    rocks,
    islets: shoal,
    trees: trees.done(),
    brush,
    low,
    canopy: far,
    snags,
    flags: flags.stone,
  };
};

/** Its vertices, in the renderer's format: the palms as drawn near (expand()). */
export const jungle = (def: WorldDef): number[] => {
  const p = parts(def);
  return [p.rocks, p.islets, p.brush, p.low, p.canopy, p.snags, expand(p.trees)].flat();
};
