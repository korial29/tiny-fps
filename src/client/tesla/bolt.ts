// The Tesla gun's bolt, from the muzzle to the enemy it holds or the wall: a new shape each frame.
// Braided (the user, 2026-12-12): STRANDS lightnings twist round its axis, branches fork off it and
// one strikes the wall or the floor near it now and then, a violet splash where it ends.
import { KINK, ZAP, ZAP_FAR, ZAP_GRIP } from '../beams/constants';
import { disc } from '../beams/geometry';
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import {
  BRAID,
  BRANCH_STEP,
  BRANCH_STEPS,
  BRANCHES,
  FIRST,
  FIRST_WIDE,
  HALO,
  OWN_BRAID,
  OWN_STRANDS,
  SPIN,
  SPIKES,
  SPLASH_BODY,
  SPLASH_RGB,
  SPLASH_WALL,
  STRANDS,
  STRIKE_NEAR,
  STRIKE_STEPS,
  TWIST,
} from './constants';
import { strand } from './strand';
import type { Zap } from './types';

/** How many strands the bolt has: fewer in its shooter's own view. */
export const strandsOf = (own: boolean) => (own ? OWN_STRANDS : STRANDS);

/** Appends the bolt `z`, seen from `eye`; `rnd` gives numbers in [-1, 1). */
export const bolt = (out: Out, z: Zap, eye: Vec3, rnd: () => number) => {
  const { a, b, k: grip = 0, on, strike, age = 1 } = z;
  // A bolt that has held its target a while is up to ZAP_GRIP times as thick, its halo brighter;
  // in its first frames it flashes out FIRST_WIDE times as thick.
  const first = age < FIRST ? 1 - age / FIRST : 0;
  const wide = (1 + (ZAP_GRIP - 1) * grip) * (1 + (FIRST_WIDE - 1) * first);
  const bright = (1 + 0.2 * grip) * (1 + 0.6 * first);
  const glow = ZAP.map(([w, rgb]) => [w * wide, rgb.map(c => c * bright)] as const);
  const fine = glow.map(([w, rgb]) => [w * 0.45, rgb.map(c => c * 0.8)] as const);
  const d = sub(b, a);
  const l = Math.hypot(...d);
  // The own bolt goes straight away from the eye: as thick, thrown about and kinked all along, its
  // far end would pile up on whom it holds and hide him.
  const own = Math.hypot(...sub(eye, a)) < 2;
  const n = Math.min(Math.max(Math.ceil(l / KINK), 4), own ? 14 : 40);
  const along = (i: number, m = n) => (own ? (i / m) ** 1.6 : i / m);
  const slim = (t: number) => (own ? 1 / (1 + (t * l) / ZAP_FAR) : 1);
  const jag = Math.min(l, 4) * 0.04;
  const off = (p: Vec3, k: number): Vec3 => [
    p[0] + rnd() * k * jag,
    p[1] + rnd() * k * jag,
    p[2] + rnd() * k * jag,
  ];
  // Across the bolt: two axes round which its strands twist.
  const f = unit(d);
  const u = unit(cross(f, Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(f, u);
  const count = strandsOf(own);
  let main: Vec3[] = [];
  for (let s = 0; s < count; s++) {
    // The first strand has every kink, the others half as many and thinner.
    const m = s ? Math.max(Math.ceil(n / 2), 3) : n;
    const turn = (2 * Math.PI * s) / count + age * SPIN;
    const line: Vec3[] = [a];
    for (let i = 1; i < m; i++) {
      const t = along(i, m);
      const r =
        (own ? OWN_BRAID : BRAID) * Math.sqrt(Math.sin(Math.PI * t)) * slim(t) * Math.sqrt(wide);
      const w = turn + 2 * Math.PI * TWIST * t * l;
      const [c, sn] = [Math.cos(w) * r, Math.sin(w) * r];
      const p: Vec3 = [
        a[0] + d[0] * t + u[0] * c + v[0] * sn,
        a[1] + d[1] * t + u[1] * c + v[1] * sn,
        a[2] + d[2] * t + u[2] * c + v[2] * sn,
      ];
      line.push(off(p, slim(t) * (s ? 0.6 : 1)));
    }
    line.push(b);
    if (!s) {
      main = line;
    }
    // Thinner near the eye, so that the own bolt does not fill the view.
    strand(out, line, s ? fine : glow, i => Math.max(slim(along(i, m)), 0.3), eye, 0.35);
  }
  // Branches fork off the first strand and wander out across, thinning.
  for (let j = 0; j < (own ? 1 : BRANCHES); j++) {
    // The own bolt's leave it far enough out that they do not sweep across the view.
    const lo = own ? 0.55 : 0.2;
    const from = Math.min(Math.floor((lo + ((0.85 - lo) / 2) * (rnd() + 1)) * n), n - 1);
    const thin = slim(along(from));
    const side = unit([
      f[0] * 0.7 + rnd() * 0.9,
      f[1] * 0.7 + rnd() * 0.9,
      f[2] * 0.7 + rnd() * 0.9,
    ] as Vec3);
    const step = BRANCH_STEP * (0.7 + 0.3 * Math.abs(rnd())) * thin;
    const fork = [main[from]];
    for (let i = 1; i <= BRANCH_STEPS; i++) {
      const q = fork[i - 1];
      fork.push(
        off([q[0] + side[0] * step, q[1] + side[1] * step, q[2] + side[2] * step], 1.5 * thin),
      );
    }
    strand(out, fork, glow, i => (0.5 - (0.3 * i) / BRANCH_STEPS) * thin, eye, 0.35);
  }
  // A branch that strikes the wall or the floor (strike.ts), jagged all the way; in the own view
  // not within STRIKE_NEAR of the eye, where it swept across the whole view.
  if (strike && !(own && Math.hypot(...sub(strike.p, eye)) < STRIKE_NEAR)) {
    const i = Math.round(n * (own ? strike.t ** (1 / 1.6) : strike.t));
    const o = main[Math.min(Math.max(i, 1), n - 1)];
    const e = sub(strike.p, o);
    const s = Math.hypot(...e);
    const hit: Vec3[] = [o];
    for (let j = 1; j < STRIKE_STEPS; j++) {
      const t = j / STRIKE_STEPS;
      hit.push([
        o[0] + e[0] * t + rnd() * s * 0.08,
        o[1] + e[1] * t + rnd() * s * 0.08,
        o[2] + e[2] * t + rnd() * s * 0.08,
      ]);
    }
    hit.push(strike.p);
    strand(out, hit, glow, j => 0.55 - (0.25 * j) / STRIKE_STEPS, eye, 0.35);
    disc(out, strike.p, SPLASH_WALL * 0.7, SPLASH_RGB[0], eye, 0.05, 8);
  }
  // Where it ends, a violet splash; on the one it holds, a halo of spikes round it as well.
  const pulse = 0.85 + 0.3 * Math.abs(rnd());
  const r = (on === undefined ? SPLASH_WALL : SPLASH_BODY) * pulse * (1 + 0.5 * first);
  disc(out, b, r, SPLASH_RGB[0], eye, 0.1, 10);
  disc(out, b, r * 0.4, SPLASH_RGB[1], eye, 0.12, 8);
  if (on !== undefined) {
    const h = HALO[0] + (HALO[1] - HALO[0]) * grip;
    for (let j = 0; j < SPIKES; j++) {
      const w = unit([rnd(), rnd(), rnd()] as Vec3);
      const s = h * (0.5 + 0.5 * Math.abs(rnd()));
      const m: Vec3 = [b[0] + w[0] * s * 0.5, b[1] + w[1] * s * 0.5, b[2] + w[2] * s * 0.5];
      const spike = [b, off(m, 0.5), [b[0] + w[0] * s, b[1] + w[1] * s, b[2] + w[2] * s] as Vec3];
      strand(out, spike, fine, i => 0.6 - 0.25 * i, eye, 0.35);
    }
  }
};
