// The xeno's forearm in its own eyes (the user, 2026-12-30: "améliorer le rendu des bras du xeno"): a
// shell over its skin's forearm, the muscle's belly under the elbow, plates down the back, the
// flexors' bands inside and long sinews. Its own view's alone, made once and kept as a store piece,
// rigid on the forearm joint; numbers in data/forearm.ts.
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { CHITIN, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, SKELETON } from '../rig';
import { mesh } from '../render/store';
import type { Mesh } from '../render/store';
import { skin } from '../shape/sweep';
import { REGION } from '../skin/head';
import type { Skin } from '../skin/lofts';
import { beast, bindOf } from '../skin/pose';
import { room, scratch } from '../verts';
import type { Out } from '../verts';
import { strand } from './body';
import { CHITIN_X, wet } from './data/common';
import {
  BANDS,
  BELLY,
  FLUTES,
  PLATES,
  PLATE_ROWS,
  RIM,
  SHELL_EASE,
  SHELL_FROM,
  SHELL_OVER,
  SHELL_SIDES,
  SHELL_SUNK,
  SHELL_TO,
  SINEW,
  SINEWS,
  TONE,
} from './data/forearm';

const ease = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
/** The forearm's skin in the eye's own view: a ring a height, its middle and its radius each way round. */
interface Hide {
  y: number;
  x: number;
  z: number;
  r: Float64Array;
}
/** Angles a ring's radius is kept at. */
const ROUND = 64;
let hide: Hide[] | undefined;
/** The right forearm's skin (beast(2)), read once off its rest mesh: the shell follows whatever it is. */
const hideOf = (): Hide[] => {
  if (hide) {
    return hide;
  }
  const s = beast(2);
  const o = bindOf(SKELETON.XENO)[J.FOREARM_R];
  const rings = new Map<number, [number, number][]>();
  for (let i = 0; i < s.w.length; i++) {
    if (s.j[2 * i] === J.FOREARM_R || s.j[2 * i + 1] === J.FOREARM_R) {
      const y = Math.round((s.v[i * 6 + 1] - o[1]) * 1000);
      rings.set(y, [...(rings.get(y) ?? []), [s.v[i * 6] - o[0], s.v[i * 6 + 2] - o[2]]]);
    }
  }
  return (hide = [...rings]
    .filter(([, r]) => r.length > 8)
    .sort((a, b) => b[0] - a[0])
    .map(([y, r]) => {
      const [x, z] = [0, 1].map(k => r.reduce((t, p) => t + p[k], 0) / r.length);
      const polar = r
        .map(([a, b]): [number, number] => [
          (Math.atan2(z - b, a - x) + TAU) % TAU,
          Math.hypot(a - x, b - z),
        ])
        .sort((a, b) => a[0] - b[0]);
      const at = (a: number) => {
        const k = polar.findIndex(p => p[0] > a);
        const hi = polar[k < 0 ? 0 : k];
        const lo = polar[(k < 0 ? polar.length : k || polar.length) - 1];
        const span = (hi[0] - lo[0] + TAU) % TAU || 1;
        return lo[1] + (hi[1] - lo[1]) * (((a - lo[0] + TAU) % TAU) / span);
      };
      return {
        y: y / 1000,
        x,
        z,
        r: Float64Array.from({ length: ROUND }, (_, i) => at((i * TAU) / ROUND)),
      };
    }));
};

/** The rings either side of `down` metres under the elbow, how far from the first to the second, and the step of ROUND at `a` with what is past it. */
const between = (down: number, a: number): [Hide, Hide, number, number, number] => {
  const rings = hideOf();
  const i = clamp(
    rings.findIndex(h => h.y <= -down),
    1,
    rings.length - 1,
  );
  const [p, n] = [rings[i - 1], rings[i]];
  const f = ((((a % TAU) + TAU) % TAU) / TAU) * ROUND;
  return [p, n, clamp((p.y + down) / (p.y - n.y)), Math.floor(f) % ROUND, f % 1];
};

