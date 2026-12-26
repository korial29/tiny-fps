// Seraphfall's ruins (docs/SERAPH.md): a wall section of red's, over its boxes (shared/seraph/
// ruins.ts). A low one a stretch of masonry a step of its broken top, every block within SKIN of
// the face a runner touches. A windowed one: its sill's courses tight, then loose blocks round an
// empty pointed lancet, its ring of voussoirs broken over its head with the top, a mullion's stub on
// the sill. The arch: a low wall between two piers, the haunches of a pointed arch springing from
// them and breaking off before they meet.
import { unit } from '../../mesh';
import { FOOT, THICK, type Section } from '../../../shared/seraph/ruins';
import { LEVEL } from '../../../shared/seraph/frame';
import { grid } from '../../shape/grid';
import { rnd } from '../mesh';
import { STONY } from '../matter';
import { block, turned } from './block';
import { CROWN, HAUNCH, JAG, MULLION, POINT, VOUSSOIR } from './data';
import { frameOf, normal, stone, type Frame } from './frame';
import { blocks, core, end, jagged, risers } from './masonry';

const Y = (h: number) => LEVEL.perch + h;

/** Columns from `a` to `b`, `step` apart at most. */
const span = (a: number, b: number, step = 0.25) => {
  const n = Math.max(1, Math.ceil((b - a) / step));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
};

/** A pointed arch from `a` to `b` springing at `ys` (world y): radius, its two centres, and how far up each haunch turns. */
const pointed = (a: number, b: number, ys: number, share = POINT[0]) => {
  const w = b - a;
  const r = share * w;
  return { r, c: [a + r, b - r], ys, most: Math.acos((r - w / 2) / r), mid: (a + b) / 2 };
};
type Arch = ReturnType<typeof pointed>;

/** Whether (s, y) is in arch `k`'s opening (`out` 0) or its ring (`out` the ring's depth). */
const within = (k: Arch, s: number, y: number, out: number) => {
  if (y < k.ys) {
    return false;
  }
  const c = s < k.mid ? k.c[0] : k.c[1];
  return Math.hypot(s - c, y - k.ys) < k.r + out && Math.abs(s - k.mid) < k.r + out;
};

/** The extrados over the opening at s: where the wall over the ring starts. */
const extrados = (k: Arch, s: number) => {
  const c = s < k.mid ? k.c[0] : k.c[1];
  const o = k.r + VOUSSOIR.ring;
  return k.ys + Math.sqrt(Math.max(0, o * o - (s - c) * (s - c)));
};

/**
 * The voussoirs of arch `k`, through the wall from `d0` to `d1`: each haunch's own as `keep` says
 * (its side, 0 left; its number from the springing; its outer middle) — true, false, or 'loose'.
 */
const ring = (
  o: number[],
  f: Frame,
  red: boolean,
  k: Arch,
  d: number[],
  seed: number,
  keep: (side: number, i: number, at: number[]) => boolean | 'loose',
) => {
  const n = Math.max(2, Math.round((k.most * k.r) / VOUSSOIR.arc));
  const dt = k.most / n;
  const rv = VOUSSOIR.ring / 2;
  for (const side of [0, 1]) {
    const sg = side ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * dt;
      // Radial and along the ring, in (s, y).
      const rad = [sg * Math.cos(t), Math.sin(t)];
      const tan = [-sg * Math.sin(t), Math.cos(t)];
      const mid = [k.c[side] + rad[0] * (k.r + rv), k.ys + rad[1] * (k.r + rv)];
      const how = keep(side, i, [
        k.c[side] + rad[0] * (k.r + 2 * rv),
        k.ys + rad[1] * (k.r + 2 * rv),
      ]);
      if (!how) {
        continue;
      }
      const id = seed * 53 + side * 17 + i;
      const r = (q: number) => 2 * rnd(id, q) - 1;
      const loose = how == 'loose';
      const u0 = unit(f.dir(tan[0], tan[1], 0));
      const v0 = unit(f.dir(rad[0], rad[1], 0));
      const n0 = unit(f.dir(0, 0, -1));
      const ax = turned(u0, v0, n0, (loose ? 0.07 : 0.02) * r(1), (loose ? 0.05 : 0.015) * r(2));
      const slip = loose ? 0.03 + 0.05 * rnd(id, 3) : 0;
      block(
        o,
        {
          c: f.at(mid[0], mid[1] - slip, (d[0] + d[1]) / 2 - (loose ? 0.1 * rnd(id, 4) : 0)),
          ...ax,
          half: [(k.r * dt) / 2 - 0.012, rv - 0.012, (d[1] - d[0]) / 2],
          taper: (k.r + 2 * rv) / k.r,
          bevel: 0.05,
          flanks: true,
          back: true,
        },
        (p, m) => stone(p, m, red, 0.5 + 0.4 * (i / n)),
      );
    }
  }
};

/** A flat reveal through the wall: at `s` looking `way`, from `y0` to `y1`; or a sill's top at `y` over [s0, s1]. */
const reveal = (
  o: number[],
  f: Frame,
  red: boolean,
  s: number,
  y0: number,
  y1: number,
  way: number,
) =>
  grid(
    o,
    1,
    1,
    (i, j) => {
      const p = f.at(s, i ? y1 : y0, j ? THICK : 0);
      const q = normal(f, way, 0, 0);
      return [p, q, stone(p, q, red, 0.3)];
    },
    STONY,
  );
const sillTop = (o: number[], f: Frame, red: boolean, s0: number, s1: number, y: number) =>
  grid(
    o,
    1,
    1,
    (i, j) => {
      const p = f.at(i ? s1 : s0, y, j ? THICK : 0);
      const q = normal(f, 0, 1, 0);
      return [p, q, stone(p, q, red, 0.4)];
    },
    STONY,
  );

