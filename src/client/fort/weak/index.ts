// The fort's weak spots drawn each frame from the match's (Predictor.weak(), CtfScene.weak): each as it stands,
// a piece of the store by the blows it took; the light yellow blink of a closed one near the eye (the user,
// 2026-12-28), in its cracks or on its bars and as a small light on it; the debris of a blow and of the break.
// Everything is made at the map's load: nothing is allocated from one frame to the next.
import { PLACES } from '../../../shared/fort/places';
import type { Weak } from '../../../shared/infiltration/types';
import { BLOWS } from '../../../shared/weak/data';
import type { Vec3 } from '../../mesh';
import { STRIDE } from '../../mesh';
import { LIGHT } from '../../render/lights';
import type { Light } from '../../render/lights';
import type { WeakDraw, WeakScene } from '../../render/scene';
import { ID, ORIGIN, mesh } from '../../render/store';
import type { Draw } from '../../render/store';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { TERRAN } from '../dress/types';
import type { Dress } from '../dress/types';
import type { Stuff } from '../stuff';
import { stuffOf } from '../stuff';
import { createBurst } from './burst';
import { BLINK, BURST, DARK, GLEAM, LEAST, LIGHT_OF, PANE } from './data';
import { BAR_R, barred, barsAt, downed } from './grate';
import { fallen, ribbons, standing } from './wall';
import { barsOf, broken, glazed } from './window';

/** The pulse at the time `now`: 0 to 1 and back, soft, dark for a third of it. */
export const pulse = (now: number): number => {
  const c = 0.5 - 0.5 * Math.cos((2 * Math.PI * now) / BLINK.period);
  return c * c;
};
/** What is left of it `d` metres off. */
export const reach = (d: number): number => Math.min(1, Math.max(0, (BLINK.far - d) / BLINK.fade));

/** The way a spot's outer face looks along x: the player's side. */
const outOf = (w: Weak): 1 | -1 => ((w.min[0] + w.max[0]) / 2 > 0 ? 1 : -1);

const drawn = (s: Stuff, w: Weak, n: number, open: boolean) => {
  const own = w.kind === 'wall' ? s.dress.weak?.wall : undefined;
  if (open ? own?.open : own?.shut) {
    (open ? own!.open! : own!.shut!)(s, w, n);
  } else if (w.kind === 'wall') {
    (open ? fallen : standing)(s, w, n);
  } else if (w.kind === 'window') {
    (open ? broken : glazed)(s, w);
  } else {
    (open ? downed : barred)(s, w, n);
  }
};

/** What gleams of the closed spot after `n` blows: quads' corners and their facing, x y z nx. */
const gleamOf = (w: Weak, n: number, { weak: own }: Dress): Float32Array => {
  const v: number[] = [];
  const way = outOf(w);
  const quad = (q: readonly Vec3[]) => {
    // Wound to face out.
    const [a, b, c] = q;
    const x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    for (const i of x * way > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      v.push(...q[i], way);
    }
  };
  const strip = (x: number, y0: number, y1: number, z0: number, z1: number) =>
    quad([
      [x, y0, z0],
      [x, y0, z1],
      [x, y1, z1],
      [x, y1, z0],
    ]);
  if (w.kind === 'wall' && own?.wall?.gleam) {
    own.wall.gleam(w, n, quad);
  } else if (w.kind === 'wall') {
    ribbons(w, n, 0.017, 0.022 + 0.01 * n, quad);
  } else if (w.kind === 'window') {
    const x = w.min[0] + 0.115;
    const { z, y } = barsOf(w, own?.window);
    const [y0, y1, z0, z1] = [w.min[1] + 0.07, w.max[1] - 0.07, w.min[2] + 0.07, w.max[2] - 0.07];
    const t = PANE;
    z.forEach(c => strip(x, y0, y1, c - t, c + t));
    y.forEach(c => strip(x, c - t, c + t, z0, z1));
    // Round the pane, on its frame.
    for (const e of [0, 1]) {
      strip(x, y0, y1, e ? z1 : z0 - 2 * t, e ? z1 + 2 * t : z0);
      strip(x, e ? y1 : y0 - 2 * t, e ? y1 + 2 * t : y0, z0 - 2 * t, z1 + 2 * t);
    }
  } else {
    const x = (w.min[0] + w.max[0]) / 2 - BAR_R - 0.004;
    const lean = 0.09 * n * (w.max[1] - w.min[1]) * 0.5;
    barsAt(w).forEach(z => strip(x + lean, w.min[1] + 0.16, w.max[1] - 0.2, z - 0.009, z + 0.009));
  }
  return new Float32Array(v);
};

