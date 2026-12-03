import { describe, expect, it } from 'vitest';
import { NADE, NADE_R, PLASMA_R } from '../../shared/constants/guns';
import { build } from '../../shared/world';
import { MELT, MELTS, MELT_R, surface } from '../melt';
import { BOOM, FLASH, SPLASH, createTracer } from '../beams';
import type { Orb } from '../beams';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';

const EYE: Vec3 = [0, 1.6, 0];
const FROM: Vec3 = [0.2, 1.4, -0.6];
const TO: Vec3 = [0, 1.6, -40];

const drawn = (t: ReturnType<typeof createTracer>) => {
  const out: number[] = [];
  t.draw(out, EYE);
  expect(out.length % STRIDE).toBe(0);
  expect(out.every(Number.isFinite)).toBe(true);
  return Array.from({ length: out.length / STRIDE }, (_, i) =>
    out.slice(i * STRIDE, (i + 1) * STRIDE),
  );
};

describe('the plasma balls', () => {
  const BALL: Orb = { p: [0, 1.6, -10], d: [0, 0, -1], tail: 1 };

  it('draw nothing until there is one, then a halo and a core with their trails, unlit and above 1', () => {
    const t = createTracer();
    expect(drawn(t)).toEqual([]);
    t.orbs([BALL]);
    const v = drawn(t);
    // Two discs of 8 triangles and two trails of 2.
    expect(v).toHaveLength(2 * (24 + 6));
    for (const x of v) {
      expect(x[8]).toBe(-2);
      expect(Math.max(x[6], x[7], x[9])).toBeGreaterThan(1);
    }
    // The halo is blue, the core blue-white and brighter.
    const [halo, core] = [v[0], v[30]];
    expect(halo[9]).toBeGreaterThan(2 * halo[7]);
    expect(core[7]).toBeGreaterThan(halo[7]);
    expect(core[6]).toBeGreaterThan(1);
    // Gone once the list is empty.
    t.orbs([]);
    expect(drawn(t)).toEqual([]);
  });

  it('turn their discs to the eye, round the ball', () => {
    for (const p of [BALL.p, [8, 3, 2], [0, 10, 0.5]] as Vec3[]) {
      const t = createTracer();
      t.orbs([{ ...BALL, p, tail: 0 }]);
      const v = drawn(t);
      expect(v).toHaveLength(48);
      const to = [0, 1, 2].map(k => p[k] - EYE[k]);
      const n = Math.hypot(...to);
      for (const disc of [v.slice(0, 24), v.slice(24)]) {
        const c = disc[0];
        for (const x of disc) {
          const r = [0, 1, 2].map(k => x[k] - c[k]);
          expect(Math.abs(r[0] * to[0] + r[1] * to[1] + r[2] * to[2]) / n).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('trail back along their way for `tail` metres, to a point', () => {
    const t = createTracer();
    t.orbs([{ ...BALL, tail: 1.2 }]);
    const trail = drawn(t).slice(24, 30);
    const zs = trail.map(x => x[2]);
    expect(Math.min(...zs)).toBeCloseTo(-10, 1);
    expect(Math.max(...zs)).toBeCloseTo(-8.8, 1);
    // The far end of the halo's trail is one point.
    const end = trail.filter(x => x[2] > -9);
    expect(new Set(end.map(x => x.slice(0, 3).join())).size).toBe(1);
  });

  it('grow with the distance, so that they stay a few pixels, and shrink near the eye', () => {
    const size = (p: Vec3) => {
      const t = createTracer();
      t.orbs([{ p, d: [0, 0, -1], tail: 0 }]);
      const v = drawn(t);
      return Math.hypot(...[0, 1, 2].map(k => v[1][k] - v[0][k]));
    };
    const [near, mid, far, farther] = [0.6, 5, 12.5, 40].map(z => size([0, 1.6, -z]));
    expect(near).toBeLessThan(mid / 5);
    expect(far / mid).toBeCloseTo(2.5, 6);
    expect(farther).toBeCloseTo(far, 6);
  });

  it('light what they pass: the LIT nearest to the last eye drawn from', () => {
    const t = createTracer();
    const at = (z: number): Orb => ({ ...BALL, p: [0, 1.6, z] });
    t.orbs([at(-50), at(-3), at(-20), at(-8), at(-30), at(-1)]);
    drawn(t);
    const zs = t.lights().map(l => l.p[2]);
    expect(zs).toEqual([-1, -3, -8, -20]);
    for (const l of t.lights()) {
      expect(l.color[2]).toBeGreaterThan(l.color[0]);
    }
  });
});

describe('the charge', () => {
  it('turns a charged ball orange and bigger, its light too', () => {
    const t = createTracer();
    t.orbs([{ p: [0, 1.6, -10], d: [0, 0, -1], tail: 1, power: 5 }]);
    const v = drawn(t);
    for (const x of v) {
      expect(x[6]).toBeGreaterThan(x[9] * 5);
    }
    const plain = createTracer();
    plain.orbs([{ p: [0, 1.6, -10], d: [0, 0, -1], tail: 1 }]);
    const w = (x: number[][]) => Math.hypot(...[0, 1, 2].map(k => x[1][k] - x[0][k]));
    expect(w(v) / w(drawn(plain))).toBeCloseTo(2, 6);
    expect(t.lights()[0].color[0]).toBeGreaterThan(t.lights()[0].color[2]);
  });

  it('lights a charging muzzle orange, swelling with the charge, a few centimetres even at the eye', () => {
    const t = createTracer();
    const size = (k: number) => {
      t.charging([{ p: FROM, k }]);
      const v = drawn(t);
      return Math.max(...v.map(x => Math.hypot(x[0] - FROM[0], x[1] - FROM[1], x[2] - FROM[2])));
    };
    t.charging([]);
    expect(drawn(t)).toEqual([]);
    const [low, full] = [size(0), size(1)];
    expect(full).toBeGreaterThan(low * 2);
    expect(full).toBeGreaterThan(0.04);
    expect(full).toBeLessThan(0.08);
    for (const x of drawn(t)) {
      expect(x[6]).toBeGreaterThan(x[9] * 5);
    }
    expect(t.lights().some(l => l.color[0] > l.color[2] * 5)).toBe(true);
  });

  it('flashes a charged shot orange and bigger', () => {
    const [plain, hot] = [createTracer(), createTracer()];
    plain.flash(TO);
    hot.flash(TO, false, 1);
    const w = (x: number[][]) => Math.hypot(...[0, 1, 2].map(k => x[1][k] - x[0][k]));
    expect(w(drawn(hot)) / w(drawn(plain))).toBeCloseTo(2, 6);
    expect(drawn(hot)[0][6]).toBeGreaterThan(drawn(hot)[0][9]);
  });
});

describe('the flash of a shot', () => {
  it('glows at the muzzle and lights it, smaller and dimmer as it goes, gone in FLASH seconds', () => {
    const t = createTracer();
    t.flash(FROM);
    const v = drawn(t);
    expect(v).toHaveLength(48);
    const [light] = t.lights();
    expect(light.p).toEqual(FROM);
    expect(light.color[2]).toBeGreaterThan(2 * light.color[0]);
    expect(FLASH).toBeCloseTo(0.06, 6);
    const w = (x: number[][]) => Math.hypot(...[0, 1, 2].map(k => x[1][k] - x[0][k]));
    t.update(FLASH / 2);
    expect(w(drawn(t))).toBeLessThan(w(v));
    expect(t.lights()[0].color[2]).toBeLessThan(light.color[2]);
    t.update(FLASH / 2 + 0.001);
    expect(drawn(t)).toEqual([]);
    expect(t.lights()).toEqual([]);
  });

  it('stays on the own muzzle as it moves, and where it was for the others', () => {
    const t = createTracer();
    t.flash(FROM, true);
    t.flash(TO);
    t.mount([1, 1, 1]);
    const v = drawn(t);
    expect(v.slice(0, 24).every(x => Math.hypot(x[0] - 1, x[1] - 1, x[2] - 1) < 0.1)).toBe(true);
    expect(v.slice(48).every(x => Math.hypot(x[0] - TO[0], x[1] - TO[1], x[2] - TO[2]) < 2)).toBe(
      true,
    );
  });
});

describe('the burst of a ball', () => {
  const w = (x: number[][]) => Math.hypot(...[0, 1, 2].map(k => x[1][k] - x[0][k]));
  /** A wall across z = -40, as surface() finds it for a ball flying along -z. */
  const FACE = { p: [0, 1.6, -40] as Vec3, n: [0, 0, 1] as Vec3 };

  it('of the pistol splashes small, lights near, and throws a few sparks', () => {
    const t = createTracer();
    t.burst(TO);
    const v = drawn(t);
    // The two discs of the splash, then 5 sparks of 4 triangles; no mark without a face.
    expect(v).toHaveLength(48 + 5 * 12);
    const [splash] = t.lights();
    expect(splash.p).toEqual(TO);
    expect(splash.range).toBe(3);
    t.update(SPLASH / 2);
    expect(w(drawn(t))).toBeGreaterThan(w(v));
    for (const x of drawn(t)) {
      expect(Math.hypot(x[0] - TO[0], x[1] - TO[1], x[2] - TO[2])).toBeLessThan(1);
    }
    t.update(SPLASH / 2 + 0.001);
    expect(t.lights()).toEqual([]);
    // The sparks outlast the splash, a little.
    expect(drawn(t).length).toBeGreaterThan(0);
    t.update(0.5);
    expect(drawn(t)).toEqual([]);
  });

  it('of the pistol and the rifle is a third of the old splash (the user, 2026-11-28: finer)', () => {
    const [fine, big] = [createTracer(), createTracer()];
    fine.burst(TO, true);
    big.burst(TO, true, true);
    const [f, b] = [drawn(fine), drawn(big)];
    // The station's strike keeps the old splash and its 24 sparks.
    expect(b).toHaveLength(48 + 24 * 12);
    expect(f).toHaveLength(48 + 7 * 12);
    // Under a fifth since the user's 2026-11-29 half again (an eighth before).
    expect(w(f)).toBeLessThan(w(b) / 5);
  });

  it('of the laser rifle splashes 40 % as wide (the user, 2026-11-28), lights red, and throws a few more sparks', () => {
    const [blue, red] = [createTracer(), createTracer()];
    blue.burst(TO);
    red.burst(TO, true);
    const [b, r] = [drawn(blue), drawn(red)];
    expect(r).toHaveLength(48 + 7 * 12);
    expect(w(r)).toBeCloseTo(w(b) / 2.5, 6);
    // Red over blue: in the splash's core, and every spark.
    expect(r[0][6]).toBeGreaterThan(r[0][9]);
    expect(r[r.length - 1][6]).toBeGreaterThan(r[r.length - 1][9]);
    const [light] = red.lights();
    expect(light.color[0]).toBeGreaterThan(light.color[2]);
    expect(blue.lights()[0].color[2]).toBeGreaterThan(blue.lights()[0].color[0]);
  });

  it('of the pistol and the rifle, and their marks, are half as big again (the user, 2026-11-29: too small)', () => {
    const reach = (v: number[][], at: Vec3, n = v.length) =>
      Math.max(...v.slice(0, n).map(x => Math.hypot(x[0] - at[0], x[1] - at[1])));
    const [blue, red] = [createTracer(), createTracer()];
    blue.burst(TO);
    red.burst(TO, true);
    // The splash's two discs, at their first frame: 0.2475 m and 0.099 m before.
    expect(reach(drawn(blue), TO, 48)).toBeCloseTo(0.37125, 6);
    expect(reach(drawn(red), TO, 48)).toBeCloseTo(0.1485, 6);
    const at: Vec3 = [0, 1.6, -40];
    const mark = createTracer();
    mark.burst([0, 1.6, -40 + PLASMA_R], false, false, { p: at, n: [0, 0, 1] });
    mark.update(0.3);
    expect(MELT_R).toBe(0.045);
    // The patch and its halo, at most 2 MELT_R wide: 5.5 cm before, 8.2 cm now.
    const r = reach(drawn(mark), at);
    expect(r).toBeGreaterThan(0.08);
    expect(r).toBeLessThan(2 * MELT_R);
  });

  it('leaves on its face a mark of molten metal, flat on it, that cools from yellow to red and goes', () => {
    const t = createTracer();
    t.burst([0, 1.6, -40 + PLASMA_R], false, false, FACE);
    // Past the splash and the sparks: the mark alone.
    t.update(0.3);
    const v = drawn(t);
    // The ragged patch of 10 triangles, and its halo while hot.
    expect(v).toHaveLength(2 * 30);
    for (const x of v) {
      // Flat on the wall, a few millimetres off it, within a few centimetres of the hit.
      expect(x[2]).toBeCloseTo(-40 + 0.006, 6);
      expect(Math.hypot(x[0], x[1] - 1.6)).toBeLessThan(0.12);
      expect(x[8]).toBe(-2);
    }
    // Bright yellow: red and green over 1, little blue.
    expect(v[0][6]).toBeGreaterThan(1);
    expect(v[0][7]).toBeGreaterThan(1);
    expect(v[0][9]).toBeLessThan(0.5);
    t.update(MELT * 0.5);
    const [x] = drawn(t);
    // Cooler: orange to red, the green down.
    expect(x[6]).toBeGreaterThan(2 * x[7]);
    expect(drawn(t)).toHaveLength(30);
    t.update(MELT);
    expect(drawn(t)).toEqual([]);
  });

  it('keeps at most a handful of flashes and splashes, of sparks, and MELTS marks', () => {
    const t = createTracer();
    for (let i = 0; i < 200; i++) {
      t.burst(TO, false, false, FACE);
      t.flash(FROM);
    }
    t.update(0.3);
    expect(drawn(t)).toHaveLength(MELTS * 2 * 30);
    expect(t.lights().length).toBeLessThanOrEqual(4);
  });
});

describe('the face a ball bursts on', () => {
  /** A roof at y = 0 and a wall across z = -20. */
  const WORLD = build({
    brushes: [
      { min: [-50, -30, -50], max: [50, 0, 50], top: 0, side: 0 },
      { min: [-50, 0, -21], max: [50, 8, -20], top: 0, side: 0 },
    ],
    teams: [
      { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
      { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
    ],
    floor: -25,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
  });
  const close = (a: Vec3, b: Vec3) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 5));

  it('is the wall or the roof the ball stopped PLASMA_R short of, with its normal', () => {
    const wall = surface(WORLD, [1, 1.6, -20 + PLASMA_R], [0, 0, -1])!;
    close(wall.p, [1, 1.6, -20]);
    close(wall.n, [0, 0, 1]);
    // Down onto the roof at a slant: the roof's normal, not the way back up the shot.
    const d = [0, -Math.SQRT1_2, -Math.SQRT1_2] as Vec3;
    const roof = surface(WORLD, [0, PLASMA_R * Math.SQRT2, -5], d)!;
    close(roof.n, [0, 1, 0]);
    expect(roof.p[1]).toBeCloseTo(0, 5);
  });

  it('is nothing on a body in the open, or with no way known', () => {
    expect(surface(WORLD, [0, 1.6, -5], [0, 0, -1])).toBeUndefined();
    expect(surface(WORLD, [1, 1.6, -20 + PLASMA_R], [0, 0, 0])).toBeUndefined();
  });
});

describe('the shock of the katana', () => {
  const AT: Vec3 = [3, 1, -4];

  it('bursts into cyan sparks and bolts around the runner, drawn finite and unlit', () => {
    const t = createTracer();
    t.shock(AT);
    const v = drawn(t);
    expect(v.length).toBeGreaterThan(30);
    for (const x of v) {
      expect(x[8]).toBe(-2);
      // Cyan and white: blue and green over red.
      expect(x[9]).toBeGreaterThan(x[6]);
    }
    // Everything is near him.
    for (const x of v) {
      expect(Math.hypot(x[0] - AT[0], x[1] - AT[1], x[2] - AT[2])).toBeLessThan(2);
    }
  });

  it('flickers out: the bolts in a tenth of a second, the sparks in a quarter', () => {
    const t = createTracer();
    t.shock(AT);
    const n = drawn(t).length;
    t.update(0.1);
    expect(drawn(t).length).toBeGreaterThan(0);
    expect(drawn(t).length).toBeLessThan(n);
    t.update(0.2);
    expect(drawn(t)).toEqual([]);
    expect(t.lights()).toEqual([]);
  });

  it('crackles a few bolts around his middle each frame, short ones, and they do not pile up', () => {
    const t = createTracer();
    for (let i = 0; i < 60; i++) {
      t.crackle(AT);
      t.update(1 / 60);
    }
    const v = drawn(t);
    expect(v.length).toBeGreaterThan(0);
    // A few ribbons of 12 vertices at most each: not hundreds.
    expect(v.length).toBeLessThan(24 * 24);
    for (const x of v) {
      expect(Math.hypot(x[0] - AT[0], x[1] - AT[1], x[2] - AT[2])).toBeLessThan(1.2);
    }
    // Ceases with the shock.
    t.update(0.2);
    expect(drawn(t)).toEqual([]);
  });

  it('draws the same bolts on the same run, and different ones from frame to frame', () => {
    const run = () => {
      const t = createTracer();
      t.crackle(AT);
      t.crackle(AT);
      return drawn(t);
    };
    expect(run()).toEqual(run());
    const t = createTracer();
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      t.update(1);
      t.crackle(AT);
      seen.add(JSON.stringify(drawn(t)));
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('lights the shocked runner cyan for a moment, with the light of at most two bolts', () => {
    const t = createTracer();
    t.shock(AT);
    const l = t.lights();
    expect(l.length).toBeGreaterThan(0);
    expect(l.length).toBeLessThanOrEqual(2);
    expect(l[0].color[2]).toBeGreaterThan(l[0].color[0]);
  });
});

describe('the laser rifle\u2019s shots', () => {
  it('are balls in red, smaller than the gun\u2019s, with a red flash', () => {
    const t = createTracer();
    t.orbs([{ p: [0, 1.6, -10], d: [0, 0, -1], tail: 1, power: 0 }]);
    const red = drawn(t);
    expect(red.length).toBeGreaterThan(0);
    for (const x of red) {
      expect(x[6]).toBeGreaterThan(x[9]);
    }
    const blue = createTracer();
    blue.orbs([{ p: [0, 1.6, -10], d: [0, 0, -1], tail: 1 }]);
    const span = (v: number[][]) => Math.max(...v.map(x => x[0])) - Math.min(...v.map(x => x[0]));
    expect(span(red)).toBeLessThan(span(drawn(blue)));
    const f = createTracer();
    f.flash(FROM, true, -1);
    for (const x of drawn(f)) {
      expect(x[6]).toBeGreaterThan(x[9]);
    }
  });
});

describe('a grenade', () => {
  it('is a small orange core with a thin trail in flight, and lights what it passes', () => {
    const t = createTracer();
    t.orbs([{ p: [0, 1.6, -10], d: [0, -0.6, -0.8], tail: 1, power: NADE }]);
    const v = drawn(t);
    expect(v).toHaveLength(2 * (24 + 6));
    for (const x of v) {
      expect(x[8]).toBe(-2);
      expect(x[6]).toBeGreaterThan(2 * x[9]);
    }
    expect(t.lights()).toHaveLength(1);
  });

  it('bursts in a fireball that swells and shrinks away within NADE_R, with embers and a strong, wide light', () => {
    const t = createTracer();
    t.blast(TO);
    /** The fireball's vertices (the embers come after them): how far the furthest is from the burst. */
    const wide = () =>
      Math.max(
        ...drawn(t)
          .slice(0, 6 * 24 + 3 * 48)
          .map(x => Math.hypot(x[0] - TO[0], x[1] - TO[1], x[2] - TO[2])),
      );
    // Six puffs of 8 triangles, three discs of 16, and 40 embers of 4.
    expect(drawn(t)).toHaveLength(6 * 24 + 3 * 48 + 40 * 12);
    const [light] = t.lights();
    expect(light.p).toEqual(TO);
    expect(light.range).toBeGreaterThanOrEqual(3 * NADE_R);
    expect(light.color[0]).toBeGreaterThan(light.color[2]);
    // At its widest a quarter of the way, its true size even 40 m off; then it shrinks.
    t.update(BOOM / 4);
    const peak = wide();
    expect(peak).toBeGreaterThan(0.3 * NADE_R);
    expect(peak).toBeLessThan(NADE_R);
    t.update(BOOM / 4);
    expect(wide()).toBeLessThan(peak);
    expect(t.lights()[0].color[0]).toBeLessThan(light.color[0]);
    // Orange and white-hot: red over blue everywhere.
    for (const x of drawn(t)) {
      expect(x[6]).toBeGreaterThanOrEqual(x[9]);
    }
    t.update(BOOM / 2 + 0.001);
    expect(t.lights()).toEqual([]);
    // The embers outlast the fireball, falling, then nothing is left.
    expect(drawn(t).length).toBeGreaterThan(0);
    t.update(1);
    expect(drawn(t)).toEqual([]);
  });
});

describe('a vehicle’s damage', () => {
  it('draws an arc as a short jagged bolt between its two ends, lit by itself, gone in a twentieth of a second', () => {
    const t = createTracer();
    const [a, b]: Vec3[] = [
      [1, 1, -6],
      [1.3, 1.2, -6.1],
    ];
    t.arc(a, b);
    const v = drawn(t);
    expect(v.length).toBeGreaterThan(0);
    for (const x of v) {
      expect(x[8]).toBe(-2);
      // Within its length of the two ends.
      expect(Math.hypot(x[0] - a[0], x[1] - a[1], x[2] - a[2])).toBeLessThan(0.8);
    }
    // A faint point of light at it, and one at its fork.
    expect(t.lights().length).toBe(2);
    expect(Math.hypot(...t.lights()[0].p.map((c, i) => c - a[i]))).toBeLessThan(0.5);
    t.update(0.06);
    expect(drawn(t)).toEqual([]);
    expect(t.lights()).toEqual([]);
    // Many at once are kept: a hull at its last health arcs at eleven places.
    for (let k = 0; k < 40; k++) {
      t.arc(a, b);
    }
    expect(drawn(t).length).toBe(40 * v.length);
    // Thick enough to be seen from where a vehicle is seen: `wide` times the katana's bolts, and
    // more with the distance.
    const area = (wide: number, from: Vec3, to: Vec3) => {
      const u = createTracer();
      u.arc(from, to, wide);
      const x = drawn(u);
      let sum = 0;
      for (let i = 0; i + 2 < x.length; i += 3) {
        const [p, q] = [1, 2].map(k => [0, 1, 2].map(j => x[i + k][j] - x[i][j]));
        sum +=
          Math.hypot(
            p[1] * q[2] - p[2] * q[1],
            p[2] * q[0] - p[0] * q[2],
            p[0] * q[1] - p[1] * q[0],
          ) / 2;
      }
      return sum;
    };
    expect(area(6, a, b)).toBeCloseTo(2 * area(3, a, b), 6);
    const away = (z: number): Vec3[] => [
      [1, 1, z],
      [1.3, 1.2, z - 0.1],
    ];
    expect(area(3, ...(away(-30) as [Vec3, Vec3]))).toBeGreaterThan(1.5 * area(3, a, b));
  });

  it('blows a vehicle up in a fireball `size` times a grenade’s, with a wider light', () => {
    const wide = (size?: number) => {
      const t = createTracer();
      t.blast(TO, size);
      t.update(BOOM / 4);
      const far = Math.max(
        ...drawn(t)
          .slice(0, 6 * 24 + 3 * 48)
          .map(x => Math.hypot(x[0] - TO[0], x[1] - TO[1], x[2] - TO[2])),
      );
      return [far, t.lights()[0].range];
    };
    const [one, big] = [wide(), wide(2.2)];
    expect(big[0]).toBeGreaterThan(2 * one[0]);
    expect(big[0]).toBeLessThan(2.4 * one[0]);
    expect(big[1]).toBeCloseTo(2.2 * one[1], 5);
  });

  it('sends a shock wave out along the ground: a flat ring that widens to its radius and fades', () => {
    const t = createTracer();
    t.ring([0, 0.1, -20], 9);
    const radii = () => drawn(t).map(x => Math.hypot(x[0], x[2] + 20));
    const glow = () => Math.max(...drawn(t).map(x => x[6]));
    t.update(BOOM / 10);
    const v = drawn(t);
    // 24 quads, flat on the ground.
    expect(v).toHaveLength(24 * 6);
    expect(v.every(x => x[1] === 0.1 && x[8] === -2)).toBe(true);
    const [early, bright] = [Math.max(...radii()), glow()];
    expect(early).toBeGreaterThan(2);
    expect(early).toBeLessThan(4);
    // A band: its inner edge nine tenths of the outer.
    expect(Math.min(...radii())).toBeCloseTo(0.9 * early, 5);
    t.update((BOOM * 7) / 10);
    expect(Math.max(...radii())).toBeGreaterThan(7.5);
    expect(Math.max(...radii())).toBeLessThanOrEqual(9);
    expect(glow()).toBeLessThan(bright / 3);
    t.update(BOOM / 4);
    expect(drawn(t)).toEqual([]);
  });
});

describe('the blood of a glory kill', () => {
  it('flies out in dark red drops that do not glow, falls, and is gone in a little over half a second', () => {
    const t = createTracer();
    const at: Vec3 = [0, 1.6, -3];
    t.gore(at, 5);
    const v = drawn(t);
    // Five drops of five triangles.
    expect(v).toHaveLength(5 * 5 * 3);
    for (const x of v) {
      expect(x[6]).toBeGreaterThan(5 * Math.max(x[7], x[9]));
      expect(x[6]).toBeLessThan(1);
    }
    t.update(0.4);
    expect(Math.max(...drawn(t).map(x => x[1]))).toBeLessThan(at[1] + 0.5);
    t.update(0.25);
    expect(drawn(t)).toEqual([]);
  });
});
