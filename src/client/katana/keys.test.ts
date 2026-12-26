import { describe, expect, it } from 'vitest';
import { CUTS } from '../../shared/constants/blade';
import { CUT, SPECIAL_CUT } from '../../shared/types';
import { BEHIND } from './constants';
import { GUARD } from './poses';
import { stroke } from './keys';
import { dot, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { away, tipAt, strikeOf, steps } from './testing';

describe('the cuts', () => {
  it('start and end in the guard, the same for all of them, the blade rising ahead from the bottom of the view', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      for (const p of [0, 1]) {
        stroke(cut, p)
          .slice(0, 6)
          .forEach((v, i) => expect(v).toBeCloseTo(GUARD[i], 9));
      }
    }
    const tip = tipAt(CUT.THRUST, 0);
    expect(Math.abs(tip[0])).toBeLessThan(0.4);
    expect(tip[1]).toBeGreaterThan(0.45);
    expect(tip[2]).toBeGreaterThan(0.85);
    // The hands low, a quarter of a metre under the eye.
    expect(GUARD[1]).toBeLessThan(-0.2);
  });

  it('swings the whole arms: the hands go round a wide arc, within the reach of both arms', () => {
    // The shoulders in the keys' space, which turns with the chest (trunk(), body.ts): they stay
    // where they are in it. And the reach of an arm to the grip.
    const [right, left]: Vec3[] = [
      [0.19, -0.17, -0.08],
      [-0.19, -0.17, -0.08],
    ];
    for (const cut of Object.values(CUT)) {
      const path = steps(0, 1).map(p => stroke(cut, p).slice());
      for (const k of path) {
        const g = unit([k[3], k[4], k[5]]);
        const l: Vec3 = [k[0] - BEHIND * g[0], k[1] - BEHIND * g[1], k[2] - BEHIND * g[2]];
        // An arm and a fist, and the shoulder coming forward and the trunk bending toward a long
        // reach (wield(), trunk()): roughly here, exactly in body/carry.test's grip through every cut.
        expect(away([k[0], k[1], k[2]], right)).toBeLessThan(0.7);
        expect(away(l, left)).toBeLessThan(0.7);
        expect(k[2]).toBeGreaterThan(0.08);
      }
      // How far the hands travel in each direction over the cut.
      const span = [0, 1, 2].map(
        i => Math.max(...path.map(k => k[i])) - Math.min(...path.map(k => k[i])),
      );
      const base = cut % SPECIAL_CUT;
      if (base === CUT.LEFT || base === CUT.RIGHT) {
        // On a diagonal: across and down.
        expect(span[0]).toBeGreaterThan(0.35);
        expect(span[1]).toBeGreaterThan(0.3);
      } else if (base === CUT.SLASH) {
        expect(span[1]).toBeGreaterThan(0.38);
      } else {
        expect(span[2]).toBeGreaterThan(0.15);
      }
    }
    // Up over the shoulder the cut comes from, and out low at the other side.
    expect(stroke(CUT.LEFT, 0.24)[0]).toBeLessThan(-0.15);
    expect(stroke(CUT.LEFT, 0.5)[0]).toBeGreaterThan(0.2);
    expect(stroke(CUT.RIGHT, 0.24)[0]).toBeGreaterThan(0.2);
    expect(stroke(CUT.RIGHT, 0.5)[0]).toBeLessThan(-0.05);
    expect(stroke(CUT.SLASH, 0.28)[1]).toBeGreaterThan(0);
  });

  it('aims at the middle of the view at the strike: high and to the left, which the straight wrists bring onto the crosshair', () => {
    // The point the keys aim at; where it goes is body/carry.test's: the arms' grip (lock()) lowers it.
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      const [x, y, z] = tipAt(cut, strikeOf(cut));
      expect(Math.abs(x)).toBeLessThan(0.35);
      expect(Math.abs(y)).toBeLessThan(0.3);
      expect(z).toBeGreaterThan(1.1);
    }
  });

  it('thrusts straight forward: the hands come back, the point lunges out to its longest at the strike and holds there', () => {
    const s = strikeOf(CUT.THRUST);
    const z = (p: number) => tipAt(CUT.THRUST, p)[2];
    // Pulled back: the grip comes 15 cm toward the body.
    expect(stroke(CUT.THRUST, 0.27)[2]).toBeLessThan(GUARD[2] - 0.15 + 1e-9);
    // Out: forward all the way from the pull to the strike.
    steps(0.28, s)
      .slice(1)
      .forEach((p, i, all) => expect(z(p)).toBeGreaterThan(z(all[i - 1] ?? 0.28) - 1e-9));
    // (by 6 cm in the keys: the arms carry the point on further, see body/carry.test)
    expect(z(s) - z(0.28)).toBeGreaterThan(0.06);
    const longest = Math.max(...steps(0, 1, 200).map(z));
    expect(z(s)).toBeGreaterThan(longest - 0.05);
    // Further out than the guard, and held a beat: the point stays within 7 cm for a fifth of the swing.
    expect(z(s)).toBeGreaterThan(z(0) + 0.05);
    for (const p of steps(s, s + 0.2, 10)) {
      expect(away(tipAt(CUT.THRUST, p), tipAt(CUT.THRUST, s))).toBeLessThan(0.07);
    }
    // The point stays near the line of the look all through the lunge.
    for (const p of steps(0.3, s + 0.2)) {
      expect(Math.abs(tipAt(CUT.THRUST, p)[0])).toBeLessThan(0.2);
    }
  });

  it('cuts across on a diagonal: from high on its side, down through the middle, to low on the other', () => {
    for (const [cut, sign] of [
      [CUT.LEFT, 1],
      [CUT.RIGHT, -1],
    ]) {
      const s = strikeOf(cut);
      const at = (p: number) => tipAt(cut, p);
      // Raised on the side it comes from: the point up and out over that shoulder.
      expect(sign * at(0.24)[0]).toBeLessThan(-0.6);
      expect(at(0.24)[1]).toBeGreaterThan(0.5);
      // Down and across through the strike, in one go, to where the blade stops (it settles from there).
      const path = steps(s - 0.07, s + 0.04);
      path.forEach((p, i) => {
        if (i) {
          expect(at(p)[1]).toBeLessThan(at(path[i - 1])[1] + 1e-6);
          expect(sign * at(p)[0]).toBeGreaterThan(sign * at(path[i - 1])[0] - 2e-3);
        }
      });
      // Low on the other side after it (less far for the cut from the right, where the right arm
      // reaches across the body).
      expect(sign * at(0.55)[0]).toBeGreaterThan(sign * at(0.24)[0] + 0.6);
      expect(at(0.55)[1]).toBeLessThan(-0.2);
    }
  });

  it('keeps the blade in the plane of each cut, never out level to a side nor back behind the hands (the user, 2026-11-08)', () => {
    for (const cut of [CUT.LEFT, CUT.RIGHT, CUT.SLASH, CUT.ARC_L, CUT.ARC_R, CUT.LEAP]) {
      const b = (p: number) => unit(stroke(cut, p).slice(3, 6) as Vec3);
      const s = strikeOf(cut);
      // The plane the wind-up and the strike span: every blade from the top of the wind-up to the
      // follow-through lies in it (out of the guard and back to it, the blade turns into it).
      const [w, x] = [b(s - 0.07), b(s)];
      const n = unit([
        w[1] * x[2] - w[2] * x[1],
        w[2] * x[0] - w[0] * x[2],
        w[0] * x[1] - w[1] * x[0],
      ]);
      for (const p of steps(0.3, 0.62)) {
        expect(Math.abs(dot(b(p), n)), `cut ${cut} at ${p}`).toBeLessThan(0.02);
      }
      for (const p of steps(0, 1, 80)) {
        expect(Math.abs(b(p)[0]), `cut ${cut} at ${p}`).toBeLessThan(0.8);
        expect(b(p)[2], `cut ${cut} at ${p}`).toBeGreaterThan(-0.35);
      }
    }
  });

  it('slashes down from above the head through the middle of the view: from high to low', () => {
    const s = strikeOf(CUT.SLASH);
    const y = (p: number) => tipAt(CUT.SLASH, p)[1];
    // Raised over the head, the blade upright: the point high over the eye, the hands up too.
    expect(y(0.28)).toBeGreaterThan(0.9);
    expect(Math.abs(tipAt(CUT.SLASH, 0.28)[2])).toBeLessThan(0.4);
    expect(stroke(CUT.SLASH, 0.28)[1]).toBeGreaterThan(0);
    // Then down, never back up, to far below the view, stopped with the point ahead (the user, 2026-12-26).
    expect(y(0.6)).toBeLessThan(-0.65);
    const path = steps(0.34, s + 0.05).map(y);
    path.forEach((v, i) => i && expect(v).toBeLessThanOrEqual(path[i - 1] + 1e-6));
    expect(y(s - 0.04)).toBeGreaterThan(0.1);
    expect(y(s + 0.04)).toBeLessThan(-0.1);
    // Down the middle, not across (the strike aimed a little left, for the straight wrists).
    for (const p of steps(0.13, 0.66)) {
      expect(Math.abs(tipAt(CUT.SLASH, p)[0])).toBeLessThan(0.35);
    }
  });

  it('winds up before the strike, goes fastest through it and recovers after', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      const { ticks, strike } = CUTS[cut];
      const pts = Array.from({ length: ticks + 1 }, (_, i) => tipAt(cut, i / ticks));
      const speed = pts.slice(1).map((q, i) => away(q, pts[i]));
      // The fastest tick is within five of the strike: the swing is quickest there.
      const fastest = speed.indexOf(Math.max(...speed)) + 0.5;
      expect(Math.abs(fastest - strike)).toBeLessThanOrEqual(5);
      // The recovery, the last third, is slow.
      const end = speed.slice(-Math.floor(ticks / 3));
      expect(end.reduce((a, b) => a + b, 0) / end.length, `cut ${cut}`).toBeLessThan(
        Math.max(...speed) * 0.55,
      );
      expect(speed.at(-1)!, `cut ${cut}`).toBeLessThan(Math.max(...speed) * 0.2);
      // More of the swing is after the strike than before: it recovers.
      expect(ticks - strike).toBeGreaterThan(strike);
    }
  });

  it('never has a blade direction near zero, and every number is finite', () => {
    for (const cut of [0, 1, 2, 3]) {
      for (const p of steps(0, 1, 60)) {
        const k = stroke(cut, p);
        expect(k.every(Number.isFinite)).toBe(true);
        expect(Math.hypot(k[3], k[4], k[5])).toBeGreaterThan(0.35);
        expect(Math.hypot(k[3], k[4], k[5])).toBeLessThan(1.2);
      }
    }
  });

  it('turns the blade smoothly, even in the widest swings', () => {
    for (const cut of [0, 1, 2, 3]) {
      let was: Vec3 | undefined;
      for (const p of steps(0, 1, 400)) {
        const k = stroke(cut, p);
        const l = Math.hypot(k[3], k[4], k[5]);
        const d = [k[3] / l, k[4] / l, k[5] / l] as Vec3;
        if (was) {
          expect(Math.acos(Math.min(dot(was, d), 1))).toBeLessThan(0.15);
        }
        was = d;
      }
    }
  });

  it('cuts from the right the other way round, its blade pointing the other way', () => {
    const [l, r] = [CUT.LEFT, CUT.RIGHT].map(c => stroke(c, 0.3).slice());
    expect(r[0]).toBeGreaterThan(GUARD[0]);
    expect(l[0]).toBeLessThan(GUARD[0]);
    expect(r[3]).toBeCloseTo(-l[3], 1);
    expect(r[5]).toBeCloseTo(l[5], 1);
  });
});