/** `pal`: the map's palette (render/level.ts); `spots`: its weak spots, the fort's unless told; `map`: its name among the store's pieces. */
export const createWeak = (
  pal: Vec3[],
  dress: Dress = TERRAN,
  spots: readonly Weak[] = PLACES.weak ?? [],
  map = 'fort',
): WeakDraw & {
  lit: (lamps: (eye: Vec3) => readonly Light[]) => (eye: Vec3) => readonly Light[];
} => {
  const all = spots.map((w, k) => {
    const piece = (n: number, open: boolean): Draw => ({
      m: mesh(`${map}:weak ${dress.name}${k} ${open ? 'open' : n}`, out => {
        // Into an array of its own, copied: the kit's loops never see the frame's vertices.
        const v: number[] = [];
        drawn(stuffOf(v, pal, dress), w, n, open);
        for (let i = 0; i < v.length; i += STRIDE) {
          out.push(...v.slice(i, i + STRIDE));
        }
      }),
      q: ID,
      t: ORIGIN,
      k: 1,
    });
    const stages = Array.from({ length: BLOWS[w.kind] }, (_, n) => n);
    const { off, range, color } = LIGHT_OF[w.kind];
    const mid = [0, 1, 2].map(i => (w.min[i] + w.max[i]) / 2) as Vec3;
    const way = outOf(w);
    const face = way > 0 ? w.max[0] : w.min[0];
    const light: Light = {
      kind: LIGHT.POINT,
      p: [face + way * off, mid[1], mid[2]],
      d: [0, -1, 0],
      cone: 0,
      range,
      color: [0, 0, 0],
      shadow: false,
    };
    return {
      w,
      way,
      face,
      mid,
      shut: stages.map(n => piece(n, false)),
      open: piece(0, true),
      gleams: stages.map(n => gleamOf(w, n, dress)),
      full: color,
      light,
      /** The floor its debris falls on, its foot over it within. */
      floor: w.kind === 'window' ? 4 : w.min[1],
      /** The blink this frame, the blows it was last drawn with, and whether open; unknown at first. */
      k: 0,
      n: 0,
      was: undefined as boolean | undefined,
    };
  });
  const burst = createBurst(dress.weak?.chips);
  const lights: Light[] = [];
  return {
    pieces: (pieces, scene: WeakScene | undefined, eye, now) => {
      for (let i = 0; i < all.length; i++) {
        const s = all[i];
        const at = scene?.spots[i];
        const open = !!at?.open;
        s.n = Math.min(at?.blows ?? 0, s.shut.length - 1);
        if (open && s.was === false) {
          const h = (s.w.max[1] - s.w.min[1]) / 2;
          burst.add(s.w.kind, BURST.open, s.mid[0], s.mid[1], s.mid[2], h, -s.way, s.floor, now);
        }
        s.was = scene ? open : undefined;
        const d = Math.hypot(s.mid[0] - eye[0], s.mid[1] - eye[1], s.mid[2] - eye[2]);
        s.k = open || (eye[0] - s.face) * s.way < 0 ? 0 : pulse(now) * reach(d);
        pieces.push(open ? s.open : s.shut[s.n]);
      }
      // The host's word of each blow: chips where it fell; the break's are thrown above, by the page's own world.
      if (scene?.told.length) {
        for (const { k, kind, at, open } of scene.told) {
          const s = all[k];
          if (s && !open) {
            burst.add(kind, BURST.blow, s.face, at[1], at[2], 0.12, s.way, s.w.min[1], now);
          }
        }
        scene.told.length = 0;
      }
    },
    glow: (out: Out, now) => {
      burst.draw(out, now);
      for (let i = 0; i < all.length; i++) {
        const s = all[i];
        if (s.k < LEAST) {
          continue;
        }
        const g = s.gleams[s.n];
        const n = g.length / 4;
        const to = room(out, n * STRIDE);
        let o = out.length;
        for (let j = 0; j < g.length; j += 4) {
          to[o++] = g[j];
          to[o++] = g[j + 1];
          to[o++] = g[j + 2];
          to[o++] = g[j + 3];
          to[o++] = 0;
          to[o++] = 0;
          to[o++] = DARK[0] + (GLEAM[0] - DARK[0]) * s.k;
          to[o++] = DARK[1] + (GLEAM[1] - DARK[1]) * s.k;
          to[o++] = -2;
          to[o++] = DARK[2] + (GLEAM[2] - DARK[2]) * s.k;
        }
        out.length = o;
      }
    },
    lit: lamps => eye => {
      const own = lamps(eye);
      lights.length = 0;
      for (let i = 0; i < own.length; i++) {
        lights.push(own[i]);
      }
      for (const s of all) {
        if (s.k >= LEAST) {
          for (let c = 0; c < 3; c++) {
            s.light.color[c] = s.full[c] * s.k;
          }
          lights.push(s.light);
        }
      }
      return lights;
    },
  };
};