/** A mullion's stub standing on a sill at `s`, its drums `n`, each turned a little. */
const mullion = (
  o: number[],
  f: Frame,
  red: boolean,
  s: number,
  y: number,
  n: number,
  id: number,
) => {
  const h = 0.5;
  for (let i = 0; i < n; i++) {
    const r = (q: number) => 2 * rnd(id * 11 + i, q) - 1;
    const ax = turned(
      unit(f.dir(1, 0, 0)),
      [0, 1, 0],
      unit(f.dir(0, 0, -1)),
      0.12 * r(1) * (i + 1),
      0.04 * r(2) * i,
    );
    block(
      o,
      {
        c: f.at(s + 0.03 * i * r(3), y + h * (i + 0.5), THICK / 2),
        ...ax,
        half: [MULLION.w / 2 - 0.01 * i, h / 2 - 0.01, MULLION.d / 2],
        bevel: 0.05,
        flanks: true,
        back: true,
      },
      (p, m) => stone(p, m, red, 0.3 + 0.3 * i),
    );
  }
};

/** A windowed section: section `s`, its number `id`. */
const windowed = (o: number[], f: Frame, s: Section, red: boolean, id: number) => {
  const [s0, s1] = s.at;
  const { c, w, sill, spring, h } = s.window!;
  const [a, b] = [c - w / 2, c + w / 2];
  const k = pointed(a, b, Y(spring));
  const ring0 = k.ys + Math.sqrt(Math.max(0, (k.r + VOUSSOIR.ring) ** 2 - k.r ** 2));
  // The top jags round its height; over the window's head only its ring stands, broken at the crown.
  const jag = jagged(Y(h), JAG[0], JAG[1], id);
  const reach = w / 2 + VOUSSOIR.ring;
  const top = (q: number) => (Math.abs(q - c) < reach ? Math.min(jag(q), extrados(k, q)) : jag(q));
  const hole = (q: number, y: number) =>
    (q > a && q < b && y > Y(sill) && y < k.ys) || within(k, q, y, VOUSSOIR.ring);
  blocks(o, {
    f,
    red,
    seed: id + 1,
    s0,
    s1,
    top,
    touch: Y(sill),
    hole,
    joints: [a, b],
  });
  const touch = Y(sill);
  core(o, f, red, risers(span(s0, a), JAG[1]), () => FOOT, top, touch);
  core(o, f, red, risers(span(b, s1), JAG[1]), () => FOOT, top, touch);
  core(
    o,
    f,
    red,
    span(a, b),
    () => FOOT,
    () => Y(sill),
    touch,
  );
  core(o, f, red, span(a, b, 0.1), q => extrados(k, q), top, touch);
  reveal(o, f, red, a, Y(sill), Math.min(k.ys, ring0), 1);
  reveal(o, f, red, b, Y(sill), Math.min(k.ys, ring0), -1);
  sillTop(o, f, red, a, b, Y(sill));
  ring(o, f, red, k, [0, THICK], id, (side, i, at) => {
    const n = (side + id) % 2 ? CROWN[0] : CROWN[1];
    return i >= n || at[1] > jag(at[0]) ? false : i == n - 1 ? 'loose' : true;
  });
  mullion(o, f, red, c, Y(sill), MULLION.drums[id % MULLION.drums.length], id);
  end(o, f, red, s0, top(s0), -1);
  end(o, f, red, s1, top(s1), 1);
};

/** The sanctuary's arch: its low wall, its two piers, the haunches springing from them. */
const arched = (o: number[], f: Frame, s: Section, red: boolean, id: number) => {
  const [s0, s1] = s.at;
  const { h, pier, top: peak } = s.arch!;
  const [a, b] = [s0 + pier, s1 - pier];
  const k = pointed(a, b, Y(peak), POINT[1]);
  const top = (q: number) => (q < a || q > b ? Y(peak) : Y(h));
  const touch = Y(h);
  blocks(o, { f, red, seed: id + 1, s0, s1, top, touch, joints: [a, b] });
  core(o, f, red, span(s0, a), () => FOOT, top, touch);
  core(o, f, red, span(a, b), () => FOOT, top, touch);
  core(o, f, red, span(b, s1), () => FOOT, top, touch);
  reveal(o, f, red, a, Y(h), top(s0), 1);
  reveal(o, f, red, b, Y(h), top(s1), -1);
  ring(o, f, red, k, [0, THICK], id, (side, i) =>
    i < HAUNCH[side] ? (i == HAUNCH[side] - 1 ? 'loose' : true) : false,
  );
  end(o, f, red, s0, top(s0), -1);
  end(o, f, red, s1, top(s1), 1);
};

/** One step of a low section, [s0, s1] its box, `h` its top over the perch. */
const stepped = (
  o: number[],
  f: Frame,
  s0: number,
  s1: number,
  h: number,
  red: boolean,
  id: number,
) => {
  const top = () => Y(h);
  blocks(o, { f, red, seed: id + 1, s0, s1, top, touch: Y(h) });
  core(o, f, red, span(s0, s1, 0.5), () => FOOT, top, Y(h));
  end(o, f, red, s0, Y(h), -1);
  end(o, f, red, s1, Y(h), 1);
};

/** What is drawn over box `box` of section `s` (number `id`): a step its own, the rest with the section's first box; in its wall's frame, or another's (the nave's, client/altar/). */
export const section = (
  o: number[],
  s: Section,
  box: number,
  red: boolean,
  id: number,
  f = frameOf(s.wall),
) => {
  if (s.steps) {
    const [a, b, h] = s.steps[box];
    stepped(o, f, a, b, h, red, id * 7 + box);
  } else if (box == 0) {
    (s.window ? windowed : arched)(o, f, s, red, id);
  }
};