/** A point `off` out of the forearm's skin, `down` metres under the elbow, `a` round from the back of the hand. */
const onArm = (down: number, a: number, off: number): Vec3 => {
  const [p, n, u, k, g] = between(down, a);
  const at = (h: Hide) => h.r[k] + (h.r[(k + 1) % ROUND] - h.r[k]) * g;
  const r = at(p) + (at(n) - at(p)) * u + off;
  return [
    p.x + (n.x - p.x) * u + r * Math.cos(a),
    -down,
    -(r * Math.sin(a)) + p.z + (n.z - p.z) * u,
  ];
};

/** How far the shell stands out of the skin `u` of its length down and `a` round, and its tone there. */
export const relief = (u: number, a: number): [out: number, tone: number] => {
  const down = SHELL_FROM + (SHELL_TO - SHELL_FROM) * u;
  const c = Math.cos(a);
  const shown = ease(u / RIM.ease) * ease((1 - u) / SHELL_EASE);
  const belly =
    BELLY.out *
    Math.exp(-(((down - BELLY.at) / BELLY.wide) ** 2)) *
    (BELLY.inside + (1 - BELLY.inside) * (0.5 + 0.5 * c));
  const m = Math.cos(a - PLATES.turn);
  const back = ease((m - PLATES.from) / (PLATES.full - PLATES.from));
  // A plate rises to its edge, then falls onto the next one's root.
  const f = (u * PLATES.n) % 1;
  const lip = 1 - PLATES.edge;
  const step = f < lip ? (f / lip) ** 0.7 : 1 - ease((f - lip) / PLATES.edge);
  const flute = 0.5 + 0.5 * Math.cos(a * FLUTES.n);
  const out =
    SHELL_OVER +
    RIM.out * Math.exp(-((u / RIM.long) ** 2)) +
    belly +
    back * PLATES.out * step +
    (1 - back) * FLUTES.out * (2 * flute - 1);
  const lit = (h: number) =>
    h < 0.5
      ? TONE.groove + (TONE.plate - TONE.groove) * ease(h * 2)
      : TONE.plate + (TONE.crest - TONE.plate) * ease(h * 2 - 1);
  const seam = 1 - 0.5 * 4 * back * (1 - back);
  return [
    SHELL_SUNK + (out - SHELL_SUNK) * shown,
    (lit(step) * back + lit(flute) * (1 - back)) * seam,
  ];
};

/** The shell's point there: the plates' middle runs on toward the hand (PLATES.point). */
const onShell = (u: number, a: number, off = 0): Vec3 => {
  const point = PLATES.point * Math.cos(a - PLATES.turn) * ease(u * 5) * ease((1 - u) * 5);
  return onArm(SHELL_FROM + (SHELL_TO - SHELL_FROM) * u + point, a, relief(u, a)[0] + off);
};

const right = (out: Out) => {
  const us = [
    0,
    RIM.ease / 2,
    RIM.ease,
    ...Array.from({ length: PLATES.n }, (_, i) => PLATE_ROWS.map(f => (i + f) / PLATES.n))
      .flat()
      .filter(u => u > RIM.ease),
    1,
  ];
  const tones = new Map<Vec3, number>();
  const rings = us.map(u =>
    Array.from({ length: SHELL_SIDES }, (_, k) => {
      const a = (k * TAU) / SHELL_SIDES;
      const p = onShell(u, a);
      tones.set(p, relief(u, a)[1]);
      return p;
    }),
  );
  skin(out, rings, p => {
    const k = tones.get(p)!;
    return [CHITIN_X[0] * k, CHITIN_X[1] * k, CHITIN, CHITIN_X[2] * k];
  });
  for (const [a, r, twist] of SINEWS) {
    const pts = Array.from({ length: SINEW.points }, (_, i) => i / (SINEW.points - 1));
    strand(
      out,
      [0, 0, 0],
      [0, 0, 0, 1],
      pts.map(t => {
        const u = SINEW.from + (SINEW.to - SINEW.from) * t;
        // Over the shell's mean height: a taut line, not up and down each plate.
        const at = a + twist * t;
        const down = SHELL_FROM + (SHELL_TO - SHELL_FROM) * u;
        const mean =
          PLATE_ROWS.reduce(
            (s, f) => s + relief(clamp(u + (f - 0.5) / PLATES.n, 0.001, 0.999), at)[0],
            0,
          ) / PLATE_ROWS.length;
        return onArm(down, at, mean + r * SINEW.over);
      }),
      pts.map(t => r * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.4)),
      SINEW.sides,
      CHITIN_X.map(v => v * SINEW.tone),
      CHITIN,
    );
  }
};

