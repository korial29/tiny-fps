import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { GALE, HANDS, KAZE_BOX, SHRINE_BOX } from '../../shared/boss/kaze/data';
import { ACT, PHASE } from '../../shared/boss/data';
import { ROLE } from '../../shared/kit';
import { STILL, spawn } from '../../shared/physics';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import type { PlayerState } from '../../shared/types';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { STRIDE, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { axis } from '../rig';
import type { Quat } from '../rig';
import { BLADES } from './blade';
import { BENT, GRIP, JOINT, JOINTS, POINTS } from './data/joints';
import { GHOST } from './data/paint';
import { LODS, bladeCount, counted, kazeSteps, shrineCount } from './draw';
import { loadKaze } from './kit';
import { carried, fallen, hinged, solveKaze, standing } from './pose';
import type { KazePose } from './pose';
import { LOOKS, kazeOf, setKaze, setShrine, shrineOf, tellKaze } from './state';

const world = build(MAPS.highline);
/** Runner 1 drawn at the level `lod`: his vertices from his feet. */
const drawn = (lod: number) => {
  const p: PlayerState = { ...STILL, ...spawn(0, world, 0, 0), id: 1, yaw: 0 };
  const book = new Map<number, Runner>();
  const roles = new Map([[1, { role: ROLE.MARINE }]]);
  animate(book, [p], 1 / 60, world, undefined, [], new Map([[1, 0]]), roles);
  const r = book.get(1)!;
  const out: number[] = [];
  soldier(out, r, [0.23, 0.42, 0.89], lod, false, false);
  const at = [r.p.x, r.p.y, r.p.z];
  return Array.from({ length: out.length / STRIDE }, (_, i) => {
    const v = out.slice(i * STRIDE, (i + 1) * STRIDE);
    return v.map((x, c) => (c < 3 ? x - at[c] : x));
  });
};
const her = (lod: number, n: number, pose?: KazePose) => {
  setKaze(1, LOOKS[n], pose);
  return drawn(lod);
};
const sum = (n: number, q: number) => counted(LOOKS[n], q).reduce((t, [, v]) => t + v, 0);
const least = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
const most = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
const sound = (v: number[][]) => {
  expect(v.length).toBeGreaterThan(100);
  expect(v.length % 3).toBe(0);
  expect(v.every(x => x.every(Number.isFinite))).toBe(true);
  expect(v.every(x => Math.abs(Math.hypot(x[3], x[4], x[5]) - 1) < 0.01)).toBe(true);
};

beforeAll(loadKaze);
afterEach(() => {
  setKaze(undefined);
  setShrine(1);
});

describe('Kazehime', () => {
  it('is drawn whole in each look at each level, and fallen', () => {
    for (const lod of LODS) {
      for (const n of LOOKS.keys()) {
        sound(her(lod, n));
      }
      sound(her(lod, 1, fallen()));
    }
  });

  it('is as tall as the body that is hit, her hands where her blades leave', () => {
    // Her circle turns behind her: it is not her.
    const y = her(1, 1)
      .filter(v => v[2] < 0.5)
      .map(v => v[1]);
    const mask = her(1, 1)
      .filter(v => Math.abs(v[0]) < 0.25 && v[2] < 0.1)
      .map(v => v[1]);
    expect(Math.abs(most(mask) - KAZE_BOX[1])).toBeLessThan(0.15);
    expect(least(y)).toBeGreaterThan(-0.02);
    expect(least(y)).toBeLessThan(0.1);
    expect(GRIP[1]).toBeCloseTo(HANDS, 5);
  });

  it('keeps her trunk and her robe in the cylinder that is hit', () => {
    const v = her(1, 1).filter(
      // Under her fans, ahead of her circle.
      ([x, y]) => y > 0.7 && y < 1.2 && Math.abs(x) < 0.3,
    );
    const ahead = v.map(([x, , z]) => (z < 0 ? Math.hypot(x, z) : 0));
    expect(most(ahead)).toBeLessThan(KAZE_BOX[0]);
  });

  it('is seen through while a shrine stands, and lit in the eye alone', () => {
    const share = (n: number, on: (v: number[]) => boolean) => {
      const v = her(1, n);
      return v.filter(on).length / v.length;
    };
    expect(share(0, v => v[8] === GHOST.layer)).toBeGreaterThan(0.95);
    expect(share(1, v => v[8] === GHOST.layer)).toBe(0);
    const lit = (v: number[]) => v[8] === -2;
    expect(share(2, lit)).toBeGreaterThan(share(1, lit) * 2);
    expect(share(3, lit)).toBe(0);
  });

  it('holds its counts of vertices', () => {
    for (const n of LOOKS.keys()) {
      expect(sum(n, 0)).toBeLessThanOrEqual(15_000);
      expect(sum(n, 1)).toBeLessThanOrEqual(50_000);
      expect(sum(n, 2)).toBeLessThanOrEqual(120_000);
    }
    for (const n of [0, 1, 2]) {
      expect(shrineCount(n, 2)).toBeLessThanOrEqual(12_000);
      expect(shrineCount(n, 0)).toBeLessThan(1_500);
    }
    for (const kind of BLADES) {
      expect(bladeCount(kind, 2)).toBeLessThan(4_000);
    }
  });

  it('has its joints a parent first, at rest where they are listed', () => {
    const s = solveKaze(standing(), [0, 0, 0], 0);
    JOINTS.forEach(({ parent, at }, j) => {
      expect(parent).toBeLessThan(j);
      expect(s.pos[j].map(v => +v.toFixed(6))).toEqual(at.map(v => +v.toFixed(6)));
    });
    for (const { j, pts } of BENT) {
      expect(pts.length).toBe(j.length + 1);
      j.forEach((k, i) => expect(Math.hypot(...sub(JOINTS[k].at, pts[i]))).toBeLessThan(1e-9));
    }
  });

  it('bends its cloth with no seam: a turned joint opens no gap between two pieces', () => {
    // Each vertex of the under-robe that two pieces share at rest is still shared once bent.
    const rot: Quat[] = [];
    BENT.forEach(({ j }) =>
      j.forEach((k, i) => (rot[k] = axis(i % 2 ? [1, 0, 0] : [0, 0, 1], 0.35))),
    );
    const [rest, bent] = [her(1, 1), her(1, 1, { rot })];
    const seen = new Map<string, number>();
    let shared = 0;
    let worst = 0;
    rest.forEach((v, i) => {
      if (v[8] === -1.45 || v[8] < -1.4) {
        return;
      }
      const key = v.map(x => x.toFixed(5)).join();
      const was = seen.get(key);
      if (was === undefined) {
        seen.set(key, i);
      } else {
        shared++;
        worst = Math.max(
          worst,
          Math.hypot(...sub(bent[i].slice(0, 3) as Vec3, bent[was].slice(0, 3) as Vec3)),
        );
      }
    });
    expect(shared).toBeGreaterThan(5_000);
    expect(worst).toBeLessThan(0.004);
  });

  it('opens her hands on a positive turn, on both sides', () => {
    for (const [tips, fan, s] of [
      [JOINT.TIPS_R, POINTS.handR.at, 1],
      [JOINT.TIPS_L, POINTS.handL.at, -1],
    ] as const) {
      const rot: Quat[] = [];
      rot[tips] = hinged(tips, 50);
      const inside: Vec3 = [fan[0] - 0.034 * s, fan[1] + 0.01, fan[2]];
      const at = (r: KazePose['rot']) => carried(solveKaze({ rot: r }, [0, 0, 0], 0), tips, inside);
      expect(Math.hypot(...sub(at(rot), fan))).toBeGreaterThan(
        Math.hypot(...sub(at([]), fan)) + 0.01,
      );
    }
  });

  it('has shrines in place of soldiers, as big as what is hit, and is nobody else', () => {
    const plain = drawn(3).flat();
    for (const n of [0, 1, 2]) {
      setShrine(1, n);
      const v = drawn(3);
      sound(v);
      expect(most(v.map(p => p[1]))).toBeLessThan(SHRINE_BOX[1] + 0.02);
      if (n === 0) {
        expect(most(v.map(p => p[1]))).toBeGreaterThan(SHRINE_BOX[1] - 0.12);
      }
      expect(most(v.map(p => Math.hypot(p[0], p[2])))).toBeLessThan(SHRINE_BOX[0] * 1.35);
    }
    setShrine(1);
    expect(drawn(3).flat()).toEqual(plain);
  });

  it('takes its look from what the fight tells', () => {
    const boss = (phase: number, act: number, hp: number[]) => ({
      phase,
      ...{ act, t: 0, hp: 300 },
      kaze: {
        round: 1,
        shrines: hp.map((h, i) => ({ id: h ? 5 + i : -1, priest: -1, hp: h })),
        gales: [],
        drafts: [],
      },
    });
    tellKaze(1, boss(PHASE.SUMMONING, ACT.FIGHT, [24, 9, 0]));
    expect(kazeOf(1)).toBe(LOOKS[0]);
    expect([5, 6, 7].map(shrineOf)).toEqual([0, 1, undefined]);
    tellKaze(1, boss(PHASE.SUMMONING, ACT.FALLEN, [0, 0, 0]));
    expect(kazeOf(1)).toBe(LOOKS[1]);
    tellKaze(1, boss(PHASE.EYE, ACT.WHEEL, []));
    expect(kazeOf(1)).toBe(LOOKS[2]);
    tellKaze(undefined, undefined);
    expect(kazeOf(1)).toBeUndefined();
    expect(GALE.WHEEL in BLADES).toBe(false);
  });
});

if (process.env.KAZE_BENCH) {
  it('times its steps', () => {
    const t = kazeSteps().map(step => {
      const at = performance.now();
      step();
      return performance.now() - at;
    });
    const say = (...x: unknown[]) => process.stderr.write(JSON.stringify(x) + '\n');
    say(
      'steps',
      t.length,
      'all',
      t.reduce((a, b) => a + b, 0),
      'longest',
      t
        .map((x, i) => [x, i])
        .sort((a, b) => b[0] - a[0])
        .slice(0, 5),
    );
    for (const n of LOOKS.keys()) {
      say(n, [0, 1, 2].map(q => sum(n, q)).join(' '));
    }
    for (const q of [0, 1, 2]) {
      say(
        q,
        counted(LOOKS[1], q),
        [0, 1, 2].map(n => shrineCount(n, q)),
        BLADES.map(k => bladeCount(k, q)),
      );
    }
  });
}
