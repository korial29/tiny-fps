// A piece a boss throws off, flying (jarl/acts/shed.ts, dread/acts/shed.ts): it falls, bounces, and lies
// there till it sinks. Drawn only.
import type { Vec3 } from '../mesh';
import { axis, mul } from '../rig';
import type { Quat } from '../rig';
import { along } from '../shape/vec';

/** Where it is, how it is turned, its speeds; `t`: seconds since it was let go, none while it is held; the floor under it. */
export interface Debris {
  at: Vec3;
  rot: Quat;
  v: Vec3;
  spin: Vec3;
  t?: number;
  floor: number;
}

/** They fly on `dt` seconds, bounce once or twice, `thick` over the floor, and lie `lies` seconds till they sink; `laid` turns one that settles. */
export const flown = (
  pieces: Debris[],
  dt: number,
  { lies, thick }: { lies: number; thick: number },
  laid: (q: Quat, dt: number) => Quat,
): void => {
  for (let i = pieces.length - 1; i >= 0; i--) {
    const o = pieces[i];
    if (o.t === undefined) {
      continue;
    }
    o.t += dt;
    if (o.t > lies) {
      o.at = [o.at[0], o.at[1] - dt * 0.15, o.at[2]];
      if (o.t > lies + 3) {
        pieces.splice(i, 1);
      }
      continue;
    }
    const low = o.floor + thick;
    const v: Vec3 = [o.v[0], o.v[1] - 9.8 * dt, o.v[2]];
    let at = along(o.at, v, dt);
    if (at[1] < low) {
      at = [at[0], low, at[2]];
      const dead = Math.abs(v[1]) < 1.2;
      o.v = dead ? [0, 0, 0] : [v[0] * 0.45, -v[1] * 0.28, v[2] * 0.45];
      o.spin = dead ? [0, 0, 0] : (o.spin.map(w => w * 0.4) as Vec3);
    } else {
      o.v = v;
    }
    o.at = at;
    const w = Math.hypot(...o.spin);
    if (w > 0.01) {
      o.rot = mul(axis(o.spin.map(x => x / w) as Vec3, w * dt), o.rot);
    } else if (o.v[1] === 0) {
      // Settled flat.
      o.rot = laid(o.rot, dt);
    }
  }
};

/** `q` turned, `dt` seconds on, so that its long axis (z) comes down level. */
export const level = (q: Quat, z: Vec3, dt: number): Quat => {
  const up = Math.asin(Math.max(-1, Math.min(1, z[1])));
  if (Math.abs(up) < 0.02) {
    return q;
  }
  const n = Math.hypot(z[0], z[2]) || 1;
  return mul(axis([-z[2] / n, 0, z[0] / n], -up * Math.min(1, dt * 12)), q);
};
