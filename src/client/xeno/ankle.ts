// The xenomorph's ankle: one loft swept round the bend from the shin's skin into the metatarsal,
// baked into the skin (shape() in skin/shape/build.ts) so the shader bends it with the ankle.
import type { Vec3 } from '../mesh';
import { JOINT as J, REST, XENO_SHIN, rest, solve } from '../rig';
import { LEG_SECTIONS, SCALE_X } from '../skin/data/pose';
import { LEG_X } from '../skin/lofts';
import { REGION } from '../skin/head';
import { Bake } from './back';
import type { Baked } from './back';
import {
  ANKLE_FROM,
  ANKLE_LOBES,
  ANKLE_LODS,
  ANKLE_R,
  ANKLE_RISE,
  ANKLE_SECTIONS,
} from './data/ankle';
import { shankBow } from './shank';

/** The knee joint's rest height on the man's leg, where LEG_SECTIONS' heights hang from. */
const KNEE_Y = REST[J.PELVIS][1] + REST[J.THIGH_R][1] + REST[J.SHIN_R][1];

/** The skin's sides round the leg per tier (LEG_X.n), and each level of detail's tier. */
const TIER = [0, 1, 2, 2];

/** The arch's own lobes (ANKLE_LOBES) at `t` along it, `q` round from its front. */
const lobes = (t: number, q: number) =>
  ANKLE_LOBES.reduce((k, [h, hw, a, aw, m]) => {
    const d = ((((q - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    return k + m * Math.exp(-(((t - h) / hw) ** 2) - (d / aw) ** 2);
  }, 0);

/** Smoothstep: the foot's share of a ring `t` along the bend. */
const ease = (t: number) => {
  const k = Math.min(Math.max(t, 0), 1);
  return k * k * (3 - 2 * k);
};

const ankles: Baked[][] = [];

/**
 * Both ankles at a level of detail, the right's first: the shin's ring at ANKLE_FROM, exactly as
 * the leg's loft makes it, swept round a quarter circle of ANKLE_R (its front the corner's side,
 * its back round the heel) and on along the metatarsal's top. Each ring hangs on the shin and the
 * foot, the foot's share eased in along the bend. Built on the xenomorph's rest skeleton, then
 * carried back onto the man's rest mesh, as the skin is built (retarget() takes it on).
 */
export const ankleOf = (lod: number): Baked[] => (ankles[lod] ??= [1, -1].map(m => sweep(lod, m)));

const sweep = (lod: number, m: number): Baked => {
  const [man, xeno] = [solve(rest()).pos, solve(rest([0, 0, 0], 0, 2)).pos];
  const [shin, foot] = m > 0 ? [J.SHIN_R, J.FOOT_R] : [J.SHIN_L, J.FOOT_L];
  const ankle = xeno[foot];
  const n = LEG_X.n[TIER[lod]];
  const row = LEG_SECTIONS.find(r => r[0] == ANKLE_FROM)!;
  const [cx, co, rx0, ro0] = row.slice(1, 5);
  // The shin's ring's middle from the ankle: its height on the shortened shin, back of the bone.
  const y0 = (ANKLE_FROM - KNEE_Y - REST[J.FOOT_R][1]) * XENO_SHIN;
  const [x0, z0] = [cx - REST[J.THIGH_R][0] - REST[J.SHIN_R][0] - REST[J.FOOT_R][0], -co];
  const all = [[0, rx0, ro0, ro0], ...ANKLE_SECTIONS];
  const last = all[all.length - 1][0];
  const kept = lod < 2 ? ANKLE_LODS[lod].map(i => all[i]) : fine(all);
  const out = new Bake();
  const rows = kept.map(([t, rx, ri, rb]) => {
    // The ring's middle and its outward way (toward the heel) in the side's plane, as [y, z].
    const a = (Math.min(t, 1) * Math.PI) / 2;
    const ahead = Math.max(t - 1, 0) * ANKLE_R;
    const z = z0 - ANKLE_R + ANKLE_R * Math.cos(a) - ahead;
    const mid = [
      y0 - ANKLE_R * Math.sin(a) + (ANKLE_RISE * Math.max(t - 1, 0)) / (last - 1) + shankBow(z),
      z,
    ];
    const out_ = [-Math.sin(a), Math.cos(a)];
    const w = ease(t);
    const spots = Array.from({ length: n }, (_, i) => {
      const q = (i * 2 * Math.PI) / n;
      const [s, c] = [Math.sin(q), Math.cos(q)];
      // On the shin's ring its own lobes (LEG_LOBES), fading into the arch's own.
      const k = 1 + ((LEG_X.bulge?.(ANKLE_FROM, q) ?? 1) - 1) * (1 - ease(t * 2)) + lobes(t, q);
      const d = -(c > 0 ? ri : rb) * k * c;
      const p: Vec3 = [
        ankle[0] + m * (x0 + rx * k * s),
        ankle[1] + mid[0] + d * out_[0],
        ankle[2] + mid[1] + d * out_[1],
      ];
      const nm: Vec3 = [m * s, -c * out_[0], -c * out_[1]];
      return [back(p, man, xeno, shin, foot, w), nm] as [Vec3, Vec3];
    });
    return out.row(spots, shin, foot, w);
  });
  // The end closed inside the metatarsal's bone.
  const [t] = kept[kept.length - 1];
  const tz = z0 - ANKLE_R - (t - 1) * ANKLE_R - 0.01;
  const tip: Vec3 = [
    ankle[0] + m * x0,
    ankle[1] + y0 - ANKLE_R + ANKLE_RISE + shankBow(tz),
    ankle[2] + tz,
  ];
  rows.push(out.row([[back(tip, man, xeno, shin, foot, 1), [0, 0, -1]]], shin, foot, 1));
  out.sheet(rows, REGION.PANTS);
  return out;
};

/** The sections with one more between each two, eased halfway. */
const fine = (all: number[][]) =>
  all.flatMap((r, i) => (i ? [r.map((v, k) => (v + all[i - 1][k]) / 2), r] : [r]));

/**
 * A point of the xenomorph's rest skeleton back on the man's rest mesh: where retarget() (skin/
 * pose.ts) takes it to `p` on the shin's and the foot's scales about their joints, mixed by `w`.
 */
const back = (p: Vec3, man: Vec3[], xeno: Vec3[], a: number, b: number, w: number): Vec3 =>
  p.map((v, r) => {
    const [sa, sb] = [SCALE_X[a][r], SCALE_X[b][r]];
    const off = (1 - w) * (xeno[a][r] - sa * man[a][r]) + w * (xeno[b][r] - sb * man[b][r]);
    return (v - off) / ((1 - w) * sa + w * sb);
  }) as Vec3;
