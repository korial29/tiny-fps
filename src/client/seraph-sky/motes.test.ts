import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { Verts } from '../verts';
import { createMotes, thick } from './motes';
import {
  EMBERS,
  FADE,
  FEATHERS,
  FIRE_FADE,
  GLOW,
  HALF,
  HEAT,
  MOTE_VERTS,
  PIXEL,
  SPARKS,
} from './data';

const DEF = MAPS.seraphfall;
const FIRES = DEF.fires!;
const AHEAD: Vec3 = [0, 0, -1];
/** The motes drawn from `eye` at `now`: each one's centre, radius along x, grey, opacity and blue. */
const drawn = (eye: Vec3, now: number, fwd = AHEAD, def: Pick<WorldDef, 'fires'> = DEF) => {
  const out: number[] = [];
  createMotes(def)(out, eye, fwd, now);
  expect(out.length % (MOTE_VERTS * STRIDE)).toBe(0);
  const motes = [];
  for (let i = 0; i < out.length; i += MOTE_VERTS * STRIDE) {
    const c = [0, 0, 0];
    let [lo, hi] = [Infinity, -Infinity];
    for (let k = i; k < i + MOTE_VERTS * STRIDE; k += STRIDE) {
      c[0] += out[k] / MOTE_VERTS;
      c[1] += out[k + 1] / MOTE_VERTS;
      c[2] += out[k + 2] / MOTE_VERTS;
      lo = Math.min(lo, out[k]);
      hi = Math.max(hi, out[k]);
      expect(out[k + 8]).toBe(-3);
      expect(Math.hypot(out[k + 3], out[k + 4], out[k + 5])).toBeCloseTo(1, 6);
      expect(out[k + 7]).toBe(out[i + 7]);
    }
    motes.push({ c, r: (hi - lo) / 2, grey: out[i + 6], alpha: out[i + 7], blue: out[i + 9] });
  }
  return motes;
};
const far = (c: number[], p: ArrayLike<number>) =>
  Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]);
/** Out of sight of every fire. */
const AWAY: Vec3 = [200, 20, 100];

