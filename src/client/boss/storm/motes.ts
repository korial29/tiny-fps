// What flies off in a boss's fight, by the kinds his data gives (dread/data.ts, kaze/data.ts MOTES): dust, sparks,
// chips, leaves. Each is where its throw has it at its age: nothing is stepped, nothing is made in a frame (rule 4,
// docs/PERFORMANCE.md).
import { hash } from '../../../shared/maths/hash';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { leaf } from './leaf';
import { clod, puff } from './puff';
import { RIBBON, ribbon } from './ribbon';

/**
 * A kind of them: seconds, how fast the air stops it, what it falls by (under 0: it rises), its size as it leaves and at
 * its most, the share of its life from which it shrinks away, its colour then and at its end, `under` of it at its foot;
 * `long`: a streak that long, seconds of its way, not a ball; `spins`: a leaf that turns so fast, radians a second.
 */
export interface Kind {
  life: number;
  slows: number;
  fall: number;
  size: readonly number[];
  goes: number;
  hot: readonly number[];
  cold: readonly number[];
  cools: number;
  under: number;
  long: number;
  spins?: number;
}
const BALL = clod();
/** Numbers a mote takes at most. */
const MOST = Math.max(RIBBON, (BALL.length / 6) * 10);
/** Of each kept: its kind, when, where from, its speed, the floor under it, its own chance. */
const KEPT = 10;

const rgb = [0, 0, 0];

/** Those of `kinds`, `max` at once: a new one writes over the oldest. */
export const createMotes = <K extends string>(kinds: Readonly<Record<K, Kind>>, max: number) => {
  const names = Object.keys(kinds) as K[];
  const kept = new Float64Array(max * KEPT).fill(-Infinity);
  let n = 0;
  return {
    /** Throws one from (x, y, z) at (u, v, w) m/s at `now`; `floor`: it goes no lower. */
    add(
      kind: K,
      x: number,
      y: number,
      z: number,
      u: number,
      v: number,
      w: number,
      floor: number,
      now: number,
    ): void {
      const o = (n % max) * KEPT;
      kept[o] = names.indexOf(kind);
      kept[o + 1] = now;
      kept[o + 2] = x;
      kept[o + 3] = y;
      kept[o + 4] = z;
      kept[o + 5] = u;
      kept[o + 6] = v;
      kept[o + 7] = w;
      kept[o + 8] = floor;
      kept[o + 9] = hash(n++, 3, 81);
    },
    /** Throws `count` of a kind all round from (x, y, z): out and up between nothing and these speeds, off (u, w) if told. */
    burst(
      kind: K,
      count: number,
      x: number,
      y: number,
      z: number,
      out: number,
      up: number,
      floor: number,
      now: number,
      u = 0,
      w = 0,
    ): void {
      for (let i = 0; i < count; i++) {
        const way = ((i + hash(n, i, 82)) * 2 * Math.PI) / count;
        const far = out * (0.35 + 0.65 * hash(n, i, 83));
        this.add(
          kind,
          x,
          y,
          z,
          u + Math.cos(way) * far,
          up * (0.25 + 0.75 * hash(n, i, 84)),
          w + Math.sin(way) * far,
          floor,
          now,
        );
      }
    },
    draw(out: Out, eye: Vec3, now: number): void {
      const a = room(out, max * MOST);
      let w = out.length;
      for (let o = 0; o < kept.length; o += KEPT) {
        const age = now - kept[o + 1];
        if (!(age >= 0 && age < 4)) {
          continue;
        }
        const k: Kind = kinds[names[kept[o]]];
        const own = kept[o + 9];
        const t = age / (k.life * (0.7 + 0.6 * own));
        if (t >= 1) {
          continue;
        }
        const left = 1 - Math.max(0, (t - k.goes) / (1 - k.goes)) ** 1.5;
        const size =
          (k.size[0] + (k.size[1] - k.size[0]) * Math.sqrt(Math.min(1, t / k.goes))) *
          left *
          (0.6 + 0.8 * own);
        const warm = Math.max(0, 1 - t / k.cools);
        for (let i = 0; i < 3; i++) {
          rgb[i] = k.cold[i] + (k.hot[i] - k.cold[i]) * warm;
        }
        const floor = kept[o + 8] + size * 0.4;
        const run = (1 - Math.exp(-k.slows * age)) / k.slows;
        const x = kept[o + 2] + kept[o + 5] * run;
        const z = kept[o + 4] + kept[o + 7] * run;
        const y = Math.max(floor, kept[o + 3] + kept[o + 6] * run - (k.fall / 2) * age * age);
        if (k.long) {
          const was = Math.max(0, age - k.long);
          const r = (1 - Math.exp(-k.slows * was)) / k.slows;
          const v = Math.max(floor, kept[o + 3] + kept[o + 6] * r - (k.fall / 2) * was * was);
          w = ribbon(
            a,
            w,
            kept[o + 2] + kept[o + 5] * r,
            v,
            kept[o + 4] + kept[o + 7] * r,
            x,
            y,
            z,
            0,
            size,
            rgb,
            rgb,
            eye,
          );
        } else if (k.spins) {
          w = leaf(a, w, x, y, z, size, own * 60 + age * k.spins, own, rgb, k.under);
        } else {
          // One that would cover the view shrinks as the eye comes on it.
          const near = Math.min(1, Math.hypot(x - eye[0], y - eye[1], z - eye[2]) / 2.5);
          w = puff(a, w, BALL, x, y, z, size * near, rgb, 0.88 + 0.2 * own, k.under);
        }
      }
      out.length = w;
    },
  };
};
export type Motes<K extends string> = ReturnType<typeof createMotes<K>>;
