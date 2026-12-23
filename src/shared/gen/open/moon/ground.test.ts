// Half gravity on the open Tranquility (the user, 2026-12-22): nothing that runs off a ramp's head
// or down its slope floats away. A sprinter never leaves the ground there, a jeep at the most its
// driver takes (tactics/vehicles/) barely unloads its springs. And no crater's lip is open.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../../constants/core';
import { move, spawn } from '../../../physics';
import { drive } from '../../../rover/drive';
import { corners } from '../../../rover/geometry';
import { park } from '../../../rover/park';
import { FAST } from '../../../tactics/vehicles/data';
import { tacticsFor } from '../../../tactics/buildings/site/brushes';
import { KEY, MODE } from '../../../types';
import { build } from '../../../world';
import { drawn } from '../index';
import { ends, SIDES } from '../raster';
import { SOLID } from '../types';

/** The longest a jeep has no wheel on the ground, seconds, and how high its lowest wheel hangs, metres. */
const [HOP, HANG] = [0.25, 0.1];

describe.each(['crown', 'boulevards', 'diagonal'] as const)('the ramps of the %s', kind => {
  const { plan, def } = drawn('tranquility', 3, kind);
  const w = build(tacticsFor('tranquility', def));
  const { ground, raise } = def.open!;
  /** Each ramp taken up and down from its other end: where from, which way. */
  const runs = plan.ramps.flatMap(({ q, way }) =>
    [1, -1].map(dir => {
      const x = way[0] === 'x';
      const s = way[1] === '+' ? dir : -dir;
      const [mx, mz] = [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2];
      const back = (x ? q[2] - q[0] : q[3] - q[1]) / 2 + 4;
      const to = [x ? s : 0, x ? 0 : s];
      const at = [mx - to[0] * back, dir > 0 ? ground : ground + raise, mz - to[1] * back] as const;
      return { at, to, yaw: Math.atan2(-to[0], -to[1]) };
    }),
  );

  it('keeps a sprinter on the ground', () => {
    for (const { at, to, yaw } of runs) {
      const p = spawn(0, w, 0);
      Object.assign(p, { x: at[0], y: at[1], z: at[2], vx: 8 * to[0], vy: 0, vz: 8 * to[1] });
      for (let t = 0; t < 3 * TICK_HZ; t++) {
        move(p, { seq: t, keys: KEY.FORWARD | KEY.SPRINT, yaw, pitch: 0 }, w);
        expect(p.mode).not.toBe(MODE.AIR);
      }
    }
  });

  it('keeps a jeep down at its driver’s full speed', () => {
    for (const { at, to, yaw } of runs) {
      const r = park({ ...w, def: { ...w.def, rovers: [[...at, yaw]] } })[0];
      Object.assign(r, { vx: FAST * to[0], vz: FAST * to[1] });
      let air = 0;
      for (let t = 0; t < 2 * TICK_HZ; t++) {
        const keys = Math.hypot(r.vx, r.vz) < FAST ? KEY.FORWARD : 0;
        drive(r, { seq: t, keys, yaw, pitch: 0 }, w);
        const low = Math.min(...corners(r, w).map(c => -c[3]));
        air = low > 0 ? air + 1 : 0;
        expect(air / TICK_HZ).toBeLessThan(HOP);
        expect(low).toBeLessThan(HANG);
      }
    }
  });
});

it.each(['mare', 'courts', 'canals'] as const)('closes every lip of the %s', kind => {
  const { plan } = drawn('tranquility', 5, kind);
  const { h, solid, w } = plan.raster;
  h.forEach((v, i) => {
    const [x, z] = [i % w, Math.floor(i / w)];
    if (!Number.isNaN(v) && SIDES.some(([dx, dz]) => ends(plan.raster, x, z, dx, dz))) {
      expect(solid[i]).toBe(SOLID.WALL);
    }
  });
});
