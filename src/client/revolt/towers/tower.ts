// One tower: a rounded plan swept up a storey at a time in Highline's surfaces, its granite foot, its bands,
// its fins or piers, its lit windows, its crown; drawn only, over or round the box that stops a body.
import { chance } from '../../fort/stuff';
import { ARCH } from '../../highline/surface/ids';
import { lid, patch, roundBox, swept, tube } from '../../shape/rounded';
import type { Rim } from '../../shape/rounded';
import type { Vec3 } from '../../mesh';
import { rod } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { LIGHT, paint, scale } from '../kit';
import type { Rgb, Site } from '../kit';
import { BAND, COOL, CROWN, FIN, FLAME, PIER, PODIUM, SLAB, STOREY, TRIMS, WARM } from './data';
import type { Tower } from './data';

/** Points every `step` metres round a plan, with the way each faces; `u` runs as the sweep's does. */
export const round = (plan: readonly Rim[], step: number, off = 0) => {
  const out: { x: number; z: number; nx: number; nz: number; u: number; flat: boolean }[] = [];
  let u = 0;
  let next = off;
  plan.slice(1).forEach((b, i) => {
    const a = plan[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (l > 1e-6 && next < u + l) {
      const t = (next - u) / l;
      const n = [a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
      const k = Math.hypot(n[0], n[1]) || 1;
      out.push({
        x: a[0] + (b[0] - a[0]) * t,
        z: a[1] + (b[1] - a[1]) * t,
        nx: n[0] / k,
        nz: n[1] / k,
        u: next,
        flat: Math.abs(a[2] - b[2]) + Math.abs(a[3] - b[3]) < 1e-6,
      });
      next += step;
    }
    u += l;
  });
  return out;
};

/** The city one walks in, and the towers hang over, with a margin: [x0, x1, z0, z1]. */
const CITY = [-50, 50, -50, 50] as const;
/** Whether a place on a facade, `n` its normal, is seen from anywhere in the city: the towers' backs are never drawn. */
const shown = (x: number, z: number, nx: number, nz: number) =>
  nx * ((nx > 0 ? CITY[1] : CITY[0]) - x) + nz * ((nz > 0 ? CITY[3] : CITY[2]) - z) > -0.5;
/** The stretches of a plan that are. */
const fronts = (plan: readonly Rim[]): Rim[][] => {
  const out: Rim[][] = [];
  let run: Rim[] = [];
  plan.slice(1).forEach((b, i) => {
    const a = plan[i];
    if (shown(...a) || shown(...b)) {
      run = run.length ? run : [a];
      run.push(b);
    } else if (run.length) {
      out.push(run);
      run = [];
    }
  });
  return run.length ? [...out, run] : out;
};
/** `swept` on those alone. */
const hem = (k: Ink, plan: readonly Rim[], profile: Parameters<typeof swept>[2]) => {
  for (const q of fronts(plan)) {
    swept(k, q, profile);
  }
};

/** A lit pane on a facade, from `u0` to `u1` round the plan, slightly proud of the glass. */
const pane = (
  k: Ink,
  at: ReturnType<typeof round>,
  i: number,
  y0: number,
  y1: number,
  o: number,
) => {
  const [a, b] = [at[i], at[i + 1]];
  if (!b || (!shown(a.x, a.z, a.nx, a.nz) && !shown(b.x, b.z, b.nx, b.nz))) {
    return;
  }
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const p = (t: number, y: number, e: typeof a): [Vec3, Vec3, number, number] => [
    [a.x + dx * t + e.nx * o, y, a.z + dz * t + e.nz * o],
    [e.nx, 0, e.nz],
    0,
    0,
  ];
  patch(k, [p(0.09, y0, a), p(0.91, y0, b), p(0.91, y1, b), p(0.09, y1, a)]);
};

/** The lit windows of a run of storeys: some storeys whole, most in short runs, a few of them on fire. */
const windows = (s: Site, t: Tower, plan: Rim[], from: number, to: number, seed: number) => {
  const at = round(plan, 1);
  const hue = t.cool ? COOL : WARM;
  const inks = [1, 0.72, 0.5, 0.34].map(k => paint(s.out, scale(hue, k), LIGHT));
  const flame = [1, 0.6, 0.35].map(k => paint(s.out, scale(FLAME, k), LIGHT));
  for (let f = from; f < to; f++) {
    const busy = chance(seed, f, 1);
    const share = busy > 0.9 ? 0.85 : t.lit * (0.35 + 1.1 * busy);
    const burns = t.fire?.includes(f);
    for (let i = 0; i + 1 < at.length; i++) {
      // Runs of three panes share their chance, so that rooms light and not panes.
      const room = chance(Math.floor((i + f * 7) / 3), f, seed);
      const k = chance(i, f, seed + 2);
      if (burns && chance(Math.floor(i / 5), f, seed + 8) > 0.45) {
        pane(flame[Math.floor(k * 3)], at, i, f * STOREY + 0.45, f * STOREY + 1.1 + 1.7 * k, 0.03);
      } else if (room < share && k > 0.12) {
        pane(
          inks[Math.floor(chance(Math.floor((i + f * 7) / 3), f, seed + 5) * 4)],
          at,
          i,
          f * STOREY + (k > 0.7 ? 1.3 : 0.45),
          f * STOREY + 2.95,
          0.03,
        );
      }
    }
  }
};

/** The crown under a roof's edge, or a step's: a dark frieze, brackets, a pale cornice, a line of light in its trim. */
const crown = (s: Site, t: Tower, plan: Rim[], top: number, whole: boolean) => {
  const { frieze, cornice, proud, bracket } = CROWN;
  const y = top - frieze - cornice;
  const dark = s.of(ARCH.PAINT, 'far', 0.3);
  const pale = s.of(ARCH.WALL, 'hall', 1);
  hem(dark, plan, [
    [0, y - 0.1],
    [0.14, y],
    [0.14, top - cornice],
  ]);
  hem(pale, plan, [
    [0.14, top - cornice],
    [proud * 0.8, top - cornice + 0.05],
    [proud, top - cornice + 0.2],
    [proud, top - 0.08],
    [proud - 0.1, top],
    [-0.4, top],
  ]);
  if (whole) {
    for (const p of round(plan, bracket, bracket / 2).filter(q => shown(q.x, q.z, q.nx, q.nz))) {
      rod(
        pale,
        [p.x + p.nx * 0.1, top - cornice - 0.5, p.z + p.nz * 0.1],
        [p.x + p.nx * (proud - 0.08), top - cornice + 0.06, p.z + p.nz * (proud - 0.08)],
        0.11,
        5,
      );
    }
  }
  if (t.trim) {
    hem(paint(s.out, TRIMS[t.trim], LIGHT), plan, [
      [proud + 0.01, top - 0.34],
      [proud + 0.05, top - 0.3],
      [proud + 0.05, top - 0.2],
      [proud + 0.01, top - 0.16],
    ]);
  }
};

/** A steel mast with cross-arms and panel aerials, as Highline's, a red light at its head. */
export const mast = (s: Site, [x, y, z]: Vec3, h: number) => {
  const steel = s.of(ARCH.STEEL, 'mast', 1);
  const grey = s.of(ARCH.STEEL, 'far', 1.2);
  const r = Math.min(0.9, h * 0.06);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    rod(
      steel,
      [x + r * Math.cos(a), y, z + r * Math.sin(a)],
      [x + r * 0.25 * Math.cos(a), y + h, z + r * 0.25 * Math.sin(a)],
      0.09,
      6,
      0.05,
    );
  }
  const n = Math.round(h / 1.8);
  for (let k = 0; k < n; k++) {
    const q = (e: number, i: number): Vec3 => {
      const a = (i * 2 * Math.PI) / 3;
      const w = r * (1 - (0.75 * e) / n);
      return [x + w * Math.cos(a), y + (h * e) / n, z + w * Math.sin(a)];
    };
    for (let i = 0; i < 3; i++) {
      rod(k % 2 ? steel : grey, q(k, i), q(k + 1, i + 1), 0.045, 4);
    }
  }
  for (const [e, w] of [
    [0.62, 2],
    [0.84, 1.4],
  ]) {
    const v = y + h * e;
    rod(grey, [x - w, v, z], [x + w, v, z], 0.06, 6);
    for (const o of [-1, -0.45, 0.45, 1]) {
      swept(
        grey,
        roundBox(x + o * w - 0.16, x + o * w + 0.16, z - 0.12, z + 0.12, 0.08),
        [
          [0, v - 0.9],
          [0, v + 0.9],
        ],
        true,
      );
    }
  }
  const lamp = paint(s.out, [2.4, 0.16, 0.08], LIGHT);
  swept(
    lamp,
    roundBox(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0.19),
    [
      [0, y + h],
      [0, y + h + 0.35],
    ],
    true,
  );
};

/** `foot`: whether it has its podium down to the street; the leader's stands on his hall. */
export const tower = (s: Site, t: Tower, seed: number, from = 0) => {
  const [x0, x1, z0, z1] = t.at;
  const ground = from === 0;
  const glass = s.of(ARCH.CURTAIN, 'far', 1.1);
  const wall = s.of(ARCH.WALL, 'east', 0.86);
  const face = t.face === 'concrete' ? wall : glass;
  const levels = [[ground ? PODIUM : from, 0], ...(t.steps ?? []), [t.top, 0]];
  let inset = 0;
  const near = Math.hypot((x0 + x1) / 2, (z0 + z1) / 2) < 75;
  levels.slice(0, -1).forEach(([lo, by], i) => {
    inset += by;
    const last = i === levels.length - 2;
    const hi = levels[i + 1][0];
    const plan = roundBox(
      x0 + inset,
      x1 - inset,
      z0 + inset,
      z1 - inset,
      Math.max(1.5, t.r - inset * 0.4),
      7,
    );
    swept(face, plan, [
      [0, lo],
      [0, hi],
    ]);
    lid(
      s.of(ARCH.ROOF, 'hall', 0.9),
      plan.slice(0, -1).map(p => [p[0], p[1]]),
      hi,
    );
    const end = hi - CROWN.frieze - CROWN.cornice;
    for (let y = Math.ceil((lo + 1) / STOREY) * STOREY; y < end - 0.5; y += STOREY) {
      if (t.face === 'glass') {
        hem(s.of(ARCH.PAINT, 'far', 0.42), plan, [
          [0, y - BAND.half],
          [BAND.proud, y - BAND.half + 0.05],
          [BAND.proud, y + BAND.half - 0.05],
          [0, y + BAND.half],
        ]);
      } else if (t.face === 'concrete') {
        hem(s.of(ARCH.WALL, 'hall', 0.9), plan, [
          [0, y - SLAB.half],
          [SLAB.proud, y - SLAB.half + 0.04],
          [SLAB.proud, y + SLAB.half - 0.05],
          [0, y + SLAB.half],
        ]);
      } else {
        // Ribbons: pale bands as high as the glass between them.
        hem(s.of(ARCH.PAINT, 'hall', 0.8), plan, [
          [0, y - 0.9],
          [0.16, y - 0.74],
          [0.2, y - 0.2],
          [0.16, y + 0.34],
          [0, y + 0.5],
        ]);
      }
    }
    if (t.face === 'concrete') {
      // Round piers between dark windows.
      for (const p of round(plan, PIER.pitch, PIER.pitch / 2)) {
        if (!shown(p.x, p.z, p.nx, p.nz)) {
          continue;
        }
        tube(
          wall,
          [
            [p.x + p.nx * 0.06, lo, p.z + p.nz * 0.06],
            [p.x + p.nx * 0.06, end, p.z + p.nz * 0.06],
          ],
          PIER.r,
          near ? 8 : 5,
        );
      }
      const at = round(plan, 1);
      const hole = s.of(ARCH.CURTAIN, 'far', 1);
      for (let f = Math.ceil(lo / STOREY); (f + 1) * STOREY <= end; f++) {
        for (let j = 0; j + 1 < at.length; j++) {
          if (Math.floor(at[j].u + PIER.pitch / 2) % PIER.pitch !== 0 || t.r < 1) {
            pane(hole, at, j, f * STOREY + 0.75, f * STOREY + 3.1, 0.015);
          }
        }
      }
    }
    if (t.fins && near) {
      const steel = s.of(ARCH.STEEL, 'hall', 1.1);
      for (const p of round(plan, FIN.pitch, 0.02)) {
        if (!shown(p.x, p.z, p.nx, p.nz)) {
          continue;
        }
        const [tx, tz] = [-p.nz * FIN.half, p.nx * FIN.half];
        const at = (o: number, e: number): readonly [number, number] => [
          p.x + p.nx * o + tx * e,
          p.z + p.nz * o + tz * e,
        ];
        const ring: Rim[] = [
          [...at(0, 1), tx / FIN.half, tz / FIN.half],
          [...at(FIN.deep - 0.04, 1), tx / FIN.half, tz / FIN.half],
          [...at(FIN.deep, 0), p.nx, p.nz],
          [...at(FIN.deep - 0.04, -1), -tx / FIN.half, -tz / FIN.half],
          [...at(0, -1), -tx / FIN.half, -tz / FIN.half],
        ];
        swept(steel, ring, [
          [0, lo + 0.3],
          [0, end],
        ]);
      }
    }
    windows(s, t, plan, Math.ceil(lo / STOREY), Math.floor(end / STOREY), seed + i * 13);
    crown(s, t, plan, hi, near && last);
  });
  if (ground) {
    // The granite foot, squarer than what it carries: it stands on the box a body meets.
    const plan = roundBox(x0, x1, z0, z1, 0.7, 4);
    const stone = s.of(ARCH.PODIUM, 'far', 1);
    swept(stone, plan, [
      [0.1, 0],
      [0.1, 0.5],
      [0.02, 0.58],
      [0.02, PODIUM - 0.1],
    ]);
    swept(s.of(ARCH.PODIUM, 'hall', 0.9), plan, [
      [0.02, PODIUM - 0.1],
      [0.16, PODIUM],
      [0.16, PODIUM + 0.25],
      [0.05, PODIUM + 0.34],
      [-3, PODIUM + 0.34],
    ]);
  }
  if (t.mast) {
    const i = inset + 3;
    mast(s, [x0 + i + 1, t.top, z1 - i], t.mast);
    mast(s, [x1 - i, t.top, z0 + i], t.mast * 0.7);
  }
  // The roof's plant, its heads over the edge.
  if (near) {
    const c: Rgb = [0.2, 0.21, 0.22];
    for (let k = 0; k < 3; k++) {
      const x = x0 + (x1 - x0) * (0.25 + 0.25 * k);
      const z = (z0 + z1) / 2 + (chance(k, seed, 4) - 0.5) * 4;
      swept(
        paint(s.out, c),
        roundBox(x - 2, x + 2, z - 1.5, z + 1.5, 0.4),
        [
          [0, t.top],
          [0, t.top + 2.4],
          [-0.3, t.top + 2.7],
        ],
        true,
      );
    }
  }
};
