import { beforeAll, describe, expect, it } from 'vitest';
import { eyeHeight, move, spawn } from '../../shared/physics';
import { ROOFTOPS } from '../../shared/map';
import { build } from '../../shared/world';
import { KITS, ROLE } from '../../shared/kit';
import { basis } from '../mesh';
import { loadClasses } from '../classes/kit';
import { loadWeapons } from '../weapons/kit';
import { TILT_MOST } from './data/head';
import { createBody } from './create';
import { tiltOf } from './head';

const deg = (d: number) => (d * Math.PI) / 180;
const NEAR = 0.1;
// [class, role, build, helmet]
const CLASSES: [string, number, number][] = [
  ['marine', ROLE.MARINE, 0],
  ['female', ROLE.MARINE, 1],
  ['astro', ROLE.ASTRONAUT, 0],
  ['ninja', ROLE.NINJA, 0],
  ['xeno', ROLE.XENO, 0],
  ['hunter', ROLE.HUNTER, 0],
];

beforeAll(async () => {
  await Promise.all([loadClasses(), loadWeapons()]);
});

describe('the head tilt', () => {
  it('is zero level, grows smoothly and stops at TILT_MOST', () => {
    expect(tiltOf(0)).toBe(0);
    expect(tiltOf(-0.3)).toBe(0);
    let last = 0;
    for (let d = 0; d <= 1.6; d += 0.02) {
      const t = tiltOf(d);
      expect(t).toBeGreaterThanOrEqual(last - 1e-12);
      expect(t - last).toBeLessThan(0.0201);
      last = t;
    }
    expect(tiltOf(1.5)).toBe(TILT_MOST);
    expect(tiltOf(1.6)).toBe(TILT_MOST);
  });
});

describe('looking down in first person', () => {
  for (const [name, role, bld] of CLASSES) {
    it(`keeps the ${name}'s body beyond the near plane`, () => {
      const world = build({
        ...ROOFTOPS,
        armor: true,
        helmets: name === 'astro',
      } as typeof ROOFTOPS);
      for (const pd of [-70, -89]) {
        const pitch = deg(pd);
        const p = spawn(1, world, 0, 0, KITS[role]);
        Object.assign(p, { x: 21, y: 10, z: 75.5, yaw: 0, vx: 0, vy: 0, vz: 0 });
        const b = createBody(world);
        b.wear(bld, undefined, role === ROLE.NINJA, role === ROLE.XENO, role === ROLE.HUNTER);
        for (let t = 0; t < 60; t++) {
          move(p, { seq: t, keys: 0, yaw: 0, pitch }, world, 0, [], KITS[role]);
          b.update(p, 1 / 60, 0, 16 / 9);
          b.aim([0, 0, 20]);
        }
        const hd = b.head();
        const eye: [number, number, number] = [
          p.x + hd[0],
          p.y + eyeHeight(p) + hd[1],
          p.z + hd[2],
        ];
        const out: number[] = [];
        b.draw(out, eye, p.yaw, p.pitch, 0, [0.8, 0.2, 0.2]);
        const [r, u, f] = basis(p.yaw, p.pitch, 0);
        let nearest = Infinity;
        for (let i = 0; i < out.length / 10; i++) {
          const d = [0, 1, 2].map(k => out[i * 10 + k] - eye[k]);
          const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
          const x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
          const y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
          // Only what the view's cone sees (70 degrees tall, 16:9), as the render does.
          if (z > 0.01 && Math.abs(y / z) < 0.7 && Math.abs(x / z) < 1.25) {
            nearest = Math.min(nearest, Math.hypot(x, y, z));
          }
        }
        expect(nearest).toBeGreaterThan(NEAR + 0.02);
      }
    });
  }
});
