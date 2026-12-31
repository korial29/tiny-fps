// The blast's fire and smoke, by the rocket's puffs (rocket/puffs.ts), and the dust the stones raise.
import { GROUND } from '../../../shared/caves/outside.data';
import { rng } from '../../../shared/maths/rng';
import type { Tracer } from '../../beams/types';
import type { Vec3 } from '../../mesh';
import { KIND } from '../../rocket/constants';
import { ease, span } from '../../shape/ease';
import type { Out } from '../../verts';
import { sliver } from '../ship/wash';
import { CHARGES, DUST, DUSTS, FALLS, PUSH, SLABS, SMOKE } from './data';
import type { Fall } from './fall';
import { between, heapAt } from './heap';

/** One missed by more than this is let go: the scene was joined late. */
const LATE = 0.3;

/** Where the stone at `at` raises its dust: before the heap. */
const footOf = ([x, y, z]: Vec3): Vec3 => {
  const out = Math.min(65.2, x + 0.7);
  return [out, Math.max(GROUND + heapAt(out, z), y - 0.8) + 0.2, z];
};

/** Sets each charge off, and has the slabs of `falls` push the dust out as they land, each once, as `t` goes by. */
export const createFire = (falls: readonly Fall[]) => {
  const rnd = rng(77);
  const bursts = [
    ...CHARGES.map(([at, p]) => ({ at, p, of: SMOKE as typeof SMOKE | typeof PUSH })),
    ...falls.slice(0, SLABS.length).map(f => ({ at: f.lands, p: footOf(f.at), of: PUSH })),
  ].sort((a, b) => a.at - b.at);
  let k = 0;
  return (rockets: Tracer['rockets'], t: number): void => {
    for (; k < bursts.length && bursts[k].at <= t; k++) {
      const { at, p, of } = bursts[k];
      if (t - at > LATE) {
        continue;
      }
      if (of === SMOKE) {
        rockets.explode(p);
      }
      for (let i = 0; i < of.n; i++) {
        const from = p.map(c => c + 1.3 * (rnd() - 0.5)) as Vec3;
        const v: Vec3 = [between(of.v, rnd()), between(of.up, rnd()), 2.4 * (rnd() - 0.5)];
        const born = rockets.time() + 0.12 * rnd();
        const [life, to] = [between(of.life, rnd()), between(of.to, rnd())];
        // The dark kind.
        rockets.puffs.add(KIND.VENT, from, born, v, life, of.from, to, of.thick, rnd());
      }
    }
  };
};

/** One cloud: when it is raised, for how long, from where and how fast. */
interface Cloud {
  t: number;
  lasts: number;
  at: Vec3;
  v: Vec3;
}
/** A grain of a cloud: where it is in it, dense in its middle and ever thinner outward; its own numbers. */
type Grain = readonly [x: number, y: number, z: number, k: number, size: number];
const RUNS = 11;

/** The dust `falls` raise: worked out at once, then drawn at any `t`. */
export const createDust = (falls: readonly Fall[]) => {
  const rnd = rng(31);
  const bell = () => rnd() + rnd() + rnd() - 1.5;
  const grains = Array.from({ length: DUST.grains * RUNS }, (): Grain => [
    bell(),
    bell(),
    bell(),
    rnd(),
    0.6 + 0.8 * rnd(),
  ]);
  const cloud = (t: number, at: Vec3): Cloud => ({
    t,
    lasts: between(DUST.lasts, rnd()),
    at,
    v: [between(DUST.out, rnd()), between(DUST.up, rnd()), 2 * (rnd() - 0.5)],
  });
  const { broken } = DUST;
  const clouds = [
    ...Array.from({ length: broken.n }, (_, i) =>
      cloud(FALLS.blast + 0.05 * i, [
        63.6,
        between(broken.y, rnd()),
        between(broken.z, (i + rnd()) / broken.n),
      ]),
    ),
    ...falls.filter(f => f.r >= DUST.r).map(f => cloud(f.lands, footOf(f.at))),
  ];
  const over = Math.max(...clouds.map(c => c.t + c.lasts));
  return (out: Out, eye: Vec3, t: number): void => {
    if (t < FALLS.blast || t > over) {
      return;
    }
    clouds.forEach(({ t: from, lasts, at, v }, run) => {
      const s = t - from;
      if (s <= 0 || s >= lasts) {
        return;
      }
      const u = s / lasts;
      const gone = Math.exp(-DUST.spent * s);
      const r = DUST.size + DUST.swells * Math.sqrt(u);
      const mid = at.map((c, i) => c + (v[i] * (1 - gone)) / DUST.spent);
      const turn = -DUST.rolls * s;
      const [c, z] = [Math.cos(turn), Math.sin(turn)];
      for (let i = 0; i < DUST.grains; i++) {
        const [gx, gy, gz, k, size] = grains[(run % RUNS) * DUST.grains + i];
        // They go one by one: the cloud thins, it does not shrink.
        const shows =
          ease(span(u, 0.08 * k, 0.08 * k + 0.05)) *
          (1 - ease(span(u, 0.2 + 0.65 * k, 0.35 + 0.65 * k)));
        if (shows < 0.05) {
          continue;
        }
        const p: Vec3 = [
          mid[0] + r * (gx * c - gy * z),
          Math.max(GROUND + 0.05, mid[1] + 0.8 * r * (gx * z + gy * c)),
          mid[2] + 1.2 * r * gz,
        ];
        const d = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
        const near = ease(span(d, DUST.clear[0], DUST.clear[1]));
        if (near < 0.05) {
          continue;
        }
        const w = Math.max(DUST.wide * size, d * DUST.least) * shows * near;
        const long = DUST.long * size;
        const back: Vec3 = [long * (c * gy + z * gx), -long, long * gz];
        sliver(out, p, back, w, eye, DUSTS[(run + i) % DUSTS.length]);
      }
    });
  };
};
