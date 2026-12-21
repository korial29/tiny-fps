import { describe, expect, it } from 'vitest';
import { AMMO_MAX } from '../../shared/constants/guns';
import { MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createBody } from './create';
import type { Body } from './types';
import { MUZZLE, REAR, gun } from '../gun/sidearm';
import { button } from '../gun/reload';
import { readout } from '../gun/display';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import {
  DT,
  TAN,
  TEAM,
  away,
  dash,
  draw,
  eyeOf,
  hands,
  hang,
  local,
  man,
  pose,
  seen,
  wall,
  watch,
} from '../../../test/body';
import type { Vert } from '../../../test/body';

describe('the gun in the right hand', () => {
  const armed = (o: Partial<PlayerState> = {}) => man({ ...o, ammo: 30, mag: 15 });
  /** The cyan glow of the gun: bright green, over a violet that is not. */
  const glow = (v: Vert[]) => v.filter(q => q.c[1] > 1.5);
  const GRIP: Vec3 = [0.22, -0.25, 0.4];

  it('is not there without the gun, nor while down', () => {
    expect(glow(draw(watch(man(), 60), man()))).toHaveLength(0);
    const down = armed({ down: 60 });
    const body = watch(down, 60);
    expect(body.pose(eyeOf(down), 0, 0)).toBeUndefined();
    const out: number[] = [];
    body.draw(out, eyeOf(down), 0, 0);
    expect(out).toEqual([]);
  });

  it('comes to hand dark and lights up, and goes dark through a swap until the new battery is in', () => {
    const p = armed();
    const bright = (body: Body, q = p) => glow(draw(body, q)).length;
    const lit = bright(watch(p, 90));
    expect(bright(watch(p, 4))).toBeLessThan(lit * 0.2);
    // Still dark until the thumb presses its button (PRESS, 0.45 s).
    expect(bright(watch(p, 24))).toBeLessThan(lit * 0.2);
    const body = watch(p, 90);
    body.update({ ...p, reload: 20 }, DT);
    expect(bright(body, { ...p, reload: 20 })).toBeLessThan(lit * 0.2);
    body.update(p, DT);
    expect(bright(body)).toBeLessThan(lit * 0.2);
    for (let i = 0; i < 90; i++) {
      body.update(p, DT);
    }
    expect(bright(body)).toBe(lit);
  });

  it('is in the lower right of the view, in front of the camera, aimed at the crosshair', () => {
    const p = armed();
    const v = draw(watch(p, 90), p);
    const g = glow(v).map(q => local(p, q.at));
    expect(g.length).toBeGreaterThan(50);
    // The gun is in the lower right: nearly all of it on the screen, none left of the middle; the
    // band round the battery's foot, under the grip, is below the view.
    // (The hull's strip, low on the gun, has held most of the glow since 2026-12-06.)
    expect(g.filter(seen).length).toBeGreaterThan(g.length * 0.55);
    for (const l of g) {
      expect(l[0]).toBeGreaterThan(0);
    }
    const body = watch(p, 60);
    const [mx, my, mz] = body.muzzle();
    expect(mx).toBeGreaterThan(0.05);
    expect(mx).toBeLessThan(0.3);
    expect(my).toBeLessThan(0.1);
    expect(my).toBeGreaterThan(-0.35);
    expect(mz).toBeGreaterThan(0.6);
    // The muzzle is on the screen, between the grip and the crosshair.
    expect(seen([mx, my, mz])).toBe(true);
    expect(mx).toBeLessThan(GRIP[0] + 0.02);
  });

  it('is held on the grip: the hand is where the gun puts its grip, the back of the hand to its right', () => {
    const p = armed();
    const body = watch(p, 90);
    const s = pose(body, p);
    const wrist = local(p, s.pos[J.HAND_R]);
    const q = s.rot[J.HAND_R];
    // The middle of the grip is 8 cm along the fingers and 2 cm toward the palm from the wrist.
    const g = local(
      p,
      [0, 1, 2].map(
        i => s.pos[J.HAND_R][i] + turn(q, [0, -1, 0])[i] * 0.078 - turn(q, [1, 0, 0])[i] * 0.022,
      ) as Vec3,
    );
    expect(away(g, GRIP)).toBeLessThan(0.02);
    expect(away(wrist, g)).toBeCloseTo(Math.hypot(0.078, 0.022), 2);
    // The back of the hand looks right, and the fingers go forward and down: around a grip that rises.
    const back = turn(q, [1, 0, 0]);
    expect(back[0]).toBeGreaterThan(0.9);
  });

  it('sways with the run: the hand and the muzzle move with the stride, less than the free arm', () => {
    const ys: number[] = [];
    const bob = createBody();
    const q = armed({ vz: -9 });
    for (let i = 0; i < 80; i++) {
      q.z -= 9 * DT;
      bob.update(q, DT);
      if (i > 40) {
        ys.push(bob.muzzle()[1]);
      }
    }
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.005);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.1);
  });

  it('kicks back and up with a shot, and comes back', () => {
    const p = armed();
    const body = watch(p, 60);
    const rest = body.muzzle();
    body.update(p, DT, 1);
    const kicked = body.muzzle();
    expect(kicked[2]).toBeLessThan(rest[2] - 0.03);
    expect(kicked[1]).toBeGreaterThan(rest[1] - 0.02);
    body.update(p, DT, 0);
    expect(away(body.muzzle(), rest)).toBeLessThan(1e-3);
  });

  it('rises from below when taken', () => {
    const p = armed();
    const body = createBody();
    body.update(man(), DT);
    for (let i = 0; i < 3; i++) {
      body.update(man(), DT);
    }
    body.update(p, DT);
    const low = body.muzzle()[1];
    for (let i = 0; i < 60; i++) {
      body.update(p, DT);
    }
    expect(body.muzzle()[1]).toBeGreaterThan(low + 0.1);
  });

  it('leaves the right hand to the ledge on a hang, and the wall on a wall-run, and shows no gun there', () => {
    const h = armed({ ...hang });
    const hung = draw(watch(h, 120), h);
    expect(glow(hung).length).toBe(0);
    const w = armed({ ...wall });
    // The wall animation takes over both hands, regardless of which side the wall is on.
    expect(glow(draw(watch(w, 120), w)).length).toBe(0);
    const left = armed({ ...wall, wall: SIDE.WEST });
    expect(glow(draw(watch(left, 120), left)).length).toBe(0);
  });

  it('shows it again after the hang', () => {
    const h = armed({ ...hang });
    const body = watch(h, 120);
    const g = armed();
    for (let i = 0; i < 60; i++) {
      body.update(g, DT);
    }
    const out: number[] = [];
    body.draw(out, eyeOf(g), 0, 0, 0, TEAM);
    expect(out.length).toBeGreaterThan(0);
    expect(glow(draw(body, g)).length).toBeGreaterThan(50);
  });

  it('keeps the arm within its length and the vertices finite, whatever the pose', () => {
    for (const o of [
      {},
      { vz: -9 },
      { mode: MODE.SLIDE, vz: -8 },
      { mode: MODE.AIR, ground: false, vy: 4 },
      { stun: 20 },
      dash,
    ]) {
      const p = armed(o);
      const body = watch(p, 90);
      const s = pose(body, p, 0.5);
      for (const [a, b] of [
        [J.ARM_R, J.FOREARM_R],
        [J.FOREARM_R, J.HAND_R],
      ]) {
        expect(away(s.pos[a], s.pos[b])).toBeGreaterThan(0.2);
        expect(away(s.pos[a], s.pos[b])).toBeLessThan(0.31);
      }
      const out: number[] = [];
      body.draw(out, eyeOf(p), p.yaw, 0.5, 0, TEAM);
      expect(out.every(Number.isFinite)).toBe(true);
    }
  });

  it('leaves the left hand hanging out of view while it stands with the gun, and swings it into view to run', () => {
    const idle = armed();
    const [still] = hands(idle, watch(idle, 90));
    expect(seen(still)).toBe(false);
    expect(still[1]).toBeLessThan(-0.45);
    // Running, it swings up into the view again.
    const run = armed({ vz: -9 });
    const body = createBody();
    const left: boolean[] = [];
    for (let i = 0; i < 120; i++) {
      run.z -= 9 * DT;
      body.update(run, DT);
      left.push(seen(hands(run, body)[0]));
    }
    expect(left.slice(60)).toContain(true);
    expect(left.slice(60)).toContain(false);
  });

  it('keeps the gun in a narrow screen: the grip comes in with the aspect', () => {
    const p = armed();
    const side = (aspect: number) => {
      const body = createBody();
      for (let i = 0; i < 90; i++) {
        body.update(p, DT, 0, aspect);
      }
      return body.muzzle()[0];
    };
    expect(side(1.6)).toBeGreaterThan(0.1);
    expect(side(0.55)).toBeLessThan(side(1.6) - 0.1);
    // Inside the view of a phone held upright.
    expect(side(0.55)).toBeLessThan(0.45 * TAN * 0.55 * 2);
  });
});

