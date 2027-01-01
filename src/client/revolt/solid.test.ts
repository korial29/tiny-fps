// What is seen is what one bumps into (the user, 2027-01-01: "do another pass on the collision boxes, which
// sometimes stick out"): a body is stood on every floor of the insurgent city and pushed against every box, and
// the air left before what is drawn there is measured (test/bumps.ts). Cells are 5 cm: so is its error.
import { beforeAll, describe, expect, it } from 'vitest';
import { Drawn, bumps } from '../../../test/bumps';
import type { Bump, Foot } from '../../../test/bumps';
import { scene } from '../../../test/revolt-scene';
import { FALLEN, RELAYS } from '../../shared/revolt/data';
import type { Box } from '../../shared/revolt/data';
import { REVOLT } from '../../shared/revolt/level';
import { build } from '../../shared/world';

/** Metres of air a hand may miss by: over a box's contacts, half of them, then the worst of them. */
const [HALF, WORST] = [0.2, 0.32];
/** How far the feet may be from what is drawn under them, over a box: half of its floor. */
const SOLE = 0.16;

const BRUSHES = REVOLT.brushes;
const same = ({ min, max }: (typeof BRUSHES)[number], [x0, x1, y0, y1, z0, z1]: Box) =>
  [x0 - min[0], x1 - max[0], y0 - min[1], y1 - max[1], z0 - min[2], z1 - max[2]].every(
    d => Math.abs(d) < 1e-6,
  );
/** Drawn elsewhere, with what the match moves (client/uprising/): the relays' masts. */
const MOVING = new Set(RELAYS.map(r => BRUSHES.findIndex(b => same(b, r.mast))));
/**
 * Held to less, and why: what three statues share (the ninja and the Hunter lie in the marine's boxes), his shins
 * above all, which no one reaches but by the drum, 3 m up.
 */
const SHARED = new Set(FALLEN.map(f => BRUSHES.findIndex(b => same(b, f))));

/** A tread, or a length of a sloping rail: its foot is a step's height from the line it follows. */
const thin = (i: number) => BRUSHES[i].max[1] - BRUSHES[i].min[1] < 0.7;
/** Wide enough both ways to stand on, not to balance on, nor a crate with a radio on it. */
const wide = (i: number) => [0, 2].every(k => BRUSHES[i].max[k] - BRUSHES[i].min[k] > 0.71);

describe('the insurgent city’s boxes', () => {
  let [hit, feet]: [Bump[], Foot[]] = [[], []];
  beforeAll(() => {
    const drawn = new Drawn([-45, 45, -0.3, 8.3, -42, 45]);
    for (const { v } of scene()) {
      drawn.fill(v);
    }
    ({ hit, feet } = bumps(build(REVOLT), drawn, 0.25));
  }, 120_000);
  const by = <T extends { i: number }>(all: readonly T[], of: (e: T) => number) => {
    const m = new Map<number, number[]>();
    for (const e of all) {
      if (e.i < BRUSHES.length && !MOVING.has(e.i)) {
        const l = m.get(e.i) ?? [];
        l.push(of(e));
        m.set(e.i, l);
      }
    }
    return [...m].map(([i, l]) => ({ i, l: l.sort((a, b) => a - b) }));
  };
  const name = (i: number) =>
    `#${i} ${BRUSHES[i].min.map(v => v.toFixed(2))} ${BRUSHES[i].max.map(v => v.toFixed(2))}`;
  const half = (l: readonly number[]) => l[Math.floor((l.length - 1) / 2)];

  it('stop a body where something is drawn', () => {
    expect(hit.length).toBeGreaterThan(3000);
    const off = by(hit, h => h.air)
      .filter(({ i, l }) => half(l) > HALF || (l.at(-1)! > WORST && !SHARED.has(i) && !thin(i)))
      .map(
        ({ i, l }) =>
          `${name(i)}: ${half(l).toFixed(2)}, ${l.at(-1)!.toFixed(2)} at ${hit.find(h => h.i === i && h.air === l.at(-1))?.at.map(v => v.toFixed(1))}`,
      );
    expect(off).toEqual([]);
  });

  it('carry a body on what is drawn', () => {
    const off = by(feet, f => f.off)
      .filter(({ i, l }) => wide(i) && Math.abs(half(l)) > SOLE && !SHARED.has(i))
      .map(({ i, l }) => `${name(i)}: ${half(l).toFixed(2)}`);
    expect(off).toEqual([]);
  });
});
