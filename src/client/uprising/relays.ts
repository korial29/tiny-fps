// An uprising's relays and its leader's gate, drawn each frame from the match's weak spots (Predictor.weak(),
// CtfScene.weak), for the map draws neither: a relay, a steel box with a mast whose red light is out once it
// is broken; the gate, a slab that goes down into the ground. Nothing is allocated from one frame to the next.
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Weak } from '../../shared/infiltration/types';
import { RELAYS } from '../../shared/uprising/data';
import type { Relay, RevoltDef } from '../../shared/uprising/types';
import type { WorldDef } from '../../shared/world';
import { createBurst } from '../fort/weak/burst';
import { BURST } from '../fort/weak/data';
import type { WeakDraw } from '../render/scene';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Draw } from '../render/store';
import { lampBox, rod, slab } from '../yard/kit';
import type { Ink } from '../yard/kit';
import { BULB, CHIPS, DARK, MAST, RED, SINK, STUB } from './data';

/** The box's body: dark vents. Steel under a street lamp shines as white as stone. */
const CASE = TEX.GRATE;
const steel = (out: number[], light = 1, tex: number = TEX.STEEL): Ink => ({ out, tex, w: light });
const middle = ({ min, max }: Weak): Vec3 => [0, 1, 2].map(i => (min[i] + max[i]) / 2) as Vec3;

/** The mast and its light, lit or out. */
const mast = (out: number[], foot: number, top: Vec3, lit: boolean) => {
  // Upright under its light: the box stands at its foot; the map's own there is solid and not drawn (Brush.ghost).
  rod(steel(out, 0.8), [top[0], foot, top[2]], top, MAST.foot, 6, MAST.top);
  const min = top.map(v => v - BULB) as Vec3;
  const max = top.map(v => v + BULB) as Vec3;
  if (lit) {
    lampBox(out, min, max, RED);
  } else {
    slab(steel(out, DARK), min, max, 0.05);
  }
};

/** The box standing: two plinths, its body, a door's ribs on both faces. */
const standing = (out: number[], r: Relay) => {
  const { min, max } = r.box;
  const h = max[1] - min[1];
  slab(steel(out, 0.7), [min[0], min[1], min[2]], [max[0], min[1] + 0.14 * h, max[2]], 0.04);
  slab(
    steel(out, 1.1, CASE),
    [min[0] + 0.06, min[1] + 0.14 * h, min[2] + 0.06],
    [max[0] - 0.06, max[1] - 0.06, max[2] - 0.06],
    0.06,
  );
  slab(steel(out, 0.7), [min[0], max[1] - 0.1, min[2]], max, 0.04);
  for (let k = 1; k <= 4; k++) {
    const y = min[1] + h * (0.2 + 0.14 * k);
    slab(
      steel(out, 0.5),
      [min[0] + 0.2, y, min[2] + 0.02],
      [max[0] - 0.2, y + 0.05 * h, max[2] - 0.02],
      0.02,
    );
  }
  // Its own lamps, a row on each of its four sides, out with the mast's.
  const [x, , z] = middle(r.box);
  const y = min[1] + 0.84 * h;
  for (const d of [-0.22, 0, 0.22]) {
    for (const [a, b] of [
      [
        [x + d - 0.05, y, min[2] + 0.02],
        [x + d + 0.05, y + 0.1, max[2] - 0.02],
      ],
      [
        [min[0] + 0.02, y, z + d - 0.05],
        [max[0] - 0.02, y + 0.1, z + d + 0.05],
      ],
    ] as [Vec3, Vec3][]) {
      lampBox(out, a, b, RED);
    }
  }
  mast(out, min[1], r.mast, true);
};

/** What is left of it: a torn stub, its light out. */
const broken = (out: number[], r: Relay) => {
  const { min, max } = r.box;
  const y = min[1] + STUB * (max[1] - min[1]);
  const [x, , z] = middle(r.box);
  slab(steel(out, 0.45), min, [max[0], min[1] + 0.2 * (y - min[1]), max[2]], 0.04);
  slab(steel(out, 0.35, CASE), [min[0] + 0.08, min[1], min[2] + 0.08], [x, y, max[2] - 0.08], 0.1);
  slab(
    steel(out, 0.3, CASE),
    [x, min[1], min[2] + 0.08],
    [max[0] - 0.08, y * 0.6 + min[1] * 0.4, z + 0.1],
    0.1,
  );
  mast(out, min[1], r.mast, false);
};