describe("Seraphfall's motes", () => {
  it('are a function of the time alone: the same frame twice, another a moment later', () => {
    const draw = createMotes(DEF);
    const [a, b, c]: number[][] = [[], [], []];
    draw(a, [28, 0, 140], AHEAD, 12);
    draw(c, [28, 0, 140], AHEAD, 12.5);
    draw(b, [28, 0, 140], AHEAD, 12);
    expect(b).toEqual(a);
    expect(c).not.toEqual(a);
    expect(a.length).toBeGreaterThan(0);
  });

  it('write into the frame what they write into an array, in whole soft balls of smoke', () => {
    const v = new Verts();
    v.push(1, 2, 3);
    createMotes(DEF)(v, [28, 0, 140], AHEAD, 3);
    const plain: number[] = [1, 2, 3];
    createMotes(DEF)(plain, [28, 0, 140], AHEAD, 3);
    expect(v.slice(0, v.length)).toEqual(plain);
    expect((plain.length - 3) % (MOTE_VERTS * STRIDE)).toBe(0);
  });

  it('never pass their budget: every mote of the air and of every fire, 60 vertices each', () => {
    for (const eye of [AWAY, [28, -4, 130], [40, 17.7, 184]] as Vec3[]) {
      for (let t = 0; t < 40; t += 3.7) {
        expect(drawn(eye, t).length).toBeLessThanOrEqual(EMBERS + FEATHERS + FIRES.length * SPARKS);
      }
    }
    expect((EMBERS + FEATHERS + FIRES.length * SPARKS) * MOTE_VERTS).toBeLessThan(19000);
  });

  it('keep the air around the eye: every mote within its fade, ahead of the eye, gone before it wraps', () => {
    expect(FADE[1]).toBeLessThan(HALF);
    for (let t = 0; t < 60; t += 2.9) {
      const motes = drawn(AWAY, t);
      expect(motes.length).toBeGreaterThan(3);
      for (const m of motes) {
        expect(far(m.c, AWAY)).toBeLessThan(FADE[1]);
        expect(m.c[2]).toBeLessThan(AWAY[2] + 0.5);
        expect(m.alpha).toBeGreaterThan(0);
        expect(m.alpha).toBeLessThanOrEqual(GLOW);
      }
    }
  });

  it('follow the eye: the same air wherever it stands', () => {
    const n = (eye: Vec3) =>
      Array.from({ length: 30 }, (_, i) => drawn(eye, i * 1.3).length).reduce((a, b) => a + b);
    const [here, there] = [n([200, 0, 100]), n([-400, 0, 900])];
    expect(Math.abs(here - there)).toBeLessThan(here * 0.25);
  });

  it('are embers (no blue: the shader turns them orange) and feathers (white, longer than wide)', () => {
    const motes = Array.from({ length: 20 }, (_, i) => drawn(AWAY, i * 2.1)).flat();
    const embers = motes.filter(m => m.blue === 0);
    const feathers = motes.filter(m => m.blue !== 0);
    expect(embers.length).toBeGreaterThan(20);
    expect(feathers.length).toBeGreaterThan(5);
    expect(embers.length).toBeGreaterThan(feathers.length);
    for (const f of feathers) {
      expect(f.blue).toBe(f.grey);
    }
    for (const e of embers) {
      expect(e.grey).toBe(HEAT);
      expect(e.r).toBeLessThan(0.08);
    }
  });

  it('thin out with the height: all the embers at the keel, one in six by the halo', () => {
    expect(thick(-6, -6)).toBe(1);
    expect(thick(31, -6)).toBeLessThan(0.25);
    expect(thick(500, -6)).toBeCloseTo(0.16);
    for (let y = -30; y < 60; y += 5) {
      expect(thick(y + 5, -6)).toBeLessThanOrEqual(thick(y, -6));
    }
    const embers = (y: number) =>
      Array.from({ length: 40 }, (_, i) => drawn([200, y, 100], i * 1.7))
        .flat()
        .filter(m => m.blue === 0).length;
    expect(embers(-6)).toBeGreaterThan(embers(30) * 2);
  });

  it('rise from each fire in a column, seen from farther than the air', () => {
    const f = FIRES[0];
    const eye: Vec3 = [f[0], f[1] + 3, f[2] + 30];
    expect(FADE[1]).toBeLessThan(30);
    expect(FIRE_FADE[0]).toBeGreaterThan(30);
    let seen = 0;
    for (let t = 0; t < 30; t += 1.9) {
      const sparks = drawn(eye, t).filter(m => far(m.c, eye) > FADE[1]);
      seen += sparks.length;
      for (const s of sparks) {
        expect(FIRES.some(g => Math.hypot(s.c[0] - g[0], s.c[2] - g[2]) < 3)).toBe(true);
        expect(s.c[1]).toBeGreaterThan(f[1]);
        expect(s.c[1]).toBeLessThan(f[1] + 20);
        expect(s.blue).toBe(0);
      }
    }
    expect(seen).toBeGreaterThan(SPARKS);
  });

  it('are never thinner than a pixel or two: a far mote is drawn wider and fainter', () => {
    for (let t = 0; t < 30; t += 2.3) {
      for (const m of drawn(AWAY, t)) {
        expect(m.r).toBeGreaterThan(far(m.c, AWAY) * PIXEL * 0.15);
      }
      // An ember's own axes are the world's: its radius along x is its radius.
      for (const m of drawn(AWAY, t).filter(e => e.blue === 0)) {
        expect(m.r).toBeGreaterThanOrEqual(far(m.c, AWAY) * PIXEL * 0.999);
      }
    }
  });

  it('draws only the air over a map without fires', () => {
    const motes = drawn([0, 0, 0], 4, AHEAD, { fires: undefined });
    expect(motes.length).toBeGreaterThan(0);
    expect(motes.length).toBeLessThanOrEqual(EMBERS + FEATHERS);
  });
});
