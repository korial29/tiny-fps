// The fort's weak spots (docs/INFILTRATION.md, The weak spots; the user, 2026-12-28: ways in "harder and more
// discreet"): with the real physics every class gets to each, breaks it and goes through, and by none of them
// before it is broken; nothing else leads over the wall; and against every round, sentry and pool of the map at
// once, each leaves a moment to break it neither seen, heard nor lit.
import { describe, expect, it } from 'vitest';
import { Sim } from '../../../test/pilot';
import { fly, go, leap } from '../../../test/routes';
import type { Leg } from '../../../test/routes';
import { DT, beats, cover, lights, nearest, pools, spots, squares } from '../../../test/stealth';
import { KITS, ROLE } from '../kit';
import { KEY } from '../types';
import { batter, setWeak, swingAt } from '../weak';
import { BLOWS, BLOW_HEARD } from '../weak/data';
import { build } from '../world';
import { CORBEL, CORNICE, GATE, WALL } from './data';
import type { Vec3 } from './data';
import { FORT } from './level';
import { PLACES } from './places';

const { entries, rounds, searchlights = [], weak = [] } = PLACES;
const CLASSES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });
const LOW = KEY.FORWARD | KEY.CROUCH;

interface Way {
  k: number;
  /** From the entry's `from` to the weak spot: the legs, then crouched along `yaw`. */
  legs: Leg[];
  yaw: number;
  /** Where he strikes from. */
  at: Vec3;
  /** The first floor behind it. */
  behind: Vec3;
}
const WAYS: Record<string, Way> = {
  wall: { k: 0, legs: [], yaw: Math.PI / 2, at: [35.45, 0, 0.2], behind: [33.2, 0, 0.5] },
  window: {
    k: 1,
    legs: [
      leap([-37.2, 18], [-35.4, 18], CORBEL.y, { sprint: false }),
      leap([-35.4, 17.8], [-35.4, 14.8], CORNICE.y, { sprint: false }),
      go(-35.42, 10.2, CORNICE.y, false),
    ],
    yaw: -Math.PI / 2,
    at: [-35.42, 5, 10.2],
    behind: [-33.5, 4, 10.5],
  },
  sewer: {
    k: 2,
    legs: [],
    yaw: -Math.PI / 2,
    at: [-21.2, -1.9, -27.2],
    behind: [-19.5, -1.9, -27.2],
  },
};