/** The forearm's shell on its joint, the left the right's mirror: each triangle turned over with it. */
export const forearm = (out: Out, left: boolean): void => {
  if (!left) {
    return right(out);
  }
  scratch(v => {
    right(v);
    const o = out.length;
    const [src, dst] = [room(v, 0), room(out, v.length)];
    for (let i = 0; i < v.length; i += STRIDE) {
      const corner = (i / STRIDE) % 3;
      const to = o + i + (corner === 1 ? STRIDE : corner === 2 ? -STRIDE : 0);
      for (let k = 0; k < STRIDE; k++) {
        dst[to + k] = k === 0 || k === 3 ? -src[i + k] : src[i + k];
      }
    }
    out.length = o + v.length;
  });
};

/** Its store piece, made once: at the renderer's warm-up (render/shots.ts warmSteps()). */
export const forearmOf = (left: boolean): Mesh =>
  mesh(`xeno own forearm ${left ? 'l' : 'r'}`, o => forearm(o, left));

const HIDES = new WeakMap<Skin, Skin>();
/**
 * The own skin `s` with the bands of its wrists toned (BANDS), its arrays shared but for the second
 * colour of each corner: dark in a groove (REGION.HAIR, which it has none of), light on a crest
 * (REGION.STRIPE). Made once a skin.
 */
export const banded = (s: Skin): Skin => {
  let made = HIDES.get(s);
  if (!made) {
    const bind = bindOf(SKELETON.XENO);
    const tone = new Float32Array(s.w.length);
    for (let i = 0; i < tone.length; i++) {
      const side = [J.FOREARM_R, J.FOREARM_L].findIndex(
        j => s.j[2 * i] === j || s.j[2 * i + 1] === j,
      );
      if (side < 0) {
        continue;
      }
      const o = bind[side ? J.FOREARM_L : J.FOREARM_R];
      const x = (s.v[i * 6] - o[0]) * (side ? -1 : 1);
      const down = o[1] - s.v[i * 6 + 1];
      const on = ease((down - BANDS.from) / BANDS.ease) * ease((BANDS.to - down) / BANDS.ease);
      if (on > 0) {
        const [p, n, u] = between(down, 0);
        const near = u < 0.5 ? p : n;
        const a = Math.atan2(near.z - (s.v[i * 6 + 2] - o[2]), x - near.x);
        const k = Math.round((((a + TAU) % TAU) / TAU) * ROUND);
        const r = (d: number) => near.r[(k + d + ROUND) % ROUND];
        const h = r(0) - (r(BANDS.side) + r(-BANDS.side)) / 2;
        tone[i] = on * clamp(h / BANDS.high, -1, 1);
      }
    }
    const [c2, cm] = [s.c2.slice(), s.cm.slice()];
    s.t.forEach((i, h) => {
      if (tone[i]) {
        c2[h] = tone[i] < 0 ? REGION.HAIR : REGION.STRIPE;
        cm[h] = Math.abs(tone[i]);
      }
    });
    HIDES.set(s, (made = { ...s, c2, cm }));
  }
  return made;
};
/** The two colours banded() takes, in the palette `colors`. */
export const bandTones = (colors: number[][]): void => {
  [colors[REGION.HAIR], colors[REGION.STRIPE]] = BANDS.tone.map(wet);
};
