// The way up through the caves (docs/CAVES.md) with the real physics, for each class: from the pit to the daylight,
// back up from the two falls; and no way round a part nor a weapon.
import { describe, expect, it } from 'vitest';
import { cleared } from '../../../test/caves';
import { Sim, toward } from '../../../test/pilot';
import { fly } from '../../../test/routes';
import { swimTo } from '../../../test/swim';
import { PACK_R } from '../constants/guns';
import { KITS, ROLE } from '../kit';
import { navOf, path } from '../nav';
import { KEY } from '../types';
import { build } from '../world';
import { SWUM } from './drowned.data';
import { carving, NX, NZ, spanAt } from './layout';
import { CAVES } from './level';
import { CELL, ROCK } from './map.data';
import { CAVES_PLACES } from './places';
import { PART } from './types';
import type { Vec3, Zone } from './types';

const CLASSES = Object.entries({ marine: ROLE.MARINE, ninja: ROLE.NINJA, hunter: ROLE.HUNTER });
const { parts, finds, exit } = CAVES_PLACES;
// With the wall of eggs down: how it shuts the nest is room/caves/eggs.test.ts.
const w = cleared(build(CAVES));
const mesh = navOf(w);
const inside = ({ min, max }: Zone, p: { x: number; y: number; z: number }) =>
  p.x >= min[0] &&
  p.x <= max[0] &&
  p.y >= min[1] &&
  p.y <= max[1] &&
  p.z >= min[2] &&
  p.z <= max[2];
const at3 = (p: readonly number[]) => p.slice(0, 3) as Vec3;

/** Follows the bots' way to `to`: walking it, flying its leaps. `on` sees each place he comes to. */
const follow = (s: Sim, to: Vec3, on?: (s: Sim) => void) => {
  for (const { to: q, leg } of path(mesh, w, [s.p.x, s.p.y, s.p.z], to)) {
    if (leg) {
      const { failed } = fly(s, [leg]);
      expect(failed && `${failed.at}`, `the leap to ${q}`).toBeUndefined();
    } else {
      const n = s.until(
        p => (on?.(s), Math.hypot(p.x - q[0], p.z - q[2]) < 0.3),
        KEY.FORWARD,
        p => toward(p.x, p.z, q[0], q[2]),
        900,
      );
      expect(n, `to ${q}: stopped at ${s.p.x}, ${s.p.y}, ${s.p.z}`).toBeGreaterThanOrEqual(0);
    }
    on?.(s);
  }
  s.settle();
};
/** Through the drowned tunnel, from its shore to the cavern's floor. */
const swim = (s: Sim, on: (s: Sim) => void) => {
  for (const to of SWUM) {
    for (let k = 0; Math.hypot(s.p.x - to[0], s.p.z - to[2]) > 0.6; k++) {
      expect(k, `swimming to ${to}: ${s.p.x} ${s.p.y} ${s.p.z}`).toBeLessThan(600);
      const { yaw, pitch } = swimTo(s.p, to);
      s.step(KEY.FORWARD, yaw, pitch);
      on(s);
    }
  }
  s.settle();
};
const runner = (role: number, from: readonly number[]) => {
  const s = Sim.at(w);
  s.kit = KITS[role];
  return s.put(from[0], from[1], from[2], from[3] ?? 0);
};