describe('the fort: its weak spots', () => {
  it('are three, each of a size a body goes through and a blow meets', () => {
    expect(weak.map(s => s.kind)).toEqual(['wall', 'window', 'grate']);
    for (const { kind, min, max } of weak) {
      const [x, y, z] = [0, 1, 2].map(i => max[i] - min[i]);
      expect(x, kind).toBeGreaterThanOrEqual(0.3 - 1e-6);
      expect(x, kind).toBeLessThanOrEqual(1);
      expect(z, kind).toBeGreaterThanOrEqual(1.2);
      expect(y, kind).toBeGreaterThanOrEqual((kind === 'grate' ? 1 : 1.9) - 1e-6);
    }
  });

  it.each(CLASSES)('lets a %s through each once he has broken it, and not before', (_, role) => {
    for (const [name, { k, legs, yaw }] of Object.entries(WAYS)) {
      const w = build(FORT);
      const { from, to } = entries.find(e => e.name === name)!;
      const s = Sim.at(w);
      s.kit = KITS[role];
      s.put(...from, yaw);
      expect(fly(s, legs).failed, name).toBeUndefined();
      // On as far as it lets him, low.
      s.run(name === 'sewer' ? 1500 : 200, LOW, yaw);
      const stopped = s.p.x;
      s.run(60, KEY.FORWARD | KEY.SPRINT, yaw);
      s.run(30, LOW, yaw);
      expect(Math.abs(s.p.x - stopped), `${name}, shut`).toBeLessThan(0.02);
      // His fists, the shortest of what he strikes with.
      Object.assign(s.p, { fists: true, blade: true, cut: 0 });
      for (let n = 1; n <= BLOWS[weak[k].kind]; n++) {
        expect(swingAt(w, s.p, s.kit), `${name}, blow ${n}`).toBe(k);
        expect(batter(w, k)).toBe(n === BLOWS[weak[k].kind]);
      }
      Object.assign(s.p, { fists: false, blade: false });
      s.hard = 0;
      const way = Math.sign(to[0] - from[0]);
      expect(
        s.until(p => (p.x - to[0]) * way > -0.4, LOW, yaw, 900),
        `${name}, open`,
      ).toBeGreaterThan(0);
      s.settle();
      expect(Math.abs(s.p.y - to[1]), name).toBeLessThan(0.5);
      // Down from the sill, or up out of the pit, without a noise.
      expect(s.hard, name).toBeLessThan(9);
    }
  });

  it.each(CLASSES)('keep a %s out while they hold, wherever he jumps from', (_, role) => {
    const w = build(FORT);
    const outside: Vec3[] = [
      ...[-30, -22, -16, -8, -2, 4, 10, 16, 22, 26].map((z): Vec3 => [-37, 0, z]),
      ...[-8, -4, 0.2, 4, 10, 18, 26, 32].map((z): Vec3 => [37, 0, z]),
      ...[-32, -24, -12, 10, 20, 32].map((x): Vec3 => [x, 0, 37]),
      [-35.4, CORBEL.y, 18],
      [-35.4, CORNICE.y, 9],
      [-35.4, CORNICE.y, 10.2],
      [-35.4, CORNICE.y, 12.6],
      [-35.4, CORNICE.y, 15],
      [-39.6, 1.5, 7],
      [-38.4, 1.3, 19.6],
    ];
    for (const at of outside) {
      for (let i = 0; i < 8; i++) {
        const s = Sim.at(w);
        s.kit = KITS[role];
        const yaw = (i * Math.PI) / 4;
        s.put(...at, yaw);
        for (let t = 0; t < 200; t++) {
          s.step(KEY.FORWARD | KEY.SPRINT | (t % 14 < 5 ? KEY.JUMP : 0), yaw);
          const { x, z } = s.p;
          if (x > GATE.x0 && x < GATE.x1 && z > 0 && z < WALL.out) {
            // In by the gate, the open way.
            break;
          }
          expect(
            Math.max(Math.abs(x), Math.abs(z)) > WALL.half + 0.3,
            `${at} yaw ${i} tick ${t}: ${x}, ${s.p.y}, ${z}`,
          ).toBe(true);
        }
      }
    }
  });
});

/** Every guard of the map at once on his round, and the sentries. */
const shut = build(FORT);
const open = build(FORT);
weak.forEach((_, k) => setWeak(open, k, 0, true));
const guards = [
  ...rounds.map(r => beats(shut, r)),
  ...searchlights.map(({ post: [x, y, z, yaw] }) => beats(shut, { points: [[x, y, z]], yaw })),
];
const ways = searchlights.map(l => pools(l.sweep));
/** Ten minutes. */
const TICKS = Math.round(600 / DT);
/** For each tick of them, whether nobody sees nor hears him at `at` as he strikes `kind`, nor would see him as it opens, nor would he be lit behind it. */
const free = ({ k, at, behind }: Way): boolean[] => {
  const { kind } = weak[k];
  const far = BLOW_HEARD[kind][0];
  return Array.from(
    { length: TICKS },
    (_, t) =>
      guards.every(r => {
        const g = r[t % r.length];
        return (
          Math.hypot(...g.at.map((v, i) => v - at[i])) > far &&
          ![at, behind].some(p => spots(shut, g, p) || spots(open, g, p))
        );
      }) &&
      !searchlights.some((l, i) =>
        [at, behind].some(p => lights(open, l.at, ways[i][t % ways[i].length], l.r, p)),
      ),
  );
};

describe('the fort: the moment to break in', () => {
  const all = squares(shut, [-50, 50, -35, 50]);

  it.each(Object.entries(WAYS))('is at least 4 s long at the %s, and comes back', (_, way) => {
    const runs = free(way)
      .map(v => (v ? '.' : 'x'))
      .join('')
      .split('x')
      .map(s => s.length * DT)
      .filter(s => s >= 4);
    // One a minute at the least, for a patient player.
    expect(runs.length).toBeGreaterThanOrEqual(10);
  });

  it.each(Object.entries(WAYS))(
    'is not all the time: a round or a pool goes by the %s',
    (_, way) => {
      expect(free(way).filter(v => !v).length).toBeGreaterThan(0.05 * TICKS);
    },
  );

  it.each(Object.entries(WAYS))('leads to cover within 3 m behind the %s', (_, { behind }) => {
    expect(cover(shut, all[nearest(all, behind)])).toBeLessThanOrEqual(3);
  });
});
