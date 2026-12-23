// What Seraphfall's crest tests share (src/client/seraph/crest/): the room the camps' banners and
// statues take, and the checks of it over the maps drawn from a seed, cut into ranges of seeds so
// that the files run beside each other.
import { beforeAll, describe, expect, it } from 'vitest';
import { mapOf } from '../src/shared/maps';
import { SERAPH } from '../src/shared/seraph';
import { MID } from '../src/shared/seraph/constants';
import { LEVEL, PERCH, WING } from '../src/shared/seraph/frame';
import { SECTIONS, sectionBoxes } from '../src/shared/seraph/ruins';
import type { Brush, WorldDef } from '../src/shared/world';
import { STRIDE } from '../src/client/mesh';
import { drive } from '../src/client/render/tasks';
import { sculpture } from '../src/client/seraph';
import { HUNG, SHRINE } from '../src/client/seraph/crest/data';
import { masonry } from '../src/client/seraph/crest/shrine';

type Box = [number[], number[]];

/** The least and the most of the places of a mesh's vertices. */
export const bounds = (v: number[]): Box => {
  const [lo, hi] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[i + k]);
      hi[k] = Math.max(hi[k], v[i + k]);
    }
  }
  return [lo, hi];
};

const shrine: number[] = [];
masonry(shrine, true);
const [low, high] = bounds(shrine);

/** The room of each camp's shrine with its statue and the chains' feet, and of its banner's cloth, from 12 cm off the wall (its blocks stand 11 cm out). */
export const spots = (): Box[] => {
  const { x, top, z, width, tall } = HUNG;
  const red: Box[] = [
    [
      [low[0] - 1.6, low[1], low[2] - 0.8],
      [high[0] + 1.6, SHRINE.top + 11, high[2] + 1.2],
    ],
    [
      [x - width / 2, top - width * tall, z - 0.35],
      [x + width / 2, top, z - 0.12],
    ],
  ];
  return red.flatMap(([a, b]): Box[] => [
    [a, b],
    [
      [a[0], a[1], 2 * MID - b[2]],
      [b[0], b[1], 2 * MID - a[2]],
    ],
  ]);
};

/** How many of the triangles of `v` have a point in the box, of 45 tried on each. */
export const inside = (v: number[], [lo, hi]: Box) => {
  let n = 0;
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    // Past it on one side: most of them.
    if (
      [0, 1, 2].some(k => {
        const q = [v[i + k], v[i + STRIDE + k], v[i + 2 * STRIDE + k]];
        return Math.max(...q) < lo[k] || Math.min(...q) > hi[k];
      })
    ) {
      continue;
    }
    for (let t = 0; t < 81; t++) {
      const [a, b] = [Math.floor(t / 9) / 8, (t % 9) / 8];
      const at = (k: number) =>
        v[i + k] * (1 - a - b) + v[i + STRIDE + k] * a + v[i + 2 * STRIDE + k] * b;
      if (a + b <= 1 && [0, 1, 2].every(k => at(k) > lo[k] && at(k) < hi[k])) {
        n++;
        break;
      }
    }
  }
  return n;
};

/** Whether the segment from `a` to `b` goes through the box of `q`. */
const hits = (q: Pick<Brush, 'min' | 'max'>, a: number[], b: number[]) => {
  let [t0, t1] = [0, 1];
  for (let k = 0; k < 3; k++) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) {
      if (a[k] < q.min[k] || a[k] > q.max[k]) {
        return false;
      }
      continue;
    }
    const [u, v] = [(q.min[k] - a[k]) / d, (q.max[k] - a[k]) / d];
    [t0, t1] = [Math.max(t0, Math.min(u, v)), Math.min(t1, Math.max(u, v))];
  }
  return t0 < t1;
};

/** The eyes of a runner coming in over red's front edge, a lane each. */
const EYES = [28, 40, 55].map(x => [x, LEVEL.perch + 1.7, PERCH.z[0] + 1]);

/** Checks the camps of the seeds `from` to `to`; the scenery itself is built for one in five. */
export const crestSeeds = (from: number, to: number) => {
  const maps: { seed: number; def: WorldDef }[] = [];
  beforeAll(() => {
    for (let seed = from; seed <= to; seed++) {
      maps.push({ seed, def: mapOf('seraphfall', 'ctf', seed) });
    }
  }, 60_000);

  describe(`the crests of Seraphfall’s seeds ${from} to ${to}`, () => {
    it('find the hand-made camp: its flag, the wall the banner hangs on, the edge before the shrine', () => {
      for (const { seed, def } of maps) {
        expect(def.remains, `seed ${seed}`).toBeDefined();
        def.teams.forEach((t, k) => expect(t.base).toEqual(SERAPH.teams[k].base));
        const wall = sectionBoxes(SECTIONS.find(s => s.at[0] === 49.4)!);
        for (const p of wall) {
          const own = def.remains!.pieces.filter(
            q => String([q.min, q.max]) === String([p.min, p.max]),
          );
          expect(own, `seed ${seed}`).toHaveLength(1);
        }
        for (const z of [WING.edge, 0]) {
          const edge = def.brushes.find(b => b.min[2] === z && b.slick && b.max[1] === 60)!;
          expect(edge.max[2] - edge.min[2]).toBe(200 - WING.edge);
        }
      }
    });

    it('have nothing collided in their room, nor before them as a runner comes in', () => {
      for (const { seed, def } of maps) {
        const boxes = def.brushes.filter(b => !b.slick);
        for (const [lo, hi] of spots()) {
          expect(
            boxes.filter(b => [0, 1, 2].every(k => b.min[k] < hi[k] && b.max[k] > lo[k])),
            `seed ${seed}`,
          ).toEqual([]);
        }
        const { x, top, z } = HUNG;
        for (const eye of EYES) {
          for (const goal of [
            [x, top - 0.3, z - 0.3],
            [x, top - 3, z - 0.3],
            [SHRINE.x, SHRINE.top + 4, SHRINE.z - 3],
            [SHRINE.x, SHRINE.top + 9, SHRINE.z - 3],
          ]) {
            expect(
              boxes.filter(b => hits(b, eye, goal)),
              `seed ${seed} from ${eye}`,
            ).toEqual([]);
          }
        }
      }
    });

    it('have nothing drawn in their room: no body, chain or feather', async () => {
      for (const { seed, def } of maps.filter(m => m.seed % 5 === 0)) {
        const { land, veil } = await drive(sculpture(def.remains));
        for (const box of spots()) {
          expect(inside(land, box) + inside(veil, box), `seed ${seed}`).toBe(0);
        }
      }
    });
  });
};