/** The gate: a slab of metal, ribs across its two faces. */
const gate = (out: number[], { min, max }: Weak) => {
  slab(steel(out, 0.9, TEX.METAL), min, max, 0.03);
  // Its thin side is the way through it.
  const thin = max[0] - min[0] < max[2] - min[2] ? 0 : 2;
  for (let k = 0; k < 4; k++) {
    const y = min[1] + ((k + 0.5) / 4) * (max[1] - min[1]);
    const [a, b] = [[...min], [...max]] as [Vec3, Vec3];
    [a[1], b[1]] = [y - 0.09, y + 0.09];
    a[thin] -= 0.06;
    b[thin] += 0.06;
    slab(steel(out, 0.6), a, b, 0.03);
  }
};

const piece = (key: string, make: (out: number[]) => void, t: Vec3 = ORIGIN): Draw => ({
  m: mesh(`uprising:${key}`, out => {
    // Into an array of its own, copied: the kit's loops never see the frame's vertices.
    const v: number[] = [];
    make(v);
    for (const n of v) {
      out.push(n);
    }
  }),
  q: ID,
  t,
  k: 1,
});

/** What draws `masts` alone, lit (WorldDef.masts): the city where no uprising is played. */
export const createMasts = (masts: NonNullable<WorldDef['masts']>): WeakDraw => {
  const all = masts.map(({ foot, top }) =>
    piece(`mast ${top.join()}`, out => mast(out, foot, top, true)),
  );
  return {
    pieces: pieces => {
      for (const m of all) {
        pieces.push(m);
      }
    },
    glow: () => {},
  };
};

/** What draws the relays and the gate of `def`, whose weak spots are in that order (weak/state.ts). */
export const createRelays = (def: RevoltDef): WeakDraw => {
  const all = def.relays.map((r, k) => ({
    mid: middle(r.box),
    floor: r.box.min[1],
    half: (r.box.max[1] - r.box.min[1]) / 2,
    shut: piece(`relay ${k} ${r.mast.join()}`, out => standing(out, r)),
    open: piece(`relay ${k} ${r.mast.join()} broken`, out => broken(out, r)),
    /** Whether it was broken the frame before; unknown at first. */
    was: undefined as boolean | undefined,
  }));
  const sunk: Vec3 = [0, 0, 0];
  const door = piece(`gate ${def.gate.min.join()}`, out => gate(out, def.gate), sunk);
  const high = def.gate.max[1] - def.gate.min[1];
  /** When the gate was seen to open: undefined while shut, long ago for who joins after. */
  let since: number | undefined;
  let shut = false;
  const burst = createBurst();
  return {
    pieces: (pieces, scene, _eye, now) => {
      for (let k = 0; k < all.length; k++) {
        const s = all[k];
        const open = !!scene?.spots[k]?.open;
        if (open && s.was === false) {
          burst.add('relay', CHIPS, s.mid[0], s.mid[1], s.mid[2], s.half, 1, s.floor, now);
        }
        s.was = scene ? open : undefined;
        pieces.push(open ? s.open : s.shut);
      }
      if (scene?.spots[RELAYS]?.open) {
        since ??= shut ? now : -Infinity;
      } else {
        since = undefined;
        shut = !!scene;
      }
      const down = since === undefined ? 0 : Math.min(1, (now - since) / SINK);
      sunk[1] = -high * down;
      if (down < 1) {
        pieces.push(door);
      }
      // The host's word of each blow: chips where it fell; the break's are thrown above, by the page's own world.
      if (scene?.told.length) {
        for (const { k, kind, at, open } of scene.told) {
          const s = all[k];
          if (s && !open) {
            burst.add(kind, BURST.blow, at[0], at[1], at[2], 0.12, 1, s.floor, now);
          }
        }
        scene.told.length = 0;
      }
    },
    glow: (out, now) => burst.draw(out, now),
  };
};