describe('the ammo on the back of the gun', () => {
  const armed = (mag: number) => man({ ammo: AMMO_MAX, mag });
  /** The counter of `p`'s gun: his battery's shots, and his others under them. */
  const shown = (p: PlayerState) => readout(p.mag!, 0, true, false, p.ammo - p.mag!);
  /** The digits drawn last: their vertices as the body drew them. */
  const digits = (p: PlayerState, body = watch(p, 90)) => {
    const out: number[] = [];
    body.draw(out, eyeOf(p), 0, 0, 0, TEAM);
    return out.slice(out.length - shown(p).length);
  };

  it('shows the digits of the shots in the battery, from the predicted state of each frame', () => {
    const p = armed(12);
    const body = watch(p, 90);
    expect(digits(p, body).length).toBe(shown(p).length);
    const q = armed(11);
    body.update(q, DT);
    expect(digits(q, body).length).toBe(shown(q).length);
    expect(shown(q).length).not.toBe(shown(p).length);
  });

  it('are cyan, and red at four and under', () => {
    /** The last vertex drawn: a digit's. */
    const last = (n: number) => digits(armed(n)).slice(-STRIDE);
    expect(last(15)[7]).toBeGreaterThan(last(15)[6]);
    expect(last(3)[6]).toBeGreaterThan(last(3)[7]);
    expect(last(5)[7]).toBeGreaterThan(last(5)[6]);
    expect(last(4)[6]).toBeGreaterThan(last(4)[7]);
  });

  it('face the eye: the digits are on a display turned toward the camera, nearly head on, on the screen', () => {
    const p = armed(42);
    const out = digits(p);
    const eye = eyeOf(p);
    const glow: number[][] = [];
    for (let i = 0; i < out.length; i += STRIDE) {
      if (out[i + 8] == -2) {
        glow.push(out.slice(i, i + STRIDE));
      }
    }
    expect(glow.length).toBeGreaterThan(40);
    const on = glow.filter(g => seen(local(p, [g[0], g[1], g[2]])));
    expect(on.length).toBe(glow.length);
    for (const g of glow) {
      const to = [eye[0] - g[0], eye[1] - g[1], eye[2] - g[2]];
      const cos = (to[0] * g[3] + to[1] * g[4] + to[2] * g[5]) / Math.hypot(...to);
      // Within about 45 degrees of head on.
      expect(cos).toBeGreaterThan(0.7);
    }
    // Two digits side by side, wider than 2 cm in the camera's space.
    const xs = glow.map(g => local(p, [g[0], g[1], g[2]])[0]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.02);
  });

  it('are not drawn without the gun', () => {
    const out: number[] = [];
    const p = man();
    watch(p, 60).draw(out, eyeOf(p), 0, 0, 0, TEAM);
    // 26000 until the hands took 1722 vertices more each (the user, 2026-11-26: a more real hand).
    // 30000 until the uniform (the user, 2026-12-21: fatigues/).
    expect(out.length / STRIDE).toBeLessThan(32500);
    expect(out.slice(-6).every(v => Number.isFinite(v))).toBe(true);
  });
});

