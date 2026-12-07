// The own hands on the flak shotgun through a whole reload, first person (the user, 2026-12-01:
// "ma main rentre dans le canon"): no vertex of either hand inside the steel of its barrels or its
// action, at any frame. The hand closed round the new shells and their clip may go into them (the
// user, 2026-12-02: "tant pis si ça rentre dedans"), so they are no longer checked against it.
import { describe, expect, it, vi } from 'vitest';
import { FLAK_RELOAD } from '../../shared/flak/constants';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { axes } from '../gun/reload';
import { ACTION, BARREL_END, BARREL_R, BARREL_X, BARREL_Z } from '../gun/flak/constants';
import { B, FLAK_SCALE } from '../gun/flak/shape';
import { FLAK_HINGE, opening, shellFrame } from '../gun/flak';
import { flakClip } from '../gun/flak/clip';
import { grow } from '../gun/flak/shape';
import { BROUGHT, RELEASE } from '../gun/reload';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { mesh } from '../render/store';
import type { Pieces } from '../render/store';
import type * as Hands from './hands';

/** The hands' vertices of the last draw, as hands() appended them. */
let drawn: number[] = [];
vi.mock('./hands', async real => {
  const mod = await real<typeof Hands>();
  return {
    ...mod,
    hands: (
      out: number[],
      ...rest: Parameters<typeof mod.hands> extends [unknown, ...infer R] ? R : never
    ) => {
      const from = out.length;
      mod.hands(out as never, ...rest);
      drawn = Array.from({ length: out.length - from }, (_, i) => out[from + i]);
    },
  };
});
const { createBody } = await import('./create');

const DT = 1 / 60;
const EYE: Vec3 = [0, 1.6, 0];
const me = (o: Partial<PlayerState> = {}): PlayerState =>
  ({
    id: 1,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    ...STILL,
    ammo: 12,
    mag: 5,
    flak: 22,
    shells: 2,
    flaked: true,
    ...o,
  }) as PlayerState;

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Metres a hand may sink into a surface it lies on: a glove's skin, no more. */
const SINK = 0.002;
/** A point of the drawn gun's space back in the blockout's (FLAK_SCALE smaller), where the gun's numbers are. */
const shrunk = (p: Vec3): Vec3 => p.map((c, i) => c / FLAK_SCALE[i]) as Vec3;

/** Distance from `p` to the segment a–b. */
const toSegment = (p: Vec3, a: Vec3, b: Vec3) => {
  const d = sub(b, a);
  const t = Math.max(0, Math.min(1, dot(sub(p, a), d) / dot(d, d)));
  return Math.hypot(...sub(p, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]));
};

/** Whether `o` (the blockout's metres, the gun's space) is inside the action, fixed: Blender (x, y, z) from the gun's space. */
const inAction = (o: Vec3) => {
  const [bx, by, bz] = [o[0], -o[2] - 0.13, o[1] + 0.025];
  return (
    Math.abs(bx) < ACTION.a - SINK &&
    Math.abs(by - ACTION.y) < ACTION.l - SINK &&
    Math.abs(bz - ACTION.z) < ACTION.b - SINK
  );
};

/**
 * What of the gun the point `g` (the gun's space, the barrels open by `angle`) is inside, or ''.
 * The barrels are tubes of BARREL_R round their axes, turned back shut about the hinge; the
 * action a box (ACTION, in Blender's space); the shells cylinders from their frame.
 */
const inside = (g: Vec3, angle: number, shells?: [Vec3, Vec3[]]): string => {
  // Shut again: the inverse of hinged().
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [y, z] = [g[1] - FLAK_HINGE[1], g[2] - FLAK_HINGE[2]];
  const shut = shrunk([g[0], y * c - z * s + FLAK_HINGE[1], y * s + z * c + FLAK_HINGE[2]]);
  for (const x of [-BARREL_X, BARREL_X]) {
    if (toSegment(shut, B(x, 0, BARREL_Z), B(x, BARREL_END, BARREL_Z)) < BARREL_R - SINK) {
      return 'barrel';
    }
  }
  const o = shrunk(g);
  if (inAction(o)) {
    return 'action';
  }
  if (shells) {
    const [foot, [r, , fw]] = shells;
    for (const x of [-BARREL_X, BARREL_X]) {
      // The shells drawn FLAK_SCALE bigger, measured back in the blockout's metres.
      const a = shrunk(foot.map((v, i) => v + r[i] * x * FLAK_SCALE[0]) as Vec3);
      const b = shrunk(a.map((v, i) => v * FLAK_SCALE[i] + fw[i] * 0.066 * FLAK_SCALE[2]) as Vec3);
      if (toSegment(o, a, b) < 0.0102 - SINK) {
        return 'shell';
      }
    }
  }
  return '';
};

