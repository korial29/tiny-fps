// The cover of an open map: clumps thrown on its floor, each with its half turn, CLUMP_GAP clear of
// one another and of every wall, more of them in the middle third, where the fights are, the tall
// ones first there so that they cut the long lines. No setting's own. No DOM, no Node API.
import { far } from '../../maths/far';
import type { Draw } from '../random';
import { CLUMP_GAP, CLUMP_TRIES, CLUMPS, MIDDLE_SHARE, SIGHT } from './data';
import { sightLines } from './measure';
import { each, turned } from './raster';
import { SOLID } from './types';
import type { Clump, ClumpKind, Laid, Rect } from './types';

/** Whether a clump may stand on `q`: level floor, none of it kept, nothing solid nor void within `g`. */
export const room = ({ raster: r }: Laid, q: Rect, g: number): boolean => {
  if (q[0] < g || q[1] < g || q[2] > r.w - g || q[3] > r.l - g) {
    return false;
  }
  const h = r.h[q[0] + q[1] * r.w];
  let ok = true;
  each(r, [q[0] - g, q[1] - g, q[2] + g, q[3] + g], (i, x, z) => {
    if (!ok) {
      return;
    }
    const dx = Math.max(q[0] - x - 1, x - q[2], 0);
    const dz = Math.max(q[1] - z - 1, z - q[3], 0);
    if (dx * dx + dz * dz >= g * g) {
      return;
    }
    const inside = dx === 0 && dz === 0 && x >= q[0] && x < q[2] && z >= q[1] && z < q[3];
    ok =
      r.solid[i] === SOLID.FREE &&
      !Number.isNaN(r.h[i]) &&
      !(inside && (r.kept[i] || r.sloped[i] || Math.abs(r.h[i] - h) > 0.01));
  });
  return ok;
};

const gap = (a: Rect, b: Rect): number =>
  far(Math.max(a[0] - b[2], b[0] - a[2], 0), Math.max(a[1] - b[3], b[1] - a[3], 0));

/** Throws the clumps of `kinds` on the plan, `clear` metres apart (a setting's own, Setting.gap). */
export const strew = (
  d: Draw,
  plan: Laid,
  kinds: readonly ClumpKind[],
  clear = CLUMP_GAP,
): void => {
  const { w, l, raster: r } = plan;
  const total = kinds.reduce((n, k) => n + k.weight, 0);
  const draw = () => {
    let v = d.next() * total;
    return kinds.find(k => (v -= k.weight) < 0) ?? kinds[0];
  };
  const tall = kinds.filter(k => k.tall);
  const aim = Math.round(d.int(CLUMPS) / 2);
  const own = plan.clumps.length;
  const middle = Math.round(aim * MIDDLE_SHARE);
  let lines = sightLines(r);
  for (let t = 0; t < CLUMP_TRIES && 2 * aim > plan.clumps.length - own; t++) {
    const count = (plan.clumps.length - own) / 2;
    const inMiddle = count < middle && t < CLUMP_TRIES / 2;
    const kind = inMiddle && count % 5 !== 4 ? d.pick(tall) : draw();
    const [sx, sz] = d.chance(inMiddle && kind.tall ? 0.95 : 0.5)
      ? kind.size
      : [kind.size[1], kind.size[0]];
    // A tall one in the middle goes where the eye still runs along the map.
    const open = lines.flatMap((n, x) => (n > SIGHT ? [x] : []));
    const x =
      inMiddle && kind.tall && open.length
        ? d.pick(open) - Math.floor(sx / 2)
        : d.int([clear, w - clear - sx]);
    const z = d.int([inMiddle ? Math.floor(l / 3) : clear, Math.floor(l / 2)]);
    const q: Rect = [x, z, x + sx, z + sz];
    const twin = turned(w, l, q);
    if (gap(q, twin) < clear || !room(plan, q, clear) || !room(plan, twin, clear)) {
      continue;
    }
    for (const p of [q, twin]) {
      const h = r.h[p[0] + p[1] * w];
      plan.clumps.push({ k: kind.k, q: p, h, tall: kind.tall } satisfies Clump);
      each(r, p, i => (r.solid[i] = kind.tall ? SOLID.TALL : SOLID.LOW));
    }
    lines = kind.tall ? sightLines(r) : lines;
  }
};
