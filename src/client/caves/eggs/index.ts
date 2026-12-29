// The wall of eggs across the nest's way out, drawn each frame from the match's (CtfScene.weak, the world's own weak
// spots): each by the health it lost, its heartbeat in its seams and in the nest, how it answers a blow, and its burst.
// Everything is made as the level loads; nothing is made from one frame to the next.
import { WALL_EGGS } from '../../../shared/caves/wall';
import type { World } from '../../../shared/world';
import { createBurst } from '../../fort/weak/burst';
import type { Vec3 } from '../../mesh';
import { STRIDE } from '../../mesh';
import { LIGHT } from '../../render/lights';
import type { Light } from '../../render/lights';
import type { WeakDraw } from '../../render/scene';
import { ID, mesh } from '../../render/store';
import type { Draw } from '../../render/store';
import { createSplashes } from '../../survival/burst/splash';
import { room } from '../../verts';
import type { Tint } from '../data';
import { eggSkin, gleamOf, husk, silk } from './build';
import { BEAT, DROPS, FLINCH, GLEAM, LAMP, LOOKS } from './data';

/** The heart's stroke at `t` seconds, 0 to 1: a strong one, then a weaker. */
export const beat = (t: number): number => {
  const c = (((t / BEAT.period) % 1) + 1) % 1;
  const stroke = (at: number, k: number) => {
    const d = c - at;
    return d < 0 ? 0 : k * Math.min(1, d * 14) * Math.exp(-7 * Math.max(0, d - 1 / 14));
  };
  return Math.min(1, Math.max(stroke(0, 1), stroke(BEAT.second, 0.7)));
};

/** Which look an egg that lost `n` of its health has. */
export const lookOf = (n: number): number => LOOKS.filter(from => n >= from).length - 1;

const vertices = (make: (out: number[]) => void) => (out: { push: (...v: number[]) => void }) => {
  const v: number[] = [];
  make(v);
  for (let i = 0; i < v.length; i += STRIDE) {
    out.push(...v.slice(i, i + STRIDE));
  }
};

export const createEggs = (
  world: World,
  slot: (t: Tint) => number,
): WeakDraw & {
  lit: (lamps: (eye: Vec3) => readonly Light[]) => (eye: Vec3) => readonly Light[];
} => {
  const all = WALL_EGGS.map(({ at, lean, h }, k) => {
    const piece = (name: string, make: (out: number[]) => void): Draw => ({
      m: mesh(`caves:egg ${k} ${name}`, vertices(make)),
      q: ID,
      t: [...at],
      k: 1,
    });
    return {
      at,
      looks: LOOKS.map((_, n) => piece(`${n}`, out => eggSkin(out, k, n, slot))),
      silk: piece('silk', out => silk(out, k, false, slot)),
      left: piece('left', out => {
        husk(out, k, slot);
        silk(out, k, true, slot);
      }),
      gleams: LOOKS.map((_, n) => new Float32Array(gleamOf(k, n))),
      mid: at.map((v, i) => v + (0.45 * h * lean[i]) / Math.hypot(...lean)) as Vec3,
      n: 0,
      /** Unknown at first: one already gone does not burst as he comes. */
      open: undefined as boolean | undefined,
      struck: -Infinity,
      swell: 1,
      back: 0,
    };
  });
  const [splashes, drops] = [createSplashes(), createBurst()];
  const light: Light = {
    ...{ kind: LIGHT.POINT, p: [...LAMP.at], d: [0, -1, 0], cone: 0, range: LAMP.range },
    ...{ color: [0, 0, 0], shadow: false },
  };
  const lights: Light[] = [];
  let [then, up, last] = [0, 0, -Infinity];
  return {
    pieces(pieces, scene, _, now) {
      splashes.update(Math.max(0, Math.min(0.1, now - then)));
      then = now;
      // The host's word of each blow; what breaks is seen in the world's own state, below.
      for (const { k, open } of scene?.told ?? []) {
        const e = all[k];
        if (e) {
          e.struck = last = now;
          if (!open) {
            const [x, y, z] = e.mid;
            drops.add('egg', DROPS, x + 0.45, y, z, 0.25, 1, 17, now);
          }
        }
      }
      if (scene) {
        scene.told.length = 0;
      }
      up = 0;
      all.forEach((e, k) => {
        const at = scene?.spots[k];
        const open = !!at?.open;
        if (open && e.open === false) {
          splashes.burst([e.mid[0] + 0.15, e.mid[1], e.mid[2]], world);
          drops.add('egg', 2 * DROPS, ...e.mid, 0.4, 1, 17, now);
          last = now;
        }
        e.open = scene ? open : undefined;
        e.n = lookOf(at?.blows ?? 0);
        if (open) {
          pieces.push(e.left);
          return;
        }
        up++;
        const t = now - e.struck;
        const k1 = t < FLINCH.life ? (1 - t / FLINCH.life) ** 2 : 0;
        const shake = k1 && FLINCH.swell * k1 * Math.cos(t * FLINCH.hz * 6.283);
        e.swell = 1 + shake + 0.012 * beat(now + 0.13 * k);
        e.back = -FLINCH.back * k1;
        const look = e.looks[e.n];
        look.k = e.swell;
        look.t[0] = e.at[0] + e.back;
        pieces.push(look, e.silk);
      });
    },
    glow(out, now) {
      splashes.solids(out);
      splashes.ichor(out, LAMP.at);
      drops.draw(out, now);
      all.forEach((e, k) => {
        if (e.open) {
          return;
        }
        const g = e.gleams[e.n];
        const hit = Math.max(0, 1 - (now - e.struck) / FLINCH.life);
        const b = BEAT.rest + (1 - BEAT.rest) * beat(now + 0.13 * k);
        const c = [0, 1, 2].map(
          i =>
            (GLEAM.low[i] + (GLEAM.high[i] - GLEAM.low[i]) * b) * (1 - hit) + GLEAM.struck[i] * hit,
        );
        const to = room(out, g.length);
        let o = out.length;
        for (let j = 0; j < g.length; j += STRIDE) {
          to[o] = e.at[0] + e.back + g[j] * e.swell;
          to[o + 1] = e.at[1] + g[j + 1] * e.swell;
          to[o + 2] = e.at[2] + g[j + 2] * e.swell;
          to[o + 3] = g[j + 3];
          to[o + 4] = g[j + 4];
          to[o + 5] = g[j + 5];
          to[o + 6] = c[0] * g[j + 6];
          to[o + 7] = c[1] * g[j + 7];
          to[o + 8] = g[j + 8];
          to[o + 9] = c[2] * g[j + 9];
          o += STRIDE;
        }
        out.length = o;
      });
    },
    lit: lamps => eye => {
      const own = lamps(eye);
      const hit = Math.max(0, 1 - (then - last) / FLINCH.life);
      if ((!up && !hit) || eye[1] < 14 || eye[1] > 26) {
        return own;
      }
      const b = (up / all.length) * (BEAT.rest + (1 - BEAT.rest) * beat(then));
      for (let c = 0; c < 3; c++) {
        light.color[c] = LAMP.color[c] * b + LAMP.struck[c] * hit;
      }
      lights.length = 0;
      // In the place of the farthest glow.
      for (let i = 0; i < own.length - 1; i++) {
        lights.push(own[i]);
      }
      lights.push(light);
      return lights;
    },
  };
};