/** The fore-end's section (flak/barrels.ts foreEnd()): its middle's height in the gun's space, half width and height, and its length along -z. */
const FORE = { y: 0.03765 - 0.025, a: 0.025, b: 0.01515, z0: -0.146, z1: -0.3 };
const RIM = Array.from({ length: 720 }, (_, k) => {
  const [c, s] = [Math.cos((k * Math.PI) / 360), Math.sin((k * Math.PI) / 360)];
  return [FORE.a * Math.sign(c) * Math.abs(c) ** 0.8, FORE.b * Math.sign(s) * Math.abs(s) ** 0.8];
});
/** Signed distance (metres, below zero inside) from `x`, `y` (about the fore-end's middle) to its section, a squircle (rev()'s e 0.8). */
const toFore = (x: number, y: number) => {
  const d = Math.min(...RIM.map(([px, py]) => Math.hypot(x - px, y - py)));
  return Math.abs(x / FORE.a) ** 2.5 + Math.abs(y / FORE.b) ** 2.5 < 1 ? -d : d;
};
/** Distance from `g` (the gun's space, shut) to the nearer barrel's steel, below zero inside. */
const toBarrel = (g: Vec3, side: number) =>
  Math.hypot(g[0] - side * BARREL_X, g[1] - (BARREL_Z - 0.025)) - BARREL_R;

describe('the left hand on the flak shotgun held, first person', () => {
  it('lies on its fore-end, the palm under it, the fingers and thumb up its sides (the user, 2026-12-01: a gap)', () => {
    const body = createBody();
    const p = me();
    for (let i = 0; i < 40; i++) {
      body.update(p, DT, 0, 16 / 9);
    }
    // Held still, then through a shot's kick and its fall back.
    for (const kick of [0, 0, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0]) {
      body.update(p, DT, kick, 16 / 9);
      body.aim([0, 0, 5]);
      const pieces: Pieces = [];
      body.draw([], EYE, 0, 0, 0, [0.8, 0.2, 0.1], pieces);
      const gun = pieces.find(d => d.m === mesh('gun 4 2', () => {}))!;
      const ax = axes(gun.q, 4);
      // Over the fore-end's length, the nearest of the hand under it, up its right side (on the
      // walnut or the right barrel's flank) and up its left, and the deepest into either.
      let [under, right, left, deep] = [1, 1, 1, 0];
      for (let v = 0; v < drawn.length; v += STRIDE) {
        const d = sub([drawn[v], drawn[v + 1], drawn[v + 2]], gun.t);
        const g = shrunk(
          [dot(d, ax[0]), dot(d, ax[1]), -dot(d, ax[2])].map(c => c / gun.k) as Vec3,
        );
        if (g[2] > FORE.z0 || g[2] < FORE.z1) {
          continue;
        }
        const y = g[1] - FORE.y;
        const wood = toFore(g[0], y);
        const steel = Math.min(toBarrel(g, -1), toBarrel(g, 1));
        deep = Math.min(deep, wood, steel);
        if (Math.abs(g[0]) < 0.015 && y < 0) {
          under = Math.min(under, wood);
        } else if (Math.abs(g[0]) >= 0.015 && y > -0.01 && y < 0.04) {
          const near = Math.min(wood, steel);
          if (g[0] > 0) {
            right = Math.min(right, near);
          } else {
            left = Math.min(left, near);
          }
        }
      }
      // In touch (3 mm), and no deeper into the wood or the steel than a glove's skin.
      expect({ kick, under: under < 0.003, right: right < 0.003, left: left < 0.003 }).toEqual({
        kick,
        under: true,
        right: true,
        left: true,
      });
      expect(deep).toBeGreaterThan(-SINK);
    }
  });
});