describe('the gun points where the beam goes', () => {
  const armed = (o: Partial<PlayerState> = {}) => man({ ...o, ammo: 30, mag: 15 });
  /** The model vertex of the gun that is nearest to a model point, and where the body drew it. */
  const spot = (out: number[], model: Vec3): Vec3 => {
    const m = gun(1);
    // The model, then its button, then the counter, last.
    const knob: number[] = [];
    button(knob, 0, 0, 1, [1, 1, 1]);
    const first =
      out.length / STRIDE -
      m.length / STRIDE -
      (knob.length + readout(15, 0, true, false, 15).length) / STRIDE;
    let best = 0;
    let d = Infinity;
    for (let i = 0; i < m.length / STRIDE; i++) {
      const e = Math.hypot(
        m[i * STRIDE] - model[0],
        m[i * STRIDE + 1] - model[1],
        m[i * STRIDE + 2] - model[2],
      );
      if (e < d) {
        [best, d] = [i, e];
      }
    }
    const k = (first + best) * STRIDE;
    return [out[k], out[k + 1], out[k + 2]];
  };
  const angle = (a: Vec3, b: Vec3) =>
    (Math.acos(
      Math.min(
        1,
        (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)),
      ),
    ) *
      180) /
    Math.PI;

  it.each([
    ['a near wall', [0.1, 0.05, 3.5]],
    ['a wall at 8 m', [-0.5, 0.4, 8]],
    ['far', [0, 0.2, 60]],
    ['far and to the side', [4, -1, 70]],
  ] as [string, Vec3][])(
    'along the long axis, from the back of the body to the emitter: %s',
    (_, target) => {
      const p = armed();
      const body = createBody();
      body.aim(target);
      for (let i = 0; i < 90; i++) {
        body.update(p, DT);
      }
      const eye = eyeOf(p);
      const out: number[] = [];
      body.draw(out, eye, 0, 0, 0, TEAM);
      const emitter = spot(out, [0, MUZZLE[1], MUZZLE[2]]);
      const rear = spot(out, REAR);
      const axis: Vec3 = [emitter[0] - rear[0], emitter[1] - rear[1], emitter[2] - rear[2]];
      // The camera space of the muzzle, from the world: eye is at the origin, yaw 0 looks along -z.
      const m = body.muzzle();
      const wm: Vec3 = [eye[0] + m[0], eye[1] + m[1], eye[2] - m[2]];
      expect(away(wm, emitter)).toBeLessThan(0.03);
      // The beam: from the emitter to the target (the target is in the camera's space: forward is -z).
      const end: Vec3 = [eye[0] + target[0], eye[1] + target[1], eye[2] - target[2]];
      const beam: Vec3 = [end[0] - wm[0], end[1] - wm[1], end[2] - wm[2]];
      expect(angle(axis, beam)).toBeLessThan(2);
    },
  );
});
