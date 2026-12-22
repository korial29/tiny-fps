import { describe, expect, it } from 'vitest';
import { EYE } from '../../shared/constants/core';
import { HEAVY_MAX, HEAVY_TAP } from '../../shared/constants/blade';
import { BLOW, PUNCHES, STING, TAILS } from '../../shared/constants/health';
import { STILL } from '../../shared/physics';
import { swingOf } from '../../shared/blade';
import { MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createBody } from '../body/create';
import type { Body } from '../body/types';
import { STRIDE, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { HOLD } from '../melee/constants';
import { lashOf } from './tail';
import { HOOKED } from './data/tail';

// The xeno's own first-person body (the user, 2026-11-16): on a wall it heads where it looks,
// and its tail answers a click at once, coiled in an S on its side while it charges.
const DT = 1 / 60;
const [TAN, ASPECT] = [Math.tan((35 * Math.PI) / 180), 16 / 9];
/** Yaws that look toward +x, +z and -x. */
const [EAST, SOUTH, WEST] = [(3 * Math.PI) / 2, Math.PI, Math.PI / 2];

const beast = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: EAST,
  pitch: 0,
  ground: true,
  ...STILL,
  ...o,
});
const own = () => {
  const body = createBody();
  body.wear(0, undefined, false, true);
  return body;
};
const watch = (body: Body, p: PlayerState, n: number) => {
  for (let i = 0; i < n; i++) {
    body.update(p, DT);
  }
  return body;
};
const eyeOf = (p: PlayerState): Vec3 => [p.x, p.y + EYE, p.z];
/** The vertices drawn in sight of a camera at the eye, looking `yaw` and `pitch`. */
const inView = (body: Body, p: PlayerState, yaw = p.yaw, pitch = 0): number => {
  const out: number[] = [];
  const e = eyeOf(p);
  body.draw(out, e, yaw, pitch, 0, [1, 0, 0]);
  const b = basis(yaw, pitch);
  let n = 0;
  for (let i = 0; i < out.length; i += STRIDE) {
    const d = [out[i] - e[0], out[i + 1] - e[1], out[i + 2] - e[2]];
    const [x, y, z] = b.map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
    n += +(z > 0.1 && Math.abs(x) < z * TAN * ASPECT && Math.abs(y) < z * TAN);
  }
  return n;
};

