// The buildings and the points on Seraphfall (seraph.ts, the Seraphfall lot, 2026-12-20): on stone, never on a
// chain or by the river of lava; A and C in Hell under open sky, B on the body over the river;
// reached alike from both landing zones, on the hand-made map and its generated variants.
import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../../../src/shared/maps';
import { navOf, path } from '../../../../src/shared/nav';
import { MID, METAL } from '../../../../src/shared/seraph/constants';
import { LEVEL } from '../../../../src/shared/seraph/frame';
import { RIVER } from '../../../../src/shared/seraph/hell';
import { build } from '../../../../src/shared/world';
import type { WorldDef } from '../../../../src/shared/world';
import { problems as pickupProblems } from '../../../../test/pickups';
import { inside as inPoint, pointsOf } from '../../points';
import { landingOf } from '../../reinforce';
import { boxesOf } from '../brushes';
import { siteIn, tacticsFor } from './brushes';
import { level } from './ground';
import { boxAt } from './place';
import { timeOf } from './search';
import { BANK, seraphKeep } from './seraph';

/**
 * The seeds weighed, and those whose middle has no room for the generator (2026-12-20: their
 * lanes' legs run down the middle of the back and the sternum, 6.5 m of stone a side where the
 * genset asks 6.6; the nave's seeds have it): A and C stand, B a bare point (Site.bare, the main
 * session, 2026-12-20).
 */
const SEEDS = Array.from({ length: 12 }, (_, k) => k + 1);
const BARE_B = [1, 2, 3, 5, 7, 8, 9, 12];
/** As site.test.ts: a share of the longer time, or SLACK seconds, whichever is more. */
const [FAIR, SLACK] = [0.12, 0.75];

const drawn = new Map<number, WorldDef>();
const variant = (seed: number) => {
  let d = drawn.get(seed);
  if (!d) {
    drawn.set(seed, (d = mapOf('seraphfall', 'ctf', seed)));
  }
  return d;
};
const ALL: [string, () => WorldDef][] = [
  ['hand-made', () => MAPS.seraphfall],
  ...SEEDS.map((s): [string, () => WorldDef] => [`seed ${s}`, () => variant(s)]),
];
const WITH = ALL;
/** Whether building `i` stands on the map drawn as `name`. */
const built = (name: string, i: number) => i !== 1 || !BARE_B.includes(Number(name.slice(5)));