describe('the hands on the flak shotgun through a reload, first person', () => {
  it('never go into its barrels, its action or its shells (the user, 2026-12-01)', () => {
    const body = createBody();
    const p = me();
    for (let i = 0; i < 40; i++) {
      body.update(p, DT, 0, 16 / 9);
    }
    const hits: string[] = [];
    // Every frame of the reload, from the break open to the snap shut and back.
    for (let t = FLAK_RELOAD; t >= 0; t--) {
      const q = { ...p, shells: t ? 0 : 2, reload: t };
      body.update(q, DT, 0, 16 / 9);
      body.aim([0, 0, 5]);
      const pieces: Pieces = [];
      body.draw([], EYE, 0, 0, 0, [0.8, 0.2, 0.1], pieces);
      // The gun's body is the store's piece made for the hand: its grip and turn.
      const made = mesh('gun 4 2', () => {});
      const gun = pieces.find(d => d.m === made);
      expect(gun).toBeDefined();
      const ax = axes(gun!.q, 4);
      const at = gun!.t;
      const sp = t ? 1 - t / FLAK_RELOAD : -1;
      const angle = opening(sp);
      for (let v = 0; v < drawn.length; v += STRIDE) {
        const d = sub([drawn[v], drawn[v + 1], drawn[v + 2]], at);
        const g: Vec3 = [dot(d, ax[0]), dot(d, ax[1]), -dot(d, ax[2])].map(c => c / gun!.k) as Vec3;
        // Not the shells nor the clip: the fist holds them (the user, 2026-12-02).
        const what = inside(g, angle);
        if (what) {
          hits.push(`${what} at reload ${sp.toFixed(2)}`);
        }
      }
    }
    expect([...new Set(hits)]).toEqual([]);
  });
});

/** The shells' rims' radius (blockout metres): the breech face is recessed that wide round each chamber, where the clip lies. */
const RIM_R = 0.0112;

describe('the clip on the flak shotgun shells, in the gun', () => {
  it('never goes into its barrels nor its action, chambered, open or shut (the user, 2026-12-02)', () => {
    // The clip's vertices in the shells' space, as drawn (FLAK_SCALE bigger).
    const clip = flakClip();
    grow(clip);
    const hits: string[] = [];
    // Each frame the shells are in the gun: the spent ones until they are kicked out, the new ones
    // from BROUGHT, through the snap shut, to the reload's end.
    for (let t = FLAK_RELOAD; t > 0; t--) {
      const sp = 1 - t / FLAK_RELOAD;
      if (sp >= RELEASE && sp < BROUGHT) {
        continue;
      }
      const angle = opening(sp);
      const [foot, [r, u, f]] = shellFrame(
        [0, 0, 0],
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, -1],
        ],
        sp,
      );
      for (let v = 0; v < clip.length; v += STRIDE) {
        const [x, y, z] = [clip[v], clip[v + 1], clip[v + 2]];
        const g = [0, 1, 2].map(i => foot[i] + r[i] * x + u[i] * y - f[i] * z) as Vec3;
        // The barrels shut again (the inverse of hinged()), in the blockout's metres.
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const [gy, gz] = [g[1] - FLAK_HINGE[1], g[2] - FLAK_HINGE[2]];
        const shut = shrunk([
          g[0],
          gy * c - gz * s + FLAK_HINGE[1],
          gy * s + gz * c + FLAK_HINGE[2],
        ]);
        // Along the bores from the breech face (Blender y), and out of each bore's axis.
        const along = -shut[2] - 0.13;
        for (const bx of [-BARREL_X, BARREL_X]) {
          const out = Math.hypot(shut[0] - bx, shut[1] + 0.025 - BARREL_Z);
          // The steel: a tube from the face forward, but for the rim's recess at the face.
          if (along > SINK && along < BARREL_END && out > RIM_R && out < BARREL_R - SINK) {
            hits.push(`barrel at reload ${sp.toFixed(2)}`);
          }
        }
        if (inAction(shrunk(g))) {
          hits.push(`action at reload ${sp.toFixed(2)}`);
        }
      }
    }
    expect([...new Set(hits)]).toEqual([]);
  });
});
