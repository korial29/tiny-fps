import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { BEAM, DREAD_BOX } from '../../shared/boss/dread/data';
import { ROLE } from '../../shared/kit';
import { STILL, spawn } from '../../shared/physics';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import type { PlayerState } from '../../shared/types';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { STRIDE, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import { FINGERS, JOINT, JOINTS, POINTS, inFist } from './data/joints';
import { LODS, counted, dreadSteps } from './draw';
import { dreadKit, loadDread } from './kit';
import { carried, hinged, solveDread, standing } from './pose';
import type { DreadPose } from './pose';
import { LOOKS, setDread } from './state';

const world = build(MAPS.highline);
/** Runner 1 drawn at the level `lod`, as the Dreadnought in its look `n` or as himself: his vertices from his feet. */
const drawn = (lod: number, n?: number) => {
  setDread(n === undefined ? undefined : 1, LOOKS[n ?? 0]);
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
const sum = (n: number, q: number) => counted(LOOKS[n], q).reduce((t, [, v]) => t + v, 0);

beforeAll(loadDread);
afterEach(() => setDread(undefined));

describe('the Dreadnought', () => {
  it('is drawn whole in each look at each level', () => {
    for (const lod of LODS) {
      for (const n of LOOKS.keys()) {
        const v = drawn(lod, n);
        expect(v.length % 3).toBe(0);
        expect(v.every(x => x.every(Number.isFinite))).toBe(true);
        expect(v.every(x => Math.abs(Math.hypot(x[3], x[4], x[5]) - 1) < 0.01)).toBe(true);
      }
    }
  });

  it('stands as tall as the body that is hit, on its feet', () => {
    const y = drawn(1, 0).map(v => v[1]);
    const [top, foot] = [y.reduce((a, b) => Math.max(a, b)), y.reduce((a, b) => Math.min(a, b))];
    expect(Math.abs(top - DREAD_BOX[1])).toBeLessThan(0.08);
    expect(Math.abs(foot)).toBeLessThan(0.02);
  });

  it('keeps its legs and its hull in the cylinder that is hit', () => {
    // Under the guns and over the feet; the arms stand out.
    const v = drawn(1, 0).filter(([x, y]) => y > 0.5 && y < 1.3 && Math.abs(x) < 0.9);
    expect(v.length).toBeGreaterThan(1000);
    expect(v.map(([x, , z]) => Math.hypot(x, z)).reduce((a, b) => Math.max(a, b))).toBeLessThan(
      DREAD_BOX[0],
    );
  });

  it('burns less once dead: no light left on it', () => {
    const lit = (n: number) => drawn(1, n).filter(v => v[8] === -2 && v[6] > 0.4).length;
    expect(lit(0)).toBeGreaterThan(100);
    expect(lit(2)).toBeGreaterThan(lit(0));
    expect(lit(4)).toBe(0);
  });

  it('holds its counts of vertices', () => {
    for (const n of LOOKS.keys()) {
      expect(sum(n, 0)).toBeLessThanOrEqual(15_000);
      expect(sum(n, 1)).toBeLessThan(50_000);
      expect(sum(n, 2)).toBeLessThan(120_000);
    }
  });

  it('has its joints a parent first, named as they are listed', () => {
    expect(JOINTS.length).toBe(Object.keys(JOINT).length);
    JOINTS.forEach(({ parent, at }, j) => {
      expect(parent).toBeLessThan(j);
      expect(solveDread(standing(), [0, 0, 0], 0).pos[j].map(v => +v.toFixed(6))).toEqual(
        at.map(v => +v.toFixed(6)),
      );
    });
  });

  it('shuts its fist and opens its racks on a positive turn, and squats its lens to the laser', () => {
    const at = (rot: DreadPose['rot'], on: number, p: Vec3, lift?: Vec3) =>
      carried(solveDread({ rot, lift }, [0, 0, 0], 0), on, p);
    for (const [i, deg] of FINGERS.entries()) {
      const j = JOINT.FINGER_A + 2 * i;
      const rot: Quat[] = [];
      rot[j] = hinged(j, 20);
      const [tip, axis] = [inFist([0.1, 0.97], deg), inFist([0, 0.97], deg)];
      const [open, shut] = [[], rot].map(r => at(r, j + 1, tip));
      expect(Math.hypot(...sub(shut, axis))).not.toBeCloseTo(Math.hypot(...sub(open, axis)), 2);
      expect(dot(sub(shut, open), sub(axis, tip))).toBeGreaterThan(0);
    }
    const rot: Quat[] = [];
    rot[JOINT.DOOR_R] = hinged(JOINT.DOOR_R, 60);
    expect(at(rot, JOINT.DOOR_R, [0.72, 3.45, -0.42])[2]).toBeLessThan(-0.7);
    expect(at([], JOINT.HULL, POINTS.lens.at, [0, -0.7, 0])[1]).toBeCloseTo(BEAM.y, 5);
  });

  it('gives its torn plates, and is nobody else', () => {
    for (const i of [0, 1, 2]) {
      const v = dreadKit.torn!(i, 1);
      const at = [0, 1, 2].map(c => {
        const x = v.filter((_, k) => k % STRIDE === c);
        return (x.reduce((a, b) => Math.min(a, b)) + x.reduce((a, b) => Math.max(a, b))) / 2;
      });
      expect(Math.hypot(...at)).toBeLessThan(0.1);
    }
    const plain = drawn(3).flat();
    drawn(3, 0);
    expect(drawn(3).flat()).toEqual(plain);
  });
});

if (process.env.DREAD_BENCH) {
  it('times its steps', () => {
    const t = dreadSteps().map(step => {
      const at = performance.now();
      step();
      return performance.now() - at;
    });
    process.stderr.write(
      JSON.stringify([
        'steps',
        t.length,
        'all',
        t.reduce((a, b) => a + b, 0),
        'longest',
        Math.max(...t),
      ]) + '\n',
    );
    for (const n of LOOKS.keys()) {
      process.stderr.write(JSON.stringify([n, [0, 1, 2].map(q => sum(n, q)).join(' ')]) + '\n');
    }
    process.stderr.write(
      JSON.stringify([counted(LOOKS[2], 2), counted(LOOKS[2], 1), counted(LOOKS[0], 0)]) + '\n',
    );
  });
}