describe('the arc’s cut', () => {
  it('comes down across from high on its side on a wider diagonal, and the cut from the right winds up as the one from the left turned round', () => {
    for (const [cut, sign] of [
      [CUT.ARC_L, 1],
      [CUT.ARC_R, -1],
    ]) {
      const s = CUTS[cut].strike / CUTS[cut].ticks;
      const [up, low] = [stroke(cut, 0.3).slice(), stroke(cut, 0.6).slice()];
      // The hands out on its side, the point high over them, then the hands low on the other side.
      expect(sign * up[0]).toBeLessThan(-0.2);
      expect(tipAt(cut, 0.3)[1]).toBeGreaterThan(0.5);
      expect(sign * low[0]).toBeGreaterThan(0.1);
      expect(low[1]).toBeLessThan(-0.4);
      // The blade forward at the strike.
      expect(unit(stroke(cut, s).slice(3, 6) as Vec3)[2]).toBeGreaterThan(0.8);
      // Wider than the cut across: the point further out on its side at the top.
      expect(sign * tipAt(cut, 0.3)[0]).toBeLessThan(sign * tipAt(cut - 4, 0.24)[0]);
    }
    // The same wind-up, turned round: its keys (between them, the guard's pull, which is not).
    for (const p of [0.14, 0.3]) {
      const [l, r] = [stroke(CUT.ARC_L, p).slice(), stroke(CUT.ARC_R, p)];
      expect(r[0]).toBeCloseTo(-l[0], 9);
      expect(r[3]).toBeCloseTo(-l[3], 9);
      expect(r[1]).toBeCloseTo(l[1], 9);
    }
  });
});
