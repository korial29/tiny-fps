// The marine's sabre and shield of light in motion: a body's range and nothing through anything, for the man and the woman, as
// others see him and in his own eyes; the edge ahead of every cut; his view kept clear.
import { beforeAll, describe, expect, it } from 'vitest';

import { STILL, eyeHeight } from '../../../shared/physics';
import { createBody } from '../../body/create';
import { basis, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { measure } from '../../pose/report/angles';
import type { Solved } from '../../pose/report/angles';
import { HUMAN, MARGIN } from '../../pose/report/data';
import { GLADIUS_MOVES, bladeAt, clashes, shieldAt } from '../../pose/report/gladius';
import { load, play, replay } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import { SHIELD } from '../data';
import { seatAxes } from '../sword';
import { CUT } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { bare } from './bare';
import { borneOwn } from './pose';
import { boutOn, createBout, phaseOf, rebuffed, shielded } from './state';
import type { Bout } from './state';

interface Own {
  s: Solved;
  b: Bout;
  eye: Vec3;
  B: Vec3[];
}
/** A move in his own eyes. */
const own = (move: string, build: number, visit: (o: Own, i: number) => void) => {
  const body = createBody();
  body.wear(build);
  let b: Bout | undefined;
  replay({ role: 'marine', move, build, weapon: 'none' }, ({ i, p }) => {
    b ??= createBout(1, true, !GLADIUS_MOVES[move].draws);
    for (const [at, how] of GLADIUS_MOVES[move].sabre!) {
      if (at === i) {
        shielded(b, how);
      }
    }
    boutOn(b, p, 1 / 60);
    body.update(bare(p), 1 / 60);
    const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
    const { yaw, pitch } = p;
    body.lay({ w: 1, curls: b.curls, pose: from => borneOwn(from, b!, eye, yaw, pitch) });
    visit({ s: body.pose(eye, yaw, pitch, 0)!, b, eye, B: basis(yaw, pitch) }, i);
  });
};
/** `at` in his view, degrees to the right and up, and how far ahead. */
const seen = ({ eye, B }: Own, at: Vec3) => {
  const d = sub(at, eye);
  const [r, u, f] = B.map(a => dot(d, a));
  return [Math.atan2(r, f), Math.atan2(u, f)].map(a => (a * 180) / Math.PI).concat(f);
};
const CUTTING = ['gladslash', 'gladreturn', 'gladcleave', 'gladchain', 'gladchainback'];
const MOVES = Object.keys(GLADIUS_MOVES);

beforeAll(load);

describe.each([
  ['man', 0],
  ['woman', 1],
] as const)('the %s', (_, build) => {
  it.each(MOVES)('%s: as others see it', move => {
    const out = play({ role: 'marine', move, build, weapon: 'none' }).flatMap(f =>
      f.out.map(v => `${f.i} ${v.joint} ${v.dof} ${v.over.toFixed(2)}`),
    );
    expect(out).toEqual([]);
  });

  it.each(MOVES)('%s: the arms in his own eyes', move => {
    const out: string[] = [];
    own(move, build, ({ s, b }, i) => {
      for (const { joint, dof, deg } of measure(s)) {
        const [name] = joint.split('.');
        if (/shoulder|elbow|forearm|wrist|clavicle/.test(name)) {
          const [lo, hi] = HUMAN[name][dof] ?? [-Infinity, Infinity];
          if (deg < lo - MARGIN || deg > hi + MARGIN) {
            out.push(`${i} ${joint} ${dof} ${deg.toFixed(0)}`);
          }
        }
      }
      out.push(...clashes(s, b).map(v => `${i} ${v.joint} ${v.dof} ${v.over.toFixed(3)}`));
    });
    expect(out).toEqual([]);
  });

  // The user, 2026-12-31: "mind the wrist's line with the arm in first person, do not twist it".
  it.each(MOVES)('%s: the wrists in line with the forearms in his own eyes', move => {
    own(move, build, ({ s }, i) => {
      for (const { joint, dof, deg } of measure(s)) {
        if (joint.startsWith('wrist')) {
          expect(Math.abs(deg), `${i} ${joint} ${dof}`).toBeLessThan(36);
        }
      }
    });
  });

  it('leads every slash and return cut with the edge', () => {
    for (const move of CUTTING) {
      for (const view of ['seen', 'own']) {
        let last: Vec3 | undefined;
        const visit = (s: Solved, b: Bout) => {
          const [root, tip] = bladeAt(s, 1);
          const u = b.prog < 0 ? -1 : phaseOf(b.cut, b.prog);
          if (last && u > -0.3 && u < 0.18) {
            const g = unit(sub(tip, root));
            const way = sub(tip, last);
            const k = dot(way, g);
            const on = way.map((v, i) => v - g[i] * k) as Vec3;
            const { 1: edge } = seatAxes(s.rot[J.HAND_R]);
            expect(dot(unit(on), edge), `${move} ${view} at ${u.toFixed(2)}`).toBeGreaterThan(0.7);
          }
          last = tip;
        };
        if (view === 'own') {
          own(move, build, ({ s, b }) => visit(s, b));
        } else {
          replay({ role: 'marine', move, build, weapon: 'none' }, ({ s, bout }) => visit(s, bout!));
        }
      }
    }
  });
});

/** How steeply the point falls from his right to his left through the strike, degrees, and how far it goes across. */
const fall = (at: number[][]) => {
  const [a, b] = [at[0], at.at(-1)!];
  return [(Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI, a[0] - b[0]];
};
// The user, 2026-12-31: the slash was "not tilted enough toward the horizontal" (the plain click's, the steep one, fell by 46 degrees).
describe.each([
  ['man', 0],
  ['woman', 1],
] as const)('the slashes of the %s', (_, build) => {
  it.each(['gladslash', 'gladcleave', 'gladchain', 'gladchainback'])(
    '%s: wide, falling little',
    move => {
      for (const view of ['seen', 'own']) {
        const paths = new Map<number, number[][]>();
        const visit = (b: Bout, x: number, y: number) => {
          const u = b.prog < 0 ? -1 : phaseOf(b.cut, b.prog);
          if ((b.cut === CUT.RIGHT || b.cut === CUT.SLASH) && u > -0.1 && u < 0.23) {
            paths.set(b.cut, [...(paths.get(b.cut) ?? []), [x, y]]);
          }
        };
        if (view === 'own') {
          own(move, build, o => {
            const [x] = seen(o, bladeAt(o.s, 1)[1]);
            const d = sub(bladeAt(o.s, 1)[1], o.eye);
            visit(o.b, x, (Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180) / Math.PI);
          });
        } else {
          replay({ role: 'marine', move, build, weapon: 'none' }, ({ p, s, bout }) => {
            const d = sub(bladeAt(s, 1)[1], [p.x, p.y, p.z]);
            visit(bout!, dot(d, basis(p.yaw, 0)[0]), d[1]);
          });
        }
        expect(paths.size).toBeGreaterThan(0);
        for (const [cut, path] of paths) {
          const [deg, wide] = fall(path);
          expect(deg, `${view} ${cut}`).toBeGreaterThan(12);
          expect(deg, `${view} ${cut}`).toBeLessThan(26);
          expect(wide, `${view} ${cut}`).toBeGreaterThan(view === 'own' ? 60 : 0.9);
        }
      }
    },
  );
});

describe('his own view', () => {
  it('has the hilt under it when ready, the blade alone on the right, its flat partly to him', () => {
    own('gladready', 0, o => {
      const [root, tip] = bladeAt(o.s, 1);
      expect(seen(o, o.s.pos[J.HAND_R])[1]).toBeLessThan(-35);
      const [x, y] = seen(o, tip);
      expect(x).toBeGreaterThan(6);
      expect(x).toBeLessThan(35);
      expect(y).toBeGreaterThan(-15);
      const to = unit(sub(root, o.eye));
      expect(Math.abs(dot(seatAxes(o.s.rot[J.HAND_R])[0], to))).toBeGreaterThan(0.25);
      // The left forearm across him, near.
      const w = sub(o.s.pos[J.HAND_L], o.s.pos[J.CHEST]);
      expect(Math.hypot(w[0], w[2])).toBeLessThan(0.45);
    });
  });
  it.each([0, 1])('has the whole disc of the guard before him, his man over it (%i)', build => {
    own('gladguard', build, (o, i) => {
      if (i < 60) {
        return;
      }
      const [c, n, [r]] = shieldAt(o.s);
      expect(dot(n, o.B[2])).toBeGreaterThan(0.75);
      const up = cross(n, r);
      // The crosshair's own line passes the disc's plane outside its rim, with room to spare.
      const far = dot(sub(c, o.eye), n) / dot(o.B[2], n);
      const at = o.eye.map((v, j) => v + o.B[2][j] * far) as Vec3;
      expect(Math.hypot(...sub(at, c)), `frame ${i}`).toBeGreaterThan(SHIELD.r * 1.12);
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8;
        const rim = c.map(
          (v, j) => v + SHIELD.r * (Math.cos(a) * r[j] + Math.sin(a) * up[j]),
        ) as Vec3;
        const [x, y] = seen(o, rim);
        expect(Math.abs(x)).toBeLessThan(50);
        expect(Math.hypot(x, y)).toBeGreaterThan(1.5);
      }
    });
  });
});

it('replays the same, and no two players alike', () => {
  const take = () => {
    const out: number[][] = [];
    replay({ role: 'marine', move: 'gladall', weapon: 'none' }, ({ s, i }) => {
      if (i % 10 === 0) {
        out.push([...s.pos[J.HAND_R], ...s.rot[J.HAND_R]]);
      }
    });
    return out;
  };
  expect(take()).toEqual(take());
  const v = [1, 2].map(id => {
    const b = createBout(id, false, true);
    replay({ role: 'marine', move: 'gladready', frames: 5, weapon: 'none' }, ({ p }) =>
      boutOn(b, p, 1 / 60),
    );
    return b.v;
  });
  expect(v[0]).not.toEqual(v[1]);
});

it('springs his shield open for a laser parried with his guard down, and shuts it', () => {
  const lit: number[] = [];
  own('gladdeflect', 0, ({ b }) => lit.push(b.shield));
  expect(lit[29]).toBe(0);
  expect(Math.max(...lit.slice(30, 42))).toBeGreaterThan(0.9);
  expect(lit.at(-1)).toBe(0);
});

// Parried before any cut had met his shield, his whole body was NaN until the sabre was away, and the
// bolt of a Tesla gun taken meanwhile threw (2027-01-01).
describe.each([
  ['as others see him', false],
  ['in his own eyes', true],
] as const)('his cut thrown aside before his shield ever met one, %s', (_, mine) => {
  it.each(['parried', 'rebuffed'] as const)('%s: he stays whole', how => {
    const b = createBout(2, mine, true);
    const p = { ...STILL, id: 2, wield: true, ground: true, cut: CUT.SLASH } as PlayerState;
    boutOn(b, p, 1 / 60, { prog: 0.3, cut: CUT.SLASH });
    const held = [...b.v];
    if (how === 'rebuffed') {
      rebuffed(b);
    }
    const stun = how === 'parried' ? 47 : 0;
    let off = 0;
    for (let i = 0; i < 90; i++) {
      boutOn(b, { ...p, stun: Math.max(0, stun - i) }, 1 / 60, { prog: -1, cut: CUT.SLASH });
      expect(b.v.every(Number.isFinite), `frame ${i}`).toBe(true);
      off = Math.max(off, ...b.v.map((v, j) => Math.abs(v - held[j])));
    }
    expect(b.met).toBe(Infinity);
    expect(off).toBeGreaterThan(0);
  });
});