describe.each(CLASSES)('the caves: the way up of a %s', (_, role) => {
  it('goes from the pit to the daylight, part after part', () => {
    const s = runner(role, parts[0].back);
    let part = 0;
    const seen = (r: Sim) => {
      const next = parts[part + 1]?.enter;
      part += next && inside(next, r.p) ? 1 : 0;
    };
    const backs = parts.slice(1).map(p => at3(p.back));
    const crystals = backs[PART.CRYSTALS - 1];
    for (const to of [...backs, parts.at(-1)!.goal]) {
      // The drowned tunnel lies between: no way of the bots' goes through it.
      if (to === crystals) {
        follow(s, [...SWUM[0]], seen);
        swim(s, seen);
      }
      follow(s, to, seen);
    }
    expect(part).toBe(parts.length - 1);
    expect(inside(exit, s.p)).toBe(true);
    // Not a fall that hurts on the way.
    expect(s.hard).toBeLessThan(12);
  });

  it('takes a fall into the stream or the chasm back to the way', () => {
    for (const [from, to] of [
      [
        [-20, 0, -26],
        [-17, 5, -9.4],
      ],
      [
        [-4, -5, 22],
        [-1, 0.5, 48],
      ],
      [
        [9, 20, 30],
        [0, 20.75, 34.6],
      ],
    ] as [number[], Vec3][]) {
      const s = runner(role, from);
      const y = spanAt(from[0], from[1] + 1, from[2])![0];
      s.put(from[0], y, from[2]);
      follow(s, [to[0], spanAt(to[0], to[1] + 1, to[2])![0], to[2]]);
      expect(Math.hypot(s.p.x - to[0], s.p.z - to[2])).toBeLessThan(1);
    }
  });

  it('cannot cross the chasm: his longest leap falls short', () => {
    for (const z of [22, 24, 26]) {
      const s = runner(role, [9.6, spanAt(9.6, 4, z)![0], z, Math.PI / 2]);
      s.until(p => p.x < 7.4, KEY.FORWARD | KEY.SPRINT, Math.PI / 2, 120);
      s.until(
        p => p.ground && s.inputs.length > 60 && p.y < 2,
        (p, k) =>
          KEY.FORWARD |
          KEY.SPRINT |
          (k % 40 < 2 || (p.vy < 0 && k % 2) ? KEY.JUMP : 0) |
          (k === 30 ? KEY.DASH : 0),
        Math.PI / 2,
        400,
      );
      expect(s.p.y, `from z ${z}: ${s.p.x}`).toBeLessThan(0);
      expect(s.p.x).toBeGreaterThan(-15);
    }
  });
});

/** The highest edge any class gets onto from a floor: the ninja's two jumps and his hands (metres, a little over). */
const UP = 6.5;

describe('the caves: one way up', () => {
  const { air } = carving();
  const at = (x: number, z: number) =>
    Math.floor((z - ROCK.z[0]) / CELL) * NX + Math.floor((x - ROCK.x[0]) / CELL);
  /** Whether a crouched body gets through the air from the start to the daylight, up whatever one climbs, but for what is `barred`. */
  const through = (barred: (x: number, z: number, lo: number, hi: number) => boolean) => {
    const seen = new Set<string>();
    const id = (i: number, n: number) => `${i}:${n}`;
    const [a, b] = [parts[0].back, parts.at(-1)!.goal];
    const todo: [number, number][] = [[at(a[0], a[2]), 0]];
    while (todo.length) {
      const [i, n] = todo.pop()!;
      const [lo, hi] = air[i][n];
      const [x, z] = [
        ROCK.x[0] + ((i % NX) + 0.5) * CELL,
        ROCK.z[0] + (Math.floor(i / NX) + 0.5) * CELL,
      ];
      if (seen.has(id(i, n)) || barred(x, z, lo, hi)) {
        continue;
      }
      seen.add(id(i, n));
      if (i === at(b[0], b[2]) && lo <= b[1] && hi > b[1]) {
        return true;
      }
      // Out by the holes to the sky is no way.
      if (hi >= ROCK.y[1] && lo < 33.5) {
        continue;
      }
      for (const j of [i - 1, i + 1, i - NX, i + NX]) {
        if (j >= 0 && j < NX * NZ) {
          air[j].forEach(
            ([p, q], m) =>
              p - lo <= UP && Math.min(hi, q) - Math.max(lo, p) >= 0.9 && todo.push([j, m]),
          );
        }
      }
    }
    return false;
  };

  it('leads from the pit to the daylight', () => {
    expect(through(() => false)).toBe(true);
  });

  it.each(finds.filter(f => f.kind === 'first' || f.kind === 'second'))(
    'has no way round the $kind weapon',
    ({ at: [x, y, z] }) => {
      // A square whose middle is past PACK_R but whose body could stand in reach is still a way round.
      expect(
        through((a, b, lo) => Math.abs(lo - y) < 2 && Math.hypot(a - x, b - z) <= PACK_R),
      ).toBe(false);
    },
  );

  it.each([1, 2, 3, 4, 5])('has no way round the part %i', k => {
    const { min, max } = parts[k].enter!;
    expect(
      through(
        (x, z, lo, hi) =>
          x >= min[0] &&
          x <= max[0] &&
          z >= min[2] &&
          z <= max[2] &&
          lo >= min[1] &&
          hi - 0.9 <= max[1],
      ),
    ).toBe(false);
  });
});
