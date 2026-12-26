// The Dreadnought's missiles (docs/DREADNOUGHT.md "Missiles"): the rule's marks on the floor from the moment they are
// told, each missile out of its rack, over, and down on its mark as its time runs out, and where it bursts.
import { MISSILES } from '../../../shared/boss/dread/data';
import { STRIDE, smooth } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { clod, puff } from '../storm/puff';
import { RIBBON, ribbon } from '../storm/ribbon';
import { drawWave } from '../storm/wave';
import { BURST, BURST_PAST, BURST_THROWS, MISSILE } from './data';
import type { Cracks } from './floor';
import type { Motes } from './motes';
import { target } from './shapes';
import { locate } from './spots';
import { FLIES, ran } from './track';
import type { Shell, Track } from './track';

const PUFF = clod();
/** A missile along -z round its middle: x, y, z and its normal each. */
const SHAPE = Float64Array.from(
  smooth(
    [
      [0, -0.5 * MISSILE.long],
      [MISSILE.r, -0.46 * MISSILE.long],
      [MISSILE.r, 0.2 * MISSILE.long],
      [0, 0.5 * MISSILE.long],
    ],
    MISSILE.sides,
  ),
);
const NOSE = -0.2 * MISSILE.long - 1e-6;

const P = [0, 0, 0];
/** P: where the missile `m` is at `u` of its flight; up out of its rack, over, and down. */
const along = (m: Shell, u: number): void => {
  const v = 1 - u;
  const [a, b, c, d] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  const [x, y, z] = m.from;
  const out = m.k % 2 ? -MISSILE.out : MISSILE.out;
  const [dx, dz] = [m.x - x, m.z - z];
  const far = Math.hypot(dx, dz) || 1;
  const [sx, sz] = [(-dz / far) * out, (dx / far) * out];
  P[0] = a * x + b * (x + dx * 0.1 + sx) + c * (m.x - dx * 0.12) + d * m.x;
  P[1] = a * y + b * (y + MISSILE.up) + c * (m.y + MISSILE.up + 2) + d * m.y;
  P[2] = a * z + b * (z + dz * 0.1 + sz) + c * (m.z - dz * 0.12) + d * m.z;
};

export const createSalvo = (motes: Motes, cracks: Cracks) => {
  const rgb = [0, 0, 0];

  const flight = (out: Out, m: Shell, eye: Vec3, now: number): void => {
    const u = 1 - (m.due - now) / FLIES;
    if (u >= 1) {
      return;
    }
    const a = room(out, SHAPE.length * 2 + RIBBON + MISSILE.puffs * PUFF.length * 2);
    let w = out.length;
    // What it leaves, the oldest the biggest and the greyest.
    for (let i = 1; i <= MISSILE.puffs; i++) {
      const back = Math.ceil(now / MISSILE.gap - i) * MISSILE.gap;
      const t = 1 - (m.due - back) / FLIES;
      const age = (now - back) / (MISSILE.puffs * MISSILE.gap);
      if (t <= 0 || age >= 1 || age < 0) {
        continue;
      }
      along(m, t);
      const size =
        (MISSILE.size[0] + (MISSILE.size[1] - MISSILE.size[0]) * age) * Math.min(1, 3 * (1 - age));
      const hot = Math.max(0, 1 - age * 4);
      for (let j = 0; j < 3; j++) {
        rgb[j] = MISSILE.smoke[j] + (MISSILE.fire[j] - MISSILE.smoke[j]) * hot;
      }
      w = puff(a, w, PUFF, P[0], P[1] + age * 0.3, P[2], size, rgb, 1, 0.7);
    }
    along(m, Math.max(0, u - 0.02));
    const [bx, by, bz] = P;
    along(m, Math.min(1, u + 0.02));
    const [gx, gy, gz] = [P[0] - bx, P[1] - by, P[2] - bz];
    const g = Math.hypot(gx, gy, gz) || 1;
    // Its own axes: ahead, aside, over.
    const [fx, fy, fz] = [gx / g, gy / g, gz / g];
    const h = Math.hypot(fx, fz) || 1;
    const [rx, rz] = [-fz / h, fx / h];
    const [ux, uy, uz] = [-rz * fy, rz * fx - rx * fz, rx * fy];
    along(m, u);
    const [x, y, z] = P;
    for (let i = 0; i < SHAPE.length; i += 6) {
      const [p, q, r] = [SHAPE[i], SHAPE[i + 1], -SHAPE[i + 2]];
      const [n, o, l] = [SHAPE[i + 3], SHAPE[i + 4], -SHAPE[i + 5]];
      a[w] = x + rx * p + ux * q + fx * r;
      a[w + 1] = y + uy * q + fy * r;
      a[w + 2] = z + rz * p + uz * q + fz * r;
      a[w + 3] = rx * n + ux * o + fx * l;
      a[w + 4] = uy * o + fy * l;
      a[w + 5] = rz * n + uz * o + fz * l;
      const c = SHAPE[i + 2] < NOSE ? MISSILE.nose : MISSILE.body;
      a[w + 6] = c[0];
      a[w + 7] = c[1];
      a[w + 8] = -1;
      a[w + 9] = c[2];
      w += STRIDE;
    }
    const [k, l] = [0.4 * MISSILE.long, MISSILE.long * (1.1 + 0.4 * Math.sin(now * 90 + m.k))];
    w = ribbon(
      a,
      w,
      x - fx * k,
      y - fy * k,
      z - fz * k,
      x - fx * (k + l),
      y - fy * (k + l),
      z - fz * (k + l),
      MISSILE.r * 1.3,
      0,
      MISSILE.flame,
      MISSILE.fire,
      eye,
    );
    out.length = w;
  };

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    for (const m of T.shells) {
      if (m.on) {
        target(out, m.x, m.y, m.z, MISSILES.r, ran(m, now), m.due - now, true, eye);
        if (now >= m.due - FLIES) {
          if (!m.rose) {
            m.rose = true;
            const p = locate(m.k % 2 ? 'rackL' : 'rackR', T.x, T.y, T.z, T.yaw);
            [m.from[0], m.from[1], m.from[2]] = [p[0], p[1], p[2]];
            motes.burst('steam', 4, p[0], p[1], p[2], 2.2, 1.5, T.y, now);
            motes.burst('fire', 3, p[0], p[1], p[2], 1.2, 1.5, T.y, now);
          }
          flight(out, m, eye, now);
        }
        continue;
      }
      const age = now - m.fell;
      if (age < 0 || age >= BURST.life) {
        continue;
      }
      if (m.rose) {
        // Once, as it strikes.
        m.rose = false;
        motes.burst('fire', BURST_THROWS.fire, m.x, m.y + 0.35, m.z, 3.4, 5, m.y, now);
        motes.burst('smoke', BURST_THROWS.smoke, m.x, m.y + 0.4, m.z, 2.4, 3, m.y, now);
        motes.burst('spark', BURST_THROWS.spark, m.x, m.y + 0.2, m.z, 9, 8, m.y, now);
        motes.burst('dust', BURST_THROWS.dust, m.x, m.y + 0.1, m.z, 5.5, 1.5, m.y, now);
        cracks.add(m.x, m.y, m.z, 1.2, now);
      }
      drawWave(out, m.x, m.y, m.z, age, BURST, MISSILES.r + BURST_PAST);
    }
  };
};
