// The edges of an open map's floors, drawn only: the parapets' copings, the cornice, sills and
// pilasters down the walls over the street, the light strips, the lamp posts, the bridges' girders.
import type { OpenDef, Wall } from '../../../shared/gen/open/types';
import { WALL_H, WALL_T } from '../../../shared/gen/open/data';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import type { Tiers } from '../../render/detail/tiers';
import { bar, cube, ibeam } from '../parts';
import { flat } from './boxes';
import { BAND, COPING, GIRDER, LAMP, PIER, STRIP } from './data';

/** A box standing d0 to d1 out from the wall's face (inward below 0), s0 to s1 along it, y0 to y1 high. */
const off = (w: Wall, s0: number, s1: number, y0: number, y1: number, d0: number, d1: number) => {
  const k = w.up ? 1 : -1;
  const [a, b] = [w.at + k * d0, w.at + k * d1];
  const at = (n: number, s: number, y: number): Vec3 => (w.axis === 0 ? [n, y, s] : [s, y, n]);
  return [at(Math.min(a, b), s0, y0), at(Math.max(a, b), s1, y1)] as const;
};

/** Pieces of the open map's edges into `t`, small ones in `f` (the simple program's), `light` its trim's tint code. */
export const edging = (open: OpenDef, t: Tiers, f: Tiers, light: number) => {
  for (const w of open.walls) {
    if (w.slope) {
      continue;
    }
    const y = open.ground + w.h;
    const [s0, s1] = [w.from, w.to];
    const tex = w.bridge ? TEX.STEEL : TEX.CONCRETE;
    // The coping, proud of the parapet, and a warm strip along its foot on the floor's side.
    cube(
      t.bare,
      ...off(w, s0, s1, y + WALL_H, y + WALL_H + COPING.UP, COPING.OUT, -WALL_T - COPING.OUT),
      light + 0.9,
      tex,
    );
    flat(
      t.bare,
      ...off(
        w,
        s0 + 0.5,
        s1 - 0.5 > s0 + 0.5 ? s1 - 0.5 : s0 + 0.6,
        y + 0.12,
        y + 0.12 + STRIP.H,
        -WALL_T,
        -WALL_T - STRIP.T,
      ),
      STRIP.RGB,
      -2,
    );
    if (w.bridge) {
      ibeamAlong(f, w, y);
    } else if (w.deep) {
      facing(t, f, w, y, light);
    }
    if (s1 - s0 >= LAMP.LEAST) {
      lamps(t, f, w, y);
    }
  }
};

/** A bridge's girder along its edge, under the deck. */
const ibeamAlong = (f: Tiers, w: Wall, y: number) => {
  const at = w.at - (w.up ? 1 : -1) * (GIRDER.W / 2 + 0.05);
  ibeam(f.base, w.axis === 0 ? 2 : 0, w.from, w.to, at, y - 0.9, GIRDER.W, GIRDER.DEEP);
};

/** The wall over the street: a cornice, a sill a storey, pilasters between. */
const facing = (t: Tiers, f: Tiers, w: Wall, y: number, light: number) => {
  const [s0, s1] = [w.from, w.to];
  cube(
    t.bare,
    ...off(w, s0, s1, y - 0.4 - BAND.HIGH, y - 0.4, 0, BAND.OUT),
    light + 0.95,
    TEX.CONCRETE,
  );
  for (let k = y - 0.4 - BAND.HIGH - BAND.STOREY; k > BAND.DEEP; k -= BAND.STOREY) {
    cube(f.bare, ...off(w, s0, s1, k, k + BAND.SILL, 0, BAND.SILL_OUT), light + 0.85, TEX.CONCRETE);
  }
  const n = Math.max(1, Math.round((s1 - s0) / PIER.PITCH));
  for (let i = 0; i <= n; i++) {
    const s = Math.min(s1 - PIER.W, Math.max(s0, s0 + ((s1 - s0) * i) / n - PIER.W / 2));
    cube(
      f.bare,
      ...off(w, s, s + PIER.W, BAND.DEEP, y - 0.4 - BAND.HIGH, 0, PIER.OUT),
      light + 0.8,
      TEX.CONCRETE,
    );
  }
};

/** Lamp posts standing on the parapet, their arm over the floor: nobody walks into one. */
const lamps = (t: Tiers, f: Tiers, w: Wall, y: number) => {
  const n = Math.max(1, Math.round((w.to - w.from) / LAMP.PITCH));
  const k = w.up ? -1 : 1;
  const p = (s: number, d: number, h: number): Vec3 =>
    w.axis === 0 ? [w.at + k * d, h, s] : [s, h, w.at + k * d];
  for (let i = 0; i < n; i++) {
    const s = w.from + ((w.to - w.from) * (i + 0.5)) / n;
    const top = y + LAMP.HIGH;
    bar(f.base, p(s, WALL_T / 2, y + WALL_H), p(s, WALL_T / 2, top), 0.12);
    bar(f.base, p(s, WALL_T / 2, top - 0.06), p(s, WALL_T / 2 + LAMP.ARM, top + 0.06), 0.09);
    const head = off(
      w,
      s - 0.14,
      s + 0.14,
      top - 0.02,
      top + 0.1,
      -WALL_T / 2 - LAMP.ARM + 0.25,
      -WALL_T / 2 - LAMP.ARM - 0.35,
    );
    cube(f.base, ...head);
    const glow = off(
      w,
      s - 0.11,
      s + 0.11,
      top - 0.05,
      top - 0.02,
      -WALL_T / 2 - LAMP.ARM + 0.2,
      -WALL_T / 2 - LAMP.ARM - 0.3,
    );
    flat(t.bare, ...glow, LAMP.RGB, -2);
  }
};
