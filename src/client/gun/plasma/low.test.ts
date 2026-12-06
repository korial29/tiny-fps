import { describe, expect, it } from 'vitest';
import { readout } from '../display';
import { held } from '../held';
import { hunterGun } from '../kinds';
import { gun } from '../sidearm';
import { IDENT, verts } from '../testing';
import { lowGun } from './low';

/** The glow of the gun held with `ammo` shots (its body, battery band and button among it). */
const glowOf = (ammo: number | undefined, opts = {}) => {
  const out: number[] = [];
  held(out, [0, 0, 0], IDENT, 1, 1, ammo, 0, 0, 0, opts);
  return verts(out).filter(v => v.layer == -2);
};
const reds = (v: ReturnType<typeof glowOf>) => v.filter(x => x.c[0] > x.c[1] * 2).length;

describe('the plasma pistol low on its battery (the user, 2026-12-06)', () => {
  it('has a red twin of its body, built once: the same vertices, its glow red', () => {
    for (const lod of [0, 1]) {
      const [a, b] = [verts(gun(lod)), verts(lowGun(lod))];
      expect(lowGun(lod)).toBe(lowGun(lod));
      expect(b).toHaveLength(a.length);
      b.forEach((v, i) => {
        expect(v.p).toEqual(a[i].p);
        if (v.layer == -2) {
          expect(v.c[0]).toBeGreaterThan(v.c[1] * 4);
        } else {
          expect(v.c).toEqual(a[i].c);
        }
      });
    }
  });

  it('turns its lines red with its counter, at 4 shots or fewer, and blue again above', () => {
    // At 5 only the counter's digits' own red is absent: nothing red.
    expect(reds(glowOf(5))).toBe(0);
    expect(reds(glowOf(15))).toBe(0);
    for (const n of [4, 1, 0]) {
      // More than the red counter's own digits and frame.
      const counter = verts(readout(n)).filter(v => v.layer == -2 && v.c[0] > v.c[1] * 2).length;
      expect(reds(glowOf(n))).toBeGreaterThan(counter + 100);
    }
    // A runner's, which shows no counter, by the shots in his battery.
    expect(reds(glowOf(undefined, { shots: 4 }))).toBeGreaterThan(100);
    expect(reds(glowOf(undefined, { shots: 5 }))).toBe(0);
  });

  it('leaves the Hunter’s pistol as it is', () => {
    const out: number[] = [];
    held(out, [0, 0, 0], IDENT, 1, 1, 2, 0, 0, 0, { skin: true });
    expect(hunterGun(1).length).toBeGreaterThan(0);
    const body = verts(out).filter(v => v.layer == -2);
    const out2: number[] = [];
    held(out2, [0, 0, 0], IDENT, 1, 1, 12, 0, 0, 0, { skin: true });
    // The same body whatever the shots: only the counter changes.
    expect(out.length).toBe(out2.length);
    expect(body.length).toBeGreaterThan(0);
  });
});
