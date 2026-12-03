// The ninja's smoke bombs burst into a cloud (the user, 2026-11-30): soft grey balls of smoke that
// swell out to SMOKE_R in a second, hang thick, then thin out over the last of SMOKE_TICKS. Drawn
// as smoke (layer -3: see-through, its opacity in green; it casts nothing). No DOM.
import { SMOKE_R, SMOKE_TICKS } from '../../shared/ninja/constants';
import { TICK_HZ } from '../../shared/constants/core';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';

/** Seconds a cloud lasts, takes to swell and takes to thin out at its end. */
export const CLOUD = { life: SMOKE_TICKS / TICK_HZ, swell: 1, fade: 2.5 };
/** Balls in a cloud: enough to hide a man, few enough to draw cheaply. */
const BALLS = 14;
/** Clouds at once at most: the oldest goes. */
const MOST = 6;

/** A ball of radius 1 in a few bands and slices, smooth, to be scaled and moved. */
const SPHERE: number[] = (() => {
  const [bands, slices] = [4, 6];
  const v: number[] = [];
  const at = (i: number, j: number) => {
    const [a, b] = [(Math.PI * i) / bands, (2 * Math.PI * j) / slices];
    return [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
  };
  for (let i = 0; i < bands; i++) {
    for (let j = 0; j < slices; j++) {
      const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      // Wound to face out.
      for (const p of i ? [a, c, b, a, d, c] : [a, c, b]) {
        v.push(...p);
      }
    }
  }
  return v;
})();

interface Cloud {
  at: Vec3;
  age: number;
  /** Each ball: its offset from the middle (of SMOKE_R), its size (of SMOKE_R) and a grey. */
  balls: [Vec3, number, number][];
}

export interface Clouds {
  /** A smoke bomb burst at `at`. */
  add(at: Vec3): void;
  update(dt: number): void;
  draw(out: Out): void;
  /** The clouds' middles and how thick each is now, 0 to 1: the view in one is greyed. */
  thick(): [Vec3, number][];
}

export const createClouds = (): Clouds => {
  let clouds: Cloud[] = [];
  let seed = 7;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  /** How thick a cloud of `age` is: swelling, then full, then thinning to nothing. */
  const density = (age: number) =>
    Math.min(1, age / CLOUD.swell) * Math.min(1, (CLOUD.life - age) / CLOUD.fade);
  return {
    add(at) {
      const balls = Array.from({ length: BALLS }, (): [Vec3, number, number] => {
        const [a, h, r] = [rnd() * 6.283, rnd(), Math.sqrt(rnd())];
        // A dome on the roof: wider than tall, most of it low.
        return [
          [Math.cos(a) * r * 0.75, h * h * 0.7, Math.sin(a) * r * 0.75],
          0.35 + 0.25 * rnd(),
          0.5 + 0.2 * rnd(),
        ];
      });
      clouds = [...clouds, { at: [at[0], at[1], at[2]] as Vec3, age: 0, balls }].slice(-MOST);
    },
    update(dt) {
      for (const c of clouds) {
        c.age += dt;
      }
      clouds = clouds.filter(c => c.age < CLOUD.life);
    },
    draw(out) {
      for (const c of clouds) {
        const k = density(c.age);
        // It swells fast and goes on spreading a little while it hangs.
        const grow = SMOKE_R * (0.4 + 0.6 * Math.min(1, c.age / CLOUD.swell) + 0.04 * c.age);
        for (const [o, size, grey] of c.balls) {
          const s = size * grow;
          const m = [0, 1, 2].map(i => c.at[i] + o[i] * grow);
          for (let i = 0; i < SPHERE.length; i += 3) {
            const [x, y, z] = [SPHERE[i], SPHERE[i + 1], SPHERE[i + 2]];
            out.push(m[0] + x * s, m[1] + y * s, m[2] + z * s, x, y, z, grey, 0.8 * k, -3, grey);
          }
        }
      }
    },
    thick() {
      return clouds.map(c => [c.at, density(c.age)]);
    },
  };
};
