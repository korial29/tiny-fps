// The flak shotgun's fire and smoke (the user's reference video, 2026-12-04): a big white-yellow flash
// at the muzzles that lights the steel, and the smoke that curls out of the open breech. Soft
// sprites of the rocket launcher's store (rocket/puffs.ts). No DOM, no GL.
import { SMOKING, vents } from '../gun/flak/eject';
import { LIGHT } from '../render/lights';
import type { Light } from '../render/lights';
import type { Vec3 } from '../mesh';
import { KIND } from '../rocket/constants';
import type { Puffs } from '../rocket/puffs';
import { LEHMER, lehmer } from '../../shared/maths/rng';

/** Seconds the flash lasts, its length and half width (metres) for one barrel's shot, and how much bigger both barrels' is. */
const FLASH = { life: 0.13, long: 0.34, wide: 0.17, both: 1.45 };
/** The rays of its star, and the sparks it throws. */
const [RAYS, SPARKS] = [6, 10];
/**
 * The light of it: its reach (m) and life (s), its colour from one barrel and from both, and the share of it
 * another's has. The own one is `back` from the muzzles, `left` of the gun and `up` over it, so
 * that it falls square on the top and the left of the steel, not along them.
 */
const LAMP = {
  range: 9,
  one: [2.6, 2.1, 1.3],
  both: [9, 7.5, 5],
  others: [1.6, 1.06, 0.51],
  life: 0.17,
  back: 0.22,
  left: 0.16,
  up: 0.2,
};
/** A puff of the open breech's smoke: the shares of a reload between two, its life (s), its radii, its opacity, its rise (m/s). */
const WISP = { step: 0.012, life: 0.3, from: 0.012, to: 0.042, thick: 0.9, rise: 0.5 };

interface Flash {
  /** The middle of the muzzles, and the offsets from it of those that fired. */
  p: Vec3;
  off: Vec3[];
  d: Vec3;
  age: number;
  own: boolean;
  k: number;
}

export interface FlakFx {
  /** A shot leaves the barrels at `off` from `p`, the middle of the muzzles, along `d`; the `own` flash stays on its muzzle (mount()). */
  fire(p: Vec3, off: Vec3[], d: Vec3, own: boolean): void;
  mount(p: Vec3): void;
  /** Moves the flashes on by `dt` and lets the open breeches smoke. */
  update(dt: number): void;
  /** Draws this frame's flashes: after the puffs' store has forgotten the last frame's. */
  glow(): void;
  lights(): Light[];
}

export const createFlakFx = (puffs: Puffs, time: () => number): FlakFx => {
  let flashes: Flash[] = [];
  /** The share of the reload at which each player's breech last let out a puff. */
  const puffed = new Map<number, number>();
  const next = lehmer(17);
  const rnd = () => next() / LEHMER;
  return {
    fire(p, off, d, own) {
      const k = off.length > 1 ? FLASH.both : 1;
      flashes = [...flashes, { p, off, d, age: 0, own, k }].slice(-6);
    },
    mount(p) {
      flashes.forEach(f => f.own && (f.p = p));
    },
    update(dt) {
      flashes.forEach(f => (f.age += dt));
      flashes = flashes.filter(f => f.age < LAMP.life);
      for (const [id, v] of vents) {
        const on = v.s >= SMOKING[0] && v.s < SMOKING[1];
        let last = puffed.get(id) ?? SMOKING[0];
        // As many puffs whatever the frame's length.
        for (; on && last + WISP.step <= v.s; last += WISP.step) {
          const k =
            (v.own ? 1 : 0.35) * (1 - 0.6 * ((last - SMOKING[0]) / (SMOKING[1] - SMOKING[0])));
          const at = v.at.map(c => c + 0.012 * (2 * rnd() - 1)) as Vec3;
          const way: Vec3 = [0.12 * (2 * rnd() - 1), WISP.rise, 0.12 * (2 * rnd() - 1)];
          puffs.add(
            v.own ? KIND.VENT : KIND.SMOKE,
            at,
            time(),
            way,
            WISP.life,
            WISP.from,
            WISP.to,
            WISP.thick * k,
            rnd(),
          );
        }
        if (on) {
          puffed.set(id, last);
        } else {
          puffed.delete(id);
        }
      }
      vents.clear();
    },
    glow() {
      for (const { p, off, d, age, own, k: both } of flashes) {
        // Seen from outside, not lost behind the gun: smaller.
        const k = both * (own ? 1 : 0.7);
        // At its biggest at once, held, then gone in a blink.
        const t = age / FLASH.life;
        if (t >= 1) {
          continue;
        }
        const fade = 1 - t ** 3;
        const r = FLASH.wide * k * (0.75 + 0.25 * fade);
        const ahead = (m: number) => d.map(c => c * m) as Vec3;
        // The tongue of flame out of each barrel that fired, over one round ball of light.
        for (const o of off) {
          const m = p.map((c, i) => c + o[i]) as Vec3;
          puffs.glow(m, ahead(FLASH.long * k * (1 - 0.4 * t)), 0.5 * r, fade);
          puffs.glow(m, ahead(0.02), 0.35 * r, fade);
        }
        puffs.glow(p, ahead(0.01), r, 0.95 * fade);
        puffs.glow(p, ahead(0.01), 0.6 * r, 0.95 * fade);
        // The star's rays across the view, each its own length, flickering; and the sparks thrown out.
        const side = (a: number): Vec3 => [Math.cos(a) * d[2], Math.sin(a), -Math.cos(a) * d[0]];
        for (let i = 0; i < RAYS; i++) {
          const s = side((i + 0.5 * rnd()) * (6.283 / RAYS));
          puffs.glow(p, s.map(c => c * r * (1.2 + 1.3 * rnd())) as Vec3, 0.02 * k, fade);
        }
        for (let i = 0; i < SPARKS; i++) {
          const s = side(i * 2.4 + 1);
          const out = r * (0.8 + 2.2 * t) * (0.7 + 0.6 * ((i * 0.618) % 1));
          const at = p.map((c, j) => c + s[j] * out + d[j] * 0.3 * t) as Vec3;
          puffs.glow(at, s.map(c => c * 0.06) as Vec3, 0.006, 0.99);
        }
      }
    },
    lights: () =>
      flashes.slice(-2).map(({ p, age, k, d, own }) => {
        const { range, life, one, both, back, left, up, others } = LAMP;
        const [x, y, z] = own
          ? [d[2] * left - d[0] * back, up - d[1] * back, -d[0] * left - d[2] * back]
          : [-0.1 * d[0], 0.12 - 0.1 * d[1], -0.1 * d[2]];
        const [color, fade] = own
          ? [k > 1 ? both : one, 1 - (age / life) ** 3]
          : [others, (k - 0.2) * Math.max(0, 1 - (age / FLASH.life) ** 2)];
        return {
          kind: LIGHT.POINT,
          p: [p[0] + x, p[1] + y, p[2] + z],
          d: [0, -1, 0],
          cone: 0,
          range,
          color: color.map(c => c * fade) as Vec3,
          shadow: false,
        };
      }),
  };
};
