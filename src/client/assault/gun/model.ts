// The bunkers' laser machine gun (issue #963): the vertices of its parts in the gun's frame (data.ts),
// built once per level of detail. The mount (a socket on two bolted plates, over the sill and down
// the inner face; in a nest, the socket on a tripod instead) keeps the seat's
// yaw; the yoke turns with the aim's yaw; the cradle (the receiver,
// the twin barrels in their finned jackets, the shield's two cheeks either side of them, the spade
// grips and their trigger bar) with its yaw and pitch. The emitters at the muzzles and
// the vents between the fins are lists apart, which glow with the heat (gunpost.ts).
import { GUN_UP } from '../../../shared/assault/data';
import { DETAIL, basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { lathe, ring, rod } from '../../shape/lathe';
import { disc } from '../../shape/solid';
import { section, skin, tube } from '../../shape/sweep';
import { flat, slab } from '../barge/kit';
import {
  BANDS,
  BAND_W,
  BARRELS,
  BARREL_R,
  BARREL_SIDES,
  BRACKET,
  BRIGHT,
  CHEEK,
  CROWN,
  DARK,
  EMBER,
  EMITTER,
  GRIP,
  JACKET,
  METAL,
  MUZZLE,
  OLIVE,
  RECEIVER,
  RUBBER,
  SHIELD,
  SHIELD_ARMS,
  SILL,
  SOCKET,
  STAND,
  TRIGGER,
  YOKE,
} from './data';

const X: Vec3 = [1, 0, 0];
const UP: Vec3 = [0, 1, 0];
/** Lathe axes: along +y (upright), along +x (across), along -z (ahead, the default). */
const UPRIGHT = basis(0, Math.PI / 2);
const ACROSS = basis(-Math.PI / 2, 0);

export interface GunModel {
  mount: number[];
  stand: number[];
  yoke: number[];
  cradle: number[];
  /** The barrels' crowns, which redden with the heat (gun/redden.ts). */
  muzzles: number[];
  emitters: number[];
  vents: number[];
}

/** The level small rods are turned at: a capsule's round ends cost the most at the top level. */
const small = (lod: Lod): Lod => (lod > 1 ? 1 : lod);

/** A bolt's head: a short boss along `axes`' ahead. */
const boss = (o: number[], at: Vec3, axes: [Vec3, Vec3, Vec3]) =>
  lathe(
    o,
    [
      [0, 0],
      [BRACKET.bolt, 0],
      [BRACKET.bolt, 0.008],
      [BRACKET.bolt * 0.7, 0.012],
      [0, 0.012],
    ],
    0,
    at,
    BRIGHT,
    -1,
    axes,
    1,
    0,
  );

/** A bolt's head on a plate facing `n`: up, or back into the room. */
const bolt = (o: number[], at: Vec3, n: Vec3) =>
  boss(o, at, n[1] > 0.5 ? UPRIGHT : basis(Math.PI, 0));

/** The socket on its two plates, bolted to the sill and the wall under it. */
const mount = (o: number[], lod: Lod) => {
  const { top, wall, half, thick, bolts } = BRACKET;
  const steel = flat(DARK);
  // Over the sill, back over its inner edge; and down the inner face (z = 0, the room behind).
  slab(o, [0, SILL + thick / 2, top[0]], [0, SILL + thick / 2, top[1]], X, half, thick / 2, steel);
  slab(
    o,
    [0, SILL + thick, thick / 2 + 0.002],
    [0, wall, thick / 2 + 0.002],
    X,
    half,
    thick / 2,
    steel,
  );
  // A gusset in the corner, under the socket.
  slab(o, [0, SILL - 0.01, 0.035], [0, SILL - 0.16, 0.035], X, 0.012, 0.03, steel, 8);
  lathe(o, SOCKET, lod, [0, SILL + thick, 0], METAL, -1, UPRIGHT, 1, lod);
  if (lod > 0) {
    for (const sx of [-1, 1]) {
      for (const k of [0, 1]) {
        bolt(o, [sx * bolts[0], SILL + thick, top[0] + 0.07 + k * 0.13], UP);
        bolt(o, [sx * bolts[0], SILL - bolts[0] - k * bolts[1] * 0.8, thick + 0.002], [0, 0, 1]);
      }
    }
  }
};

/** The socket on a tripod, its feet on the ground: an open nest's. */
const stand = (o: number[], lod: Lod) => {
  const { hub, deep, reach, sunk, turns, leg, pad } = STAND;
  const top = SILL + BRACKET.thick;
  lathe(o, SOCKET, lod, [0, top, 0], METAL, -1, UPRIGHT, 1, lod);
  const drum: [number, number][] = [
    [0, 0],
    [hub * 0.7, 0],
    [hub, 0.02],
    [hub, deep],
    [0, deep],
  ];
  lathe(o, drum, lod, [0, top - deep, 0], DARK, -1, UPRIGHT);
  for (const a of turns) {
    const [x, z] = [Math.sin(a), -Math.cos(a)];
    const foot: Vec3 = [x * reach, -GUN_UP - sunk, z * reach];
    rod(o, small(lod), [x * hub * 0.6, top - deep / 2, z * hub * 0.6], foot, UP, leg, METAL);
    const sole: [number, number][] = [
      [0, 0],
      [pad, 0],
      [pad, sunk + 0.012],
      [pad * 0.6, sunk + 0.03],
      [0, sunk + 0.03],
    ];
    lathe(o, sole, small(lod), foot, DARK, -1, UPRIGHT);
  }
};

/** The pintle out of the socket and the U of the yoke, up to the trunnions' caps. */
const yoke = (o: number[], lod: Lod) => {
  const { cheek, low, sec, pin } = YOKE;
  const foot = SILL + 0.03 + SOCKET[SOCKET.length - 1][1];
  rod(o, small(lod), [0, foot - 0.04, 0], [0, low + 0.01, 0], X, 0.034, METAL);
  // The U: down each cheek, round its bottom, a smooth tube of rounded section.
  const path: Vec3[] = [];
  const n = 4 + 2 * lod;
  path.push([-cheek, 0, 0], [-cheek, low + cheek * 0.5, 0]);
  for (let i = 1; i < n; i++) {
    const a = Math.PI * (1 - i / n);
    path.push([cheek * Math.cos(a), low + cheek * 0.5 - cheek * 0.5 * Math.sin(a), 0]);
  }
  path.push([cheek, low + cheek * 0.5, 0], [cheek, 0, 0]);
  tube(
    o,
    path,
    () => sec,
    6 + 2 * lod,
    () => METAL,
    [0, 0, 1],
  );
  // The trunnions' bosses, outside each cheek.
  for (const s of [-1, 1]) {
    lathe(
      o,
      [
        [0, 0],
        [pin * 1.6, 0],
        [pin * 1.7, 0.012],
        [pin * 1.2, 0.03],
        [0, 0.03],
      ],
      lod,
      [s * (cheek + sec[1] * 0.6), 0, 0],
      DARK,
      -1,
      s > 0 ? ACROSS : basis(Math.PI / 2, 0),
    );
  }
};

/** The receiver: rounded sections, bevelled at both ends; its top cover and the trunnion pin. */
const receiver = (o: number[], lod: Lod) => {
  const { back, front, half, high, y, e } = RECEIVER;
  const n = 12 + 4 * lod;
  const at = (z: number, k: number, up = 0) =>
    section([0, y + up, z], X, UP, half * k, high * k, n, e);
  skin(
    o,
    [
      [[0, y, back]],
      at(back, 0.82),
      at(back - 0.018, 1),
      at(front + 0.03, 1),
      at(front + 0.008, 0.9),
      at(front, 0.62),
      [[0, y, front]],
    ],
    flat(METAL),
  );
  // The top cover, a crowned lid over the back two-thirds; its hinge at the front.
  slab(
    o,
    [0, y + high + 0.004, back - 0.03],
    [0, y + high + 0.004, -0.165],
    X,
    half - 0.018,
    RECEIVER.crown / 2 + 0.004,
    flat(OLIVE),
    n,
    0.35,
  );
  rod(
    o,
    lod,
    [-half * 0.7, y + high + 0.004, -0.17],
    [half * 0.7, y + high + 0.004, -0.17],
    UP,
    0.011,
    DARK,
  );
  // The trunnion pin through the cheeks.
  rod(o, small(lod), [-YOKE.cheek - 0.02, 0, 0], [YOKE.cheek + 0.02, 0, 0], UP, YOKE.pin, DARK);
};

/** One barrel: its tube, its finned jacket and the vents between the fins, its crown and emitter. */
const barrel = (
  o: number[],
  muzzles: number[],
  glow: number[],
  vents: number[],
  at: Vec3,
  lod: Lod,
) => {
  const [x, y] = at;
  const { from, to, fins, outer, core, land } = JACKET;
  // One count for them all: the vents lie in the grooves' floors.
  const more = BARREL_SIDES[lod] - DETAIL[lod][0];
  // The tube stops in the jacket: past it, it stuck out ahead of a muzzle driven back (shake.ts).
  const inner = to + RECEIVER.front;
  lathe(
    o,
    [
      [0, 0],
      [BARREL_R, 0],
      [BARREL_R, inner],
      [0, inner],
    ],
    lod,
    [x, y, RECEIVER.front + 0.01],
    DARK,
    -1,
    basis(0, 0),
    1,
    more,
  );
  // The jacket: lands and grooves, as one turned profile.
  const span = to - from;
  const pitch = span / fins;
  const profile: [number, number][] = [
    [BARREL_R, 0],
    [outer * 0.8, 0],
    [outer, 0.012],
  ];
  for (let i = 0; i < fins; i++) {
    const s = i * pitch;
    if (i) {
      profile.push([core, s], [outer, s + 0.002]);
    }
    if (lod > 0) {
      profile.push([outer, s + pitch * land], [core, s + pitch * land + 0.002]);
    }
  }
  profile.push([outer, span - 0.012], [outer * 0.8, span], [BARREL_R, span]);
  lathe(
    o,
    lod > 0 ? profile : [profile[0], profile[1], profile[2], ...profile.slice(-3)],
    lod,
    [x, y, -from],
    METAL,
    -1,
    basis(0, 0),
    1,
    more,
  );
  // The vents: a glowing band in the floor of each groove, a hair over it.
  if (lod > 0) {
    for (let i = 0; i < fins - 1; i++) {
      const s = i * pitch + pitch * land + 0.003;
      lathe(
        vents,
        [
          [core + 0.001, 0],
          [core + 0.001, pitch * (1 - land) - 0.004],
        ],
        lod,
        [x, y, -from - s],
        EMBER,
        -1,
        basis(0, 0),
        1,
        more,
      );
    }
  }
  lathe(
    muzzles,
    CROWN,
    lod,
    [x, y, -(MUZZLE - CROWN[CROWN.length - 1][1])],
    METAL,
    -1,
    basis(0, 0),
    1,
    more,
  );
  // The emitter: a lens in the crown's mouth and a ring round it.
  const tip: Vec3 = [x, y, -MUZZLE - 0.001];
  disc(glow, tip, [0, 0, -1], X, EMITTER.r, BARREL_SIDES[lod], EMBER);
  ring(glow, EMITTER.ring[0], EMITTER.ring[1], lod, [x, y, -MUZZLE + 0.004], basis(0, 0), EMBER);
};

/** The bands that tie the barrels: a rounded bar across both, round their jackets. */
const bands = (o: number[]) => {
  const [l, r] = BARRELS;
  for (const z of BANDS) {
    slab(
      o,
      [l[0] - 0.05, l[1], -z],
      [r[0] + 0.05, r[1], -z],
      UP,
      0.026,
      BAND_W / 2,
      flat(DARK),
      10,
      0.4,
    );
  }
};

/** A curved piece of the shield from angle `a0` to `a1` (radians round its axis), `y0` to `y1` there. */
const plate = (
  o: number[],
  a0: number,
  a1: number,
  y0: (a: number) => number,
  y1: (a: number) => number,
  lod: Lod,
) => {
  const { centre, r, thick, bevel } = SHIELD;
  const steps = Math.max(2, Math.round(((a1 - a0) / 0.09) * (lod + 1) * 0.35));
  const at = (a: number, k: number) => {
    const [lo, hi] = [y0(a), y1(a)];
    const n: Vec3 = [Math.sin(a), 0, -Math.cos(a)];
    // Up, then out: up × out runs back along the arc's march, the skin's outward way.
    return section(
      [r * Math.sin(a), (lo + hi) / 2, centre - r * Math.cos(a)],
      UP,
      n,
      ((hi - lo) / 2) * k - (1 - k) * bevel,
      (thick / 2) * (k < 1 ? 0.6 : 1),
      10,
      0.22,
    );
  };
  const d = bevel / r;
  const rings: Vec3[][] = [at(a0, 0.92)];
  for (let i = 0; i <= steps; i++) {
    rings.push(at(a0 + d + ((a1 - a0 - 2 * d) * i) / steps, 1));
  }
  rings.push(at(a1, 0.92));
  const cap = (a: number): Vec3[] => [
    [r * Math.sin(a), (y0(a) + y1(a)) / 2, centre - r * Math.cos(a)],
  ];
  skin(o, [cap(a0), ...rings, cap(a1)], flat(OLIVE));
};

/** The shield's two cheeks, their rims, ribs and bolts, and their arms off the cradle (SHIELD). */
const shield = (o: number[], lod: Lod) => {
  const { inner, outer, low, top, cut, centre, r, thick } = SHIELD;
  const { rim, ribs, rib, bolt: inset } = CHEEK;
  /** How far a corner is cut at `a`: none over the inner half, then rounded down to all of it. */
  const corner = (a: number) => {
    const k = Math.max(0, (2 * (Math.abs(a) - inner)) / (outer - inner) - 1);
    return 1 - Math.sqrt(1 - Math.min(1, k * k) * 0.98);
  };
  const y0 = (a: number) => low + cut[1] * corner(a);
  const y1 = (a: number) => top - cut[0] * corner(a);
  /** The point of the cheeks' back at `a` and `y`, `off` toward the gunner. */
  const back = (a: number, y: number, off = 0): Vec3 => {
    const k = r - thick / 2 - off;
    return [k * Math.sin(a), y, centre - k * Math.cos(a)];
  };
  for (const s of [-1, 1]) {
    plate(o, s < 0 ? -outer : inner, s < 0 ? -inner : outer, y0, y1, lod);
    const edge = s * (inner + rim / r);
    rod(o, small(lod), back(edge, low + 0.02), back(edge, top - 0.02), X, rim, DARK);
    for (const y of lod > 0 ? ribs : []) {
      const n = 4 + 2 * lod;
      // Out of the rim, so no end shows from the eye.
      const [a0, a1] = [inner + rim / r, outer - inset * 0.6];
      const path = Array.from({ length: n + 1 }, (_, i) =>
        back(s * (a0 + ((a1 - a0) * i) / n), y, 0.004),
      );
      tube(
        o,
        path,
        () => [rib, 0.008],
        8,
        () => DARK,
        UP,
      );
      for (const a of [inner + inset, outer - inset]) {
        const at = s * a;
        boss(o, back(at, y, -thick), basis(-at, 0));
      }
    }
    for (const [a, b] of SHIELD_ARMS) {
      rod(o, small(lod), [s * a[0], a[1], a[2]], [s * b[0], b[1], b[2]], UP, [0.018, 0.012], DARK);
    }
  }
};

/** The spade grips: each handle upright on two curved arms off the receiver's back; the trigger bar. */
const grips = (o: number[], lod: Lod) => {
  const { x, z, low, high, r, ribs } = GRIP;
  const { back, half, y } = RECEIVER;
  const sides = 6 + 2 * lod;
  const metal = () => DARK;
  for (const s of [-1, 1]) {
    for (const [from, to] of [
      [y + 0.035, high + 0.012],
      [y - 0.04, low - 0.012],
    ]) {
      tube(
        o,
        [
          [s * half * 0.55, from, back - 0.02],
          [s * half * 0.9, from + (to - from) * 0.3, back + 0.03],
          [s * (x - 0.03), to, z - 0.01],
          [s * x, to, z],
        ],
        () => [0.012, 0.016],
        sides,
        metal,
        [0, 1, 0],
      );
    }
    // The handle, ribbed rubber between two caps.
    const length = high - low;
    const profile: [number, number][] = [
      [0, 0],
      [r * 1.1, 0],
      [r * 1.1, 0.012],
    ];
    for (let i = 0; i < ribs && lod > 0; i++) {
      const t = 0.014 + ((length - 0.028) * (i + 0.5)) / ribs;
      profile.push([r, t - 0.008], [r * 1.12, t], [r, t + 0.008]);
    }
    profile.push([r * 1.1, length - 0.012], [r * 1.1, length], [0, length]);
    lathe(o, profile, small(lod), [s * x, low, z], RUBBER, -1, UPRIGHT, 1, 1);
    rod(o, small(lod), [s * x, high, z], [s * x, high + 0.016, z], X, r * 1.05, DARK);
  }
  // The trigger bar under the thumbs, on two lugs.
  rod(
    o,
    lod,
    [-x + 0.025, TRIGGER.y, TRIGGER.z],
    [x - 0.025, TRIGGER.y, TRIGGER.z],
    UP,
    TRIGGER.r,
    BRIGHT,
  );
  for (const s of [-1, 1]) {
    rod(
      o,
      lod,
      [s * (x - 0.025), TRIGGER.y, TRIGGER.z],
      [s * (x - 0.012), high + 0.005, z],
      UP,
      0.008,
      DARK,
    );
  }
};

/** The gun's parts at level `lod` (2 near, 0 far). */
export const gunModel = (lod: Lod = 2): GunModel => {
  const m: GunModel = {
    mount: [],
    stand: [],
    yoke: [],
    cradle: [],
    muzzles: [],
    emitters: [],
    vents: [],
  };
  mount(m.mount, lod);
  stand(m.stand, lod);
  yoke(m.yoke, lod);
  receiver(m.cradle, lod);
  for (const at of BARRELS) {
    barrel(m.cradle, m.muzzles, m.emitters, m.vents, at, lod);
  }
  bands(m.cradle);
  shield(m.cradle, lod);
  grips(m.cradle, lod);
  return m;
};
