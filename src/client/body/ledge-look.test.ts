import { beforeAll, describe, expect, it } from 'vitest';
import { eyeHeight, spawn, STILL } from '../../shared/physics';
import { move } from '../../shared/physics/move';
import { ROOFTOPS } from '../../shared/map';
import { build } from '../../shared/world';
import { KITS, ROLE } from '../../shared/kit';
import { EV, KEY, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Solved } from './types';
import { measure } from '../pose/report/angles';
import { HUMAN, MARGIN } from '../pose/report/data';
import { loadClasses } from '../classes/kit';
import { loadWeapons } from '../weapons/kit';
import { createEffects } from '../play/effects';
import { createBody } from './create';

const NEAR = 0.1;
const YAW = Math.PI / 2;
// [class, role, build]
const CLASSES: [string, number, number][] = [
  ['marine', ROLE.MARINE, 0],
  ['female', ROLE.MARINE, 1],
  ['ninja', ROLE.NINJA, 0],
  ['hunter', ROLE.HUNTER, 0],
];

beforeAll(async () => {
  await Promise.all([loadClasses(), loadWeapons()]);
});

/**
 * Runs at the 10 m roof's face on ROOFTOPS, grabs it and hangs looking down at `pitch` (the
 * harness's run), and calls `look` each hanging frame with the drawn eye and the own body's
 * vertices.
 */
const hang = (
  role: number,
  bld: number,
  pitch: number,
  look: (eye: Vec3, out: number[], p: PlayerState, s: Solved) => void,
) => {
  const world = build(ROOFTOPS);
  const p = { ...STILL, ...spawn(2, world, 0, 0, KITS[role]), id: 2 } as PlayerState;
  Object.assign(p, { x: 34.5, y: 8, z: 40, yaw: YAW, pitch: 0, vx: -6, vz: 0, mode: MODE.GROUND });
  p.ground = true;
  const b = createBody(world);
  b.wear(bld, undefined, role === ROLE.NINJA, role === ROLE.XENO, role === ROLE.HUNTER);
  const fx = createEffects();
  let [hung, aim, vy] = [-1, 0, 0];
  for (let t = 0; t < 140; t++) {
    const hanging = p.mode === MODE.HANG;
    hung = hanging && hung < 0 ? t : hung;
    const keys =
      hung < 0
        ? KEY.FORWARD | (p.x < 28.1 && p.mode === MODE.GROUND ? KEY.JUMP : 0)
        : t - hung >= 28
          ? KEY.JUMP
          : 0;
    aim += ((hung < 0 ? 0 : pitch) - aim) * 0.25;
    vy = p.vy;
    move(p, { seq: t, keys, yaw: YAW, pitch: aim }, world, 0, [], KITS[role]);
    fx.update(p, keys, 1 / 60, { ev: p.ev, fall: p.ev & EV.LAND ? Math.max(0, -vy) : 0 });
    b.update(p, 1 / 60, fx.kick, 16 / 9);
    if (hung >= 0 && p.mode === MODE.HANG && t - hung >= 8) {
      const hd = b.head();
      const eye: Vec3 = [p.x + hd[0], p.y + eyeHeight(p) + fx.dy + hd[1], p.z + hd[2]];
      const [yaw, pt] = [p.yaw + b.spun() + fx.yaw, p.pitch + fx.pitch];
      const out: number[] = [];
      b.draw(out, eye, yaw, pt, fx.roll, [0.8, 0.2, 0.2]);
      look(eye, out, p, b.pose(eye, yaw, pt, fx.roll)!);
    }
  }
  expect(hung).toBeGreaterThan(0);
};

/** The nearest own vertex in the view's cone (70 degrees tall, 16:9), metres from the eye, and where. */
const nearest = (eye: Vec3, out: number[], yaw: number, pitch: number) => {
  const [r, u, f] = basis(yaw, pitch, 0);
  let best: [number, number, number, number] = [Infinity, 0, 0, 0];
  for (let i = 0; i < out.length / 10; i++) {
    const d = [0, 1, 2].map(k => out[i * 10 + k] - eye[k]);
    const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    const x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
    const y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
    if (
      z > -0.05 &&
      Math.abs(y) < 0.7 * Math.max(z, 0.1) &&
      Math.abs(x) < 1.25 * Math.max(z, 0.1)
    ) {
      const n = Math.hypot(x, y, z);
      best = n < best[0] ? [n, x, y, z] : best;
    }
  }
  return best;
};

describe('looking down from a ledge hang in first person', () => {
  for (const [name, role, bld] of CLASSES) {
    it(`keeps the ${name}'s body beyond the near plane`, () => {
      for (const pitch of [-0.8, -1.2, -1.55]) {
        let worst: number[] = [Infinity];
        hang(role, bld, pitch, (eye, out, p) => {
          const n = nearest(eye, out, p.yaw, p.pitch);
          worst = n[0] < worst[0] ? n : worst;
        });
        if (process.env.PROBE) {
          console.log(name, pitch, worst.map(v => v.toFixed(3)).join(' '));
        }
        expect(worst[0]).toBeGreaterThan(NEAR + 0.02);
      }
    });
  }
});

describe('the first-person hands on a ledge', () => {
  it('grip the top, the fingers ahead, within a wrist and a forearm', () => {
    for (const pitch of [0, -0.8, -1.55]) {
      let n = 0;
      hang(ROLE.MARINE, 0, pitch, (_eye, _out, _p, s) => {
        n++;
        for (const [hand, sd] of [
          [J.HAND_L, -1],
          [J.HAND_R, 1],
        ]) {
          // The back of the hand (its x, mirrored on the left) up and toward the eye; the fingers
          // (its -y) into the top, toward the wall (the run is along -x), tipped up off it, not into
          // it, and splayed a little out, not in.
          const back = turn(s.rot[hand], [sd, 0, 0]);
          const fingers = turn(s.rot[hand], [0, -1, 0]);
          expect(back[1]).toBeGreaterThan(0.6);
          expect(back[0]).toBeGreaterThan(0.3);
          expect(-fingers[0]).toBeGreaterThan(0.6);
          expect(fingers[1]).toBeGreaterThan(0.3);
          // The view's right is -z here: a hand on the right points its fingers right of ahead.
          expect(-fingers[2] * sd).toBeGreaterThan(0);
        }
        for (const r of measure(s)) {
          const lim = (HUMAN as Record<string, Record<string, readonly [number, number]>>)[
            r.joint.split('.')[0]
          ]?.[r.dof];
          if (lim && /wrist|forearm/.test(r.joint)) {
            expect(r.deg, `${r.joint} ${r.dof}`).toBeGreaterThanOrEqual(lim[0] - MARGIN);
            expect(r.deg, `${r.joint} ${r.dof}`).toBeLessThanOrEqual(lim[1] + MARGIN);
          }
        }
      });
      expect(n).toBeGreaterThan(10);
    }
  });
});