describe('the xeno’s own body on a wall', () => {
  // On the wall east of it (x = 0.4), clinging.
  const on = (yaw: number) =>
    beast({ mode: MODE.CLING, ground: false, y: 2, wall: SIDE.EAST, yaw });
  /** Its trunk's way, the pelvis to the chest, after it has watched itself look `yaw`. */
  const trunk = (yaw: number) => {
    const p = on(yaw);
    const s = watch(own(), p, 60).pose(eyeOf(p), yaw, 0)!;
    const [a, b] = [s.pos[J.PELVIS], s.pos[J.CHEST]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const n = Math.hypot(...d);
    return d.map(v => v / n);
  };

  it('heads up it looking at it and along it looking along it: the body turns with the mouse', () => {
    const [up, along, away] = [trunk(EAST), trunk(SOUTH), trunk(WEST)];
    expect(up[1]).toBeGreaterThan(0.8);
    expect(along[2]).toBeGreaterThan(0.8);
    expect(away[1]).toBeLessThan(-0.8);
  });

  it('keeps its trunk out of the view looking along the wall: it lies behind the eye', () => {
    const p = on(SOUTH);
    const body = watch(own(), p, 60);
    expect(inView(body, p, SOUTH, 0)).toBe(0);
    // Facing the wall, its claws are on it in sight.
    const q = on(EAST);
    expect(inView(watch(own(), q, 60), q, EAST, -0.3)).toBeGreaterThan(100);
  });
});

describe('its tail in the own view', () => {
  const tail = (cut: number, swing: number, charge = 0) => {
    const p = beast({ cut, swing, charge });
    const body = watch(own(), beast(), 30);
    const bare = inView(body, beast(), EAST, -0.2);
    watch(body, p, 1);
    return inView(body, p, EAST, -0.2) - bare;
  };

  it('is in sight within 4 ticks of the click, every strike (the user, 2026-11-16: it answered late)', () => {
    for (const cut of [STING.STAB, STING.SWEEP_L, STING.SWEEP_R, STING.LASH]) {
      expect(tail(cut, TAILS[cut].ticks - 4)).toBeGreaterThan(50);
    }
  });

  it('coils in an S on its side over a tap of charge, then holds still but for its breath, in sight', () => {
    const { ticks, hold } = TAILS[STING.STAB];
    const lash = (charge: number, t = 0) =>
      lashOf({ cut: STING.STAB, swing: ticks - hold, charge, down: 0 }, t);
    expect(lash(0)[6] ?? 0).toBe(0);
    expect(lash(HEAVY_TAP / 2)[6]).toBeGreaterThan(0.3);
    expect(lash(HEAVY_TAP)[6]).toBe(1);
    expect(lash(HEAVY_MAX)[6]).toBe(1);
    // Held, it moves only with its breath: a few hundredths, slowly (the user, 2026-11-16).
    for (let t = 0; t < 3; t += 0.05) {
      const [a, b] = [lash(HEAVY_MAX, t), lash(HEAVY_MAX, t + 1 / 60)];
      expect(Math.max(...(a as readonly number[]).map((v, i) => Math.abs(v - b[i]!)))).toBeLessThan(
        0.002,
      );
      expect(
        Math.max(...(a as readonly number[]).map((v, i) => Math.abs(v - lash(HEAVY_MAX)[i]!))),
      ).toBeLessThan(0.05);
    }
    expect(tail(STING.STAB, ticks - hold, HEAVY_MAX)).toBeGreaterThan(50);
  });

  it('comes out of its rest over the charge’s first ticks, then never sweeps across the view (the user, 2026-11-23)', () => {
    for (const cut of [STING.STAB, STING.SWEEP_L, STING.SWEEP_R, STING.LASH]) {
      const { ticks, hold } = TAILS[cut];
      const lash = (charge: number) =>
        lashOf({ cut, swing: ticks - hold, charge, down: 0 }) as readonly number[];
      // The press: still near its rest, not at its poise in one frame.
      const rest = (l: readonly number[]) =>
        l.slice(0, 6).reduce((n, v, i) => n + Math.abs(v - HOOKED[i]!), 0);
      expect(rest(lash(1))).toBeLessThan(rest(lash(HEAVY_MAX)) / 2);
      // Its turn goes one way only, and settles once out of its rest.
      const turns = Array.from({ length: HEAVY_MAX }, (_, k) => lash(k + 1)[1]!);
      const sign = Math.sign(turns.at(-1)! - turns[0]!);
      turns.slice(1).forEach((v, k) => expect((v - turns[k]!) * sign).toBeGreaterThanOrEqual(0));
      expect(Math.abs(turns[HEAVY_TAP]! - turns.at(-1)!)).toBeLessThan(1e-9);
    }
  });

  it('leans the lash’s tail less at a full charge, up into the view, and lets it go from there', () => {
    const { ticks, hold } = TAILS[STING.LASH];
    const held = lashOf({ cut: STING.LASH, swing: ticks - hold, charge: HEAVY_MAX, down: 0 });
    const poised = lashOf({ cut: STING.LASH, swing: ticks - hold - 1, down: 0 });
    // It showed in the bottom quarter of the view only (the user, 2026-11-23).
    expect(held[2]).toBeLessThan(poised[2] * 0.7);
    // The heavy release starts where the charge held it: no jump.
    const heavy = swingOf({ cut: STING.LASH, heavy: true }, TAILS).ticks;
    const out = lashOf({ cut: STING.LASH, swing: heavy, heavy: true, charge: HEAVY_MAX, down: 0 });
    expect(out[2]).toBeCloseTo(held[2], 2);
  });
});

describe('its guard in the own view (the user, 2026-12-22: "les mains de chaque côté de l’écran prêt à frapper")', () => {
  /** Each hand's place in the view (right, up, ahead of the eye) and on the screen (-1 to 1 each way). */
  const hands = (body: Body, p: PlayerState) => {
    const s = body.pose(eyeOf(p), p.yaw, 0)!;
    const b = basis(p.yaw, 0);
    const e = eyeOf(p);
    return [J.HAND_L, J.HAND_R].map(j => {
      const d = [0, 1, 2].map(i => s.pos[j][i] - e[i]);
      const [x, y, z] = b.map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]);
      return { x, y, z, sx: x / (z * TAN * ASPECT), sy: y / (z * TAN) };
    });
  };
  /** A hand in sight: ahead, within the screen's sides, its wrist at most a little under the bottom edge, its claws above. */
  const seen = (h: { z: number; sx: number; sy: number }) =>
    h.z > 0.1 && Math.abs(h.sx) < 1 && h.sy > -1.12 && h.sy < 1;

  it('holds both clawed hands up in the lower corners at rest, each on its side, clear of the centre', () => {
    const p = beast();
    const body = watch(own(), p, 60);
    for (let f = 0; f < 240; f++) {
      const [l, r] = hands(watch(body, p, 1), p);
      for (const h of [l, r]) {
        expect(seen(h)).toBe(true);
        // In the lower third, out in the corner, the crosshair clear.
        expect(h.sy).toBeLessThan(-0.45);
        expect(Math.abs(h.sx)).toBeGreaterThan(0.35);
      }
      expect(l.sx).toBeLessThan(0);
      expect(r.sx).toBeGreaterThan(0);
    }
  });

  it('breathes and drifts on it, the two sides not as one', () => {
    const p = beast();
    const body = watch(own(), p, 60);
    const track = Array.from({ length: 240 }, () => hands(watch(body, p, 1), p));
    const ys = (k: number) => track.map(t => t[k].y);
    const swing = (a: number[]) => Math.max(...a) - Math.min(...a);
    // It moves, a few millimetres to centimetres: neither frozen nor shaking.
    for (const k of [0, 1]) {
      expect(swing(ys(k))).toBeGreaterThan(0.004);
      expect(swing(ys(k))).toBeLessThan(0.06);
    }
    // Left and right never rise and fall in lockstep.
    const [l, r] = [ys(0), ys(1)];
    const dl = l.slice(1).map((v, i) => v - l[i]);
    const dr = r.slice(1).map((v, i) => v - r[i]);
    const dot = dl.reduce((n, v, i) => n + v * dr[i], 0);
    const norm = Math.hypot(...dl) * Math.hypot(...dr);
    expect(dot / norm).toBeLessThan(0.9);
  });

  it('swipes out of the guard and back to it, both hands in sight, the strike ahead on its own side', () => {
    const p = beast();
    const body = watch(own(), p, 60);
    const { ticks, strike } = PUNCHES[BLOW.CLAW_R];
    p.cut = BLOW.CLAW_R;
    for (let k = 0; k < ticks + 30; k++) {
      p.swing = Math.max(ticks - k, 0);
      const [l, r] = hands(watch(body, p, 1), p);
      // The other hand stays in its corner throughout.
      expect(seen(l)).toBe(true);
      expect(l.sx).toBeLessThan(-0.35);
      // Never across the centre into the other's way (the user, 2026-12-22: the hands crossed).
      expect(r.x).toBeGreaterThan(0.02);
      expect(Math.hypot(r.x - l.x, r.y - l.y, r.z - l.z)).toBeGreaterThan(0.08);
      if (k == strike) {
        // The striking hand reaching ahead near the crosshair at the strike's tick, on its side.
        expect(r.sx).toBeGreaterThan(0.02);
        expect(r.sx).toBeLessThan(0.3);
        expect(Math.abs(r.sy)).toBeLessThan(0.2);
        expect(r.z).toBeGreaterThan(0.38);
      }
      // In sight all through, swinging back to its corner through the lower third, not under it.
      expect(seen(r)).toBe(true);
      if (k > strike) {
        expect(r.sy).toBeGreaterThan(-1);
      }
    }
    // Back in its guard.
    const [, r] = hands(watch(body, p, 30), p);
    expect(seen(r)).toBe(true);
    expect(r.sx).toBeGreaterThan(0.35);
  });

  it('holds the striking hand at its impact for a landed hit’s HOLD, trembling, then resumes (the user, 2026-12-22)', () => {
    const play = (halt: boolean) => {
      const p = beast();
      const body = watch(own(), p, 60);
      const { ticks, strike } = PUNCHES[BLOW.CLAW_R];
      p.cut = BLOW.CLAW_R;
      const track: { x: number; y: number; z: number }[] = [];
      for (let k = 0; k < ticks + 12; k++) {
        p.swing = Math.max(ticks - k, 0);
        if (halt && k == strike) {
          body.halt(HOLD[0]);
        }
        track.push(hands(watch(body, p, 1), p)[1]);
      }
      return { track, strike };
    };
    const { track, strike } = play(true);
    const free = play(false).track;
    const gap = (a: { x: number; y: number; z: number }, b: typeof a) =>
      Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    // Through the hold (7 frames of 0.12 s), it stays within its tremble and the linger's creep
    // of where it struck.
    const held = Math.floor(HOLD[0] * 60) - 1;
    for (let k = strike + 1; k <= strike + held; k++) {
      expect(gap(track[k], track[strike])).toBeLessThan(0.025);
    }
    // The hold and the drawn linger are one stop, not two: a hit holds it no longer than a miss
    // lingers, give or take two frames, and it rakes on as soon after.
    const still = (t: typeof track) => {
      let n = 0;
      while (strike + n + 1 < t.length && gap(t[strike + n + 1], t[strike + n]) < 0.006) {
        n++;
      }
      return n;
    };
    expect(still(track)).toBeLessThanOrEqual(Math.max(still(free), held) + 2);
    expect(gap(track[strike + held + 6], track[strike + held])).toBeGreaterThan(0.04);
  });
});
