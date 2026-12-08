import { beforeAll, describe, expect, it } from 'vitest';
import { move, spawn } from '../../shared/physics';
import { ROOFTOPS } from '../../shared/map';
import { build } from '../../shared/world';
import { KITS, ROLE } from '../../shared/kit';
import { loadClasses } from '../classes/kit';
import { loadWeapons } from '../weapons/kit';
import { JOINT as J } from '../rig';
import { createBody } from './create';
import { keepWrist } from './wrist';
import { EXTEND, FLEX, RADIAL, ULNAR } from './data/wrist';

const deg = (r: number) => (r * 180) / Math.PI;
type Q = number[];
const conj = (q: Q) => [-q[0], -q[1], -q[2], q[3]];
const mul = (a: Q, b: Q) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const rotv = (q: Q, v: number[]) => {
  const p = mul(mul(q, [...v, 0]), conj(q));
  return [p[0], p[1], p[2]];
};

// [name, role, build, flags]
const SETUPS: [string, number, number, object][] = [
  ['pistol', ROLE.MARINE, 0, {}],
  ['rifle', ROLE.MARINE, 0, { rifled: true }],
  ['rail', ROLE.MARINE, 0, { railed: true }],
  ['rocket', ROLE.MARINE, 0, { rocketed: true }],
  ['hunter pistol', ROLE.HUNTER, 0, { sided: true, side: 12, sideMag: 12 }],
  ['hunter rocket', ROLE.HUNTER, 0, { rocketed: true }],
  ['ninja bow', ROLE.NINJA, 0, {}],
];

/** The right wrist's bend (extension -, flexion +; ulnar -, radial +), degrees, standing at `pd` pitch. */
const wristAt = (role: number, bld: number, flags: object, pd: number) => {
  const world = build({ ...ROOFTOPS, armor: true } as typeof ROOFTOPS);
  const p = spawn(1, world, 0, 0, KITS[role]);
  Object.assign(p, { x: 21, y: 10, z: 75.5, yaw: 0, vx: 0, vy: 0, vz: 0 });
  Object.assign(p, { fists: false, ammo: 12, wield: false, ...flags });
  const b = createBody(world);
  b.wear(bld, undefined, role === ROLE.NINJA, false, role === ROLE.HUNTER);
  const pitch = (pd * Math.PI) / 180;
  for (let t = 0; t < 60; t++) {
    move(p, { seq: t, keys: 0, yaw: 0, pitch }, world, 0, [], KITS[role]);
    b.update(p, 1 / 60, 0, 16 / 9);
    b.aim([0, 0, 20]);
  }
  const hd = b.head();
  const eye: [number, number, number] = [p.x + hd[0], p.y + 1.6 + hd[1], p.z + hd[2]];
  b.draw([], eye, p.yaw, p.pitch, 0, [0.8, 0.2, 0.2]);
  const s = b.pose(eye, p.yaw, p.pitch)!;
  const arm = J.ARM_R;
  const ew = [0, 1, 2].map(i => s.pos[arm + 1][i] - s.pos[arm + 2][i]);
  const v = rotv(conj(s.rot[arm + 2]), ew);
  return { flex: -deg(Math.atan2(v[0], v[1])), dev: -deg(Math.atan2(v[2], v[1])) };
};

beforeAll(async () => {
  await Promise.all([loadClasses(), loadWeapons()]);
});

describe('the gun wrist looking down', () => {
  for (const [name, role, bld, flags] of SETUPS) {
    it(`keeps the ${name} wrist within a man's bend`, () => {
      for (const pd of [-45, -70, -89]) {
        const { flex, dev } = wristAt(role, bld, flags, pd);
        // A few degrees of slack: the arm carries the aim, the correction is a share of the way.
        expect(flex, `${name} ${pd} flexion`).toBeLessThan(deg(FLEX) + 5);
        expect(flex, `${name} ${pd} extension`).toBeGreaterThan(-deg(EXTEND) - 5);
        expect(dev, `${name} ${pd} radial`).toBeLessThan(deg(RADIAL) + 5);
        expect(dev, `${name} ${pd} ulnar`).toBeGreaterThan(-deg(ULNAR) - 5);
      }
    });
  }
});

describe('keepWrist', () => {
  it('leaves a wrist alone at share 0, and corrects a bent one at share 1', () => {
    // Forearm bent 80 degrees back of the hand: past the 60 degree extension.
    const back: [number, number, number] = [1, 0, 0];
    const fingers: [number, number, number] = [0, -1, 0];
    const shoulder: [number, number, number] = [0, 0.3, 0];
    const at: [number, number, number] = [0.3, 0, 0];
    const pole: [number, number, number] = [0, -1, 0];
    expect(keepWrist(shoulder, at, back, fingers, pole, 0.3, 0.3, 0)).toBeUndefined();
    expect(keepWrist(shoulder, at, back, fingers, pole, 0.3, 0.3, 1)).toBeDefined();
  });
});