describe('the buildings on Seraphfall', () => {
  it('stand on the hand-made map where the shots cameras look, the map left as it is', () => {
    const def = tacticsFor('seraphfall', MAPS.seraphfall);
    expect(tacticsFor('seraphfall', MAPS.seraphfall)).toBe(def);
    expect(def.of).toBe(MAPS.seraphfall);
    // scripts/shots/cameras/rts-seraph.mjs frames them there.
    const at = [
      [11, -14, 133],
      [40, 22, 100],
      [11, -14, 67],
    ];
    siteIn(def)!.placed.forEach((p, i) =>
      p.at.forEach((v, k) => expect(v).toBeCloseTo(at[i][k], 2)),
    );
  });

  it('find room on every seed, B bare where the middle has none', () => {
    for (const s of SEEDS) {
      const plain = variant(s);
      const def = tacticsFor('seraphfall', plain);
      expect(siteIn(def)?.bare ?? [], `seed ${s}`).toEqual(BARE_B.includes(s) ? [1] : []);
      expect(def.of, `seed ${s}`).toBe(plain);
      // A bare B lends no bonus, and draws no brush of its building.
      const points = pointsOf('seraphfall', build(def));
      expect(points.map(p => !!p.bare)).toEqual([false, BARE_B.includes(s), false]);
    }
  });

  it.each(BARE_B)('seed %s: A and C apart from each other and from the bare B', s => {
    const site = siteIn(tacticsFor('seraphfall', variant(s)))!;
    const boxes = [0, 2].map(i =>
      boxesOf(i, site.placed[i].form).map(b => boxAt(i, site.placed[i], b)),
    );
    const meet = (a: number[][], b: number[][]) =>
      [0, 1, 2].every(k => a[0][k] < b[1][k] && b[0][k] < a[1][k]);
    expect(boxes[0].some(a => boxes[1].some(b => meet(a, b)))).toBe(false);
    const [x, , z] = site.placed[1].at;
    for (const box of boxes.flat()) {
      expect(Math.max(box[0][0] - x, x - box[1][0], box[0][2] - z, z - box[1][2])).toBeGreaterThan(
        5,
      );
    }
  });

  it.each(WITH)('%s: each on stone, into nothing of the map, A and C in Hell', (name, plainOf) => {
    const plain = plainOf();
    const def = tacticsFor('seraphfall', plain);
    const site = siteIn(def)!;
    const w = build(plain);
    site.placed.forEach((p, i) => {
      if (!built(name, i)) {
        return;
      }
      const [x, y, z] = p.at;
      expect(seraphKeep(w, x, z, y), `building ${i}`).toBe(true);
      for (const box of boxesOf(i, p.form).map(b => boxAt(i, p, b))) {
        if (Math.abs(box[0][1] - y) < 1e-6) {
          expect(level(w, box, y), `building ${i}, ${box}`).toBe(true);
        }
        // Over no chain's iron at any height, and clear of every brush.
        const over = plain.brushes.filter(
          b =>
            b.top === METAL &&
            [0, 2].every(k => b.min[k] < box[1][k] - 1e-6 && box[0][k] < b.max[k] - 1e-6),
        );
        expect(
          over.filter(b => b.max[1] <= y + 1e-6 && b.max[1] > y - 2),
          `${i}`,
        ).toEqual([]);
        const into = plain.brushes.filter(b =>
          [0, 1, 2].every(k => b.min[k] < box[1][k] - 1e-6 && box[0][k] < b.max[k] - 1e-6),
        );
        expect(into, `building ${i} into the map`).toEqual([]);
        // On the crust, its whole footprint off the river's bank.
        if (y < LEVEL.keel) {
          expect(Math.min(Math.abs(box[0][2] - MID), Math.abs(box[1][2] - MID))).toBeGreaterThan(
            RIVER + BANK - 8,
          );
        }
      }
    });
    expect(site.placed[0].at[1]).toBe(LEVEL.crust);
    expect(site.placed[2].at[1]).toBe(LEVEL.crust);
    expect(site.placed[1].at[1]).toBeGreaterThanOrEqual(LEVEL.keel);
    expect(site.placed[1].at[2]).toBe(MID);
    expect([0, 2]).toContain(site.placed[1].turn);
    // No building's brush over a bare B's spot.
    if (!built(name, 1)) {
      const [x, y, z] = site.placed[1].at;
      expect(seraphKeep(w, x, z, y)).toBe(true);
      expect(
        def.brushes.filter(
          b =>
            !plain.brushes.includes(b) &&
            b.min[0] < x &&
            x < b.max[0] &&
            b.min[2] < z &&
            z < b.max[2],
        ),
      ).toEqual([]);
    }
    expect(pickupProblems(def)).toEqual([]);
  });

  it.each(ALL)('%s: its points on stone, reached alike from both landing zones', (_, plainOf) => {
    const def = tacticsFor('seraphfall', plainOf());
    const w = build(def);
    const points = pointsOf('seraphfall', w);
    expect(points).toHaveLength(3);
    expect(points[1].at[2]).toBeCloseTo(MID, 6);
    const t = [0, 1].map(team =>
      points.map(p => {
        const [x, y, z] = p.at;
        // A building's point stands on its floor (the pad's deck); a bare one on the map's stone.
        if (!siteIn(def) || p.bare) {
          expect(seraphKeep(w, x, z, y), `${p.at}`).toBe(true);
        }
        expect(y).toBeGreaterThan(LEVEL.crust - 0.01);
        const steps = path(navOf(w), w, landingOf(w, team), p.at);
        const to = steps.at(-1)!.to;
        expect(Math.hypot(to[0] - x, to[2] - z)).toBeLessThan(1);
        expect(inPoint(p, { team, x: to[0], y: to[1], z: to[2], down: 0 })).toBe(true);
        return timeOf(navOf(w), w, landingOf(w, team), p.at);
      }),
    );
    const fair = (a: number, b: number) => Math.abs(a - b) / Math.max(a, b, SLACK / FAIR);
    expect(fair(t[0][0], t[1][2]), `${t}`).toBeLessThan(FAIR);
    expect(fair(t[0][2], t[1][0]), `${t}`).toBeLessThan(FAIR);
    expect(fair(t[0][1], t[1][1]), `${t}`).toBeLessThan(FAIR);
  });
});
