// The things lying on the roofs: a gun rack (a yellow stand with a gun turning over
// it), the health packs (a white box with a glowing green cross, bobbing) and the armour. Pure functions of the
// place and the clock, in the renderer's vertex format. Lit and shadowed, but the glow parts.
import { RACK_R } from '../../shared/constants/guns';
import { GLOW, glow, ring, tri } from '../flag/flag';
import { GILT, GLOSS, STRIDE, basis, dim, place, segment, solid } from '../mesh';
import type { Vec3 } from '../mesh';
import { room } from '../verts';
import type { Out } from '../verts';
import { mesh } from './store';
import type { Pieces } from './store';
import { kit as models } from '../classes/kit';
import { arms } from '../weapons/kit';

/**
 * The packs of `all` whose bit is set in `mask`, if any: the ones that are there to take. The bits
 * count from `from`: the ammo packs come after the health packs.
 */
export const packsOf = (all: readonly Vec3[] = [], mask = 0, from = 0): Vec3[] =>
  all.filter((_, n) => Math.floor(mask / 2 ** (from + n)) % 2 === 1);

/**
 * Which weapons a player's racks show: the standard ones (marine, astronaut), the Hunter's own (his
 * pistol, harpoon, shoulder cannon and disc on the gun, blade, rail gun and rifle points), the
 * ninja's (his shuriken, yumi, kusarigama and bombs on the same points, the user, 2026-11-30, his
 * crossbow on the rocket launcher's), or none
 * for a class that takes nothing from them (the xeno). The flak shotgun's rack is shown to
 * the standard set ('gear': the marine's kit, the astronaut's too), and to the Hunter with his wrist
 * laser on it.
 */
export type RackSet = 'gear' | 'hunter' | 'ninja' | 'none';

/** The rack set of a class: by its kit's `hunter`, `ninja` and `gear`. */
export const rackSetOf = (kit: { gear: boolean; hunter?: boolean; ninja?: boolean }): RackSet =>
  kit.hunter ? 'hunter' : kit.ninja ? 'ninja' : kit.gear ? 'gear' : 'none';

/**
 * `v` (vertices in the renderer's format) moved so its box is centred on the origin and scaled so
 * its longest side is `length` metres: the Hunter's pieces come in his model's frame and size.
 */
const fit = (v: readonly number[], length: number): number[] => {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], v[i + k]);
      hi[k] = Math.max(hi[k], v[i + k]);
    }
  }
  const s = length / Math.max(...hi.map((h, k) => h - lo[k]), 1e-6);
  const out = v.slice();
  for (let i = 0; i < out.length; i += STRIDE) {
    for (let k = 0; k < 3; k++) {
      out[i + k] = (v[i + k] - (lo[k] + hi[k]) / 2) * s;
    }
  }
  return out;
};

/**
 * The Hunter's weapon over a rack of `kind`, centred, at its size on the rack (scale 1): his
 * pistol (the gun in his bronze), the harpoon, the shoulder cannon, the disc and the wrist laser.
 */
const hunterWeapon = (kind: number): number[] =>
  (hunterBuilt[kind] ??=
    kind == 0
      ? fit(arms.hunterGun(1), 0.42)
      : kind == 1
        ? fit(models.hunter.hunterHarpoon(0), 0.8)
        : kind == 2
          ? fit(models.hunter.hunter(0)['Shoulder laser'], 0.6)
          : kind == 3
            ? fit(models.hunter.discVertices(0), 0.45)
            : fit(upright(models.hunter.repeaterWhole(1)), 0.5));
const hunterBuilt: number[][] = [];

/**
 * The ninja's weapon over a rack of `kind`, centred: the shuriken standing on its edge, the yumi
 * laid level, the kusarigama's sickle standing, the bomb and the crossbow (4, on the rocket
 * launcher's rack, the user, 2026-12-31), each at a size that reads from the roof.
 */
const ninjaWeapon = (kind: number): number[] =>
  (ninjaBuilt[kind] ??=
    kind == 0
      ? fit(upright(models.ninja.shuriken(1)), 0.36)
      : kind == 1
        ? fit(level(models.ninja.yumi(1)), 1.1)
        : kind == 2
          ? fit(hung(), 0.6)
          : kind == 3
            ? fit(models.ninja.bomb(2), 0.36)
            : fit(models.ninja.crossbowWhole(1), 0.9));
const ninjaBuilt: number[][] = [];

/**
 * The kusarigama over its rack: the sickle standing, its blade out to the side, and its chain hung from
 * the head, off the blade's plane: seen edge on, as it turns, it is still no stick.
 */
const hung = (): number[] => {
  const out = fit(upright(models.ninja.sickle(1)), 0.5);
  const end: Vec3 = [-0.06, -0.06, 0.1];
  models.ninja.chain(out, [-0.1, 0.22, 0.015], end, 0.02, 1);
  models.ninja.plumb(out, end, [0, -1, 0], 1);
  return turned(out, 2, 0);
};

/** Vertices turned a quarter about x: what lay flat stands on its edge, facing forward. */
const upright = (v: readonly number[]): number[] => turned(v, 1, 2);
/** Vertices turned a quarter about z: what stood up lies level, along x. */
const level = (v: readonly number[]): number[] => turned(v, 0, 1);
/** `v` turned a quarter from axis `a` to axis `b` (positions and normals). */
const turned = (v: readonly number[], a: number, b: number): number[] => {
  const out = v.slice();
  for (let i = 0; i < out.length; i += STRIDE) {
    for (const o of [0, 3]) {
      [out[i + o + a], out[i + o + b]] = [-v[i + o + b], v[i + o + a]];
    }
  }
  return out;
};

/** The rocket launcher over its rack, centred, at its size there. */
const rocketRack = () => (rocketBuilt ??= fit(arms.launcherWhole(1), 0.9));
let rocketBuilt: number[] | undefined;

/** The vertices over a rack of `kind` in `set`. */
const weaponOf = (kind: number, set: RackSet): number[] =>
  set == 'hunter'
    ? hunterWeapon(kind)
    : set == 'ninja'
      ? ninjaWeapon(kind)
      : [arms.gun, arms.gun, arms.railgun, arms.rifle, arms.flakShut, rocketRack][kind](0);

/** The scale a rack's weapon is drawn at: the Hunter's and the ninja's come fitted. */
const scaleOf = (kind: number, set: RackSet) =>
  set == 'hunter' || set == 'ninja' || kind == 5 ? 1 : kind == 3 ? 1.2 : kind == 4 ? 1.3 : 1.5;

/** A rack's rotating rigid weapon, made once in model space. */
export const rackWeapon = (kind: number, set: RackSet = 'gear') =>
  mesh(set == 'gear' ? `rack-weapon-${kind}` : `rack-weapon-${set}-${kind}`, out => {
    const v = weaponOf(kind, set);
    const a = room(out, v.length);
    for (let i = 0; i < v.length; i++) {
      a[i] = v[i];
    }
    out.length = v.length;
  });

/** A rack's stand: its post's shade of the stand's colour, height and thickness, the dish's height. */
const STAND_DARK = 0.45;
const POST_HIGH = 0.72;
const POST_K = 0.06;
const DISH_Y = 0.74;
/** Its ring on the roof: its height and width, its glow and how fast that pulses (radians a second). */
const RING_Y = 0.045;
const RING_W = 0.07;
const RING_GLOW = 1.2;
const PULSE = 2.5;
/** The weapon over it: how high it floats, how far and fast it bobs, how fast it turns (radians a second). */
const HOVER = 1.05;
/** The marine's sabre over its rack: how far ahead of its grip its middle is, and how far off its light's lines are made for, metres. */
const [SABRE_MID, RACK_AWAY] = [0.32, 6];
const BOB = 0.04;
const BOB_RATE = 2;
const SPIN = 0.8;

/**
 * A rack at `at` (a point on a top): a post and a dish, a ring on the roof of the radius that gives
 * the weapon, and the weapon over it: the gun, or by `kind` the blade (1: the marine's laser sabre), the rail
 * gun (2), the laser rifle (3), the flak shotgun (4) or the rocket launcher (5); the Hunter's own weapon on those points
 * when `set` is 'hunter'.
 */
export const rack = (
  out: Out,
  at: Vec3,
  rgb: number[],
  t: number,
  kind = 0,
  pieces?: Pieces,
  set: RackSet = 'gear',
) => {
  const dark = rgb.map(c => c * STAND_DARK);
  segment(
    out,
    solid(1, 1, [1, 1], [0, 0]),
    at,
    [at[0], at[1] + POST_HIGH, at[2]],
    [1, 0, 0],
    1,
    POST_K,
    dark,
  );
  const [x, y, z] = at;
  place(
    out,
    solid(1, 0, [1, 1]),
    [x, y + DISH_Y, z],
    basis(0, 0),
    [0, 0, 0],
    [0.3, 0.035, 0.3],
    rgb,
  );
  const from = out.length;
  ring(out, [x, y + RING_Y, z], RACK_R - RING_W, RACK_R, rgb);
  glow(out, from, RING_GLOW * GLOW * (0.7 + 0.3 * Math.sin(t * PULSE)));
  const over: Vec3 = [x, y + HOVER + BOB * Math.sin(t * BOB_RATE), z];
  const ax = basis(t * SPIN, 0);
  if (kind == 1 && set == 'gear') {
    // The marine's sabre lying level, lit, its edge down, turning about its middle, SABRE_MID ahead of the grip.
    const [right, up, ahead] = ax;
    const grip = over.map((v, i) => v - ahead[i] * SABRE_MID) as Vec3;
    const down = [right, up].map(a => a.map(c => -c) as Vec3);
    arms.sabreAt(out, grip, [...down, ahead], 1, 1, RACK_AWAY);
  } else if (pieces) {
    const half = t * 0.4;
    pieces.push({
      m: rackWeapon(kind, set),
      q: [0, Math.sin(half), 0, Math.cos(half)],
      t: over,
      k: scaleOf(kind, set),
      // The Hunter's pistol, scuffed as in his hand.
      w: kind == 5 || (set == 'hunter' && kind == 0 && 3),
    });
  } else {
    place(out, weaponOf(kind, set), over, ax, [0, 0, 0], scaleOf(kind, set));
  }
};

/**
 * The stand's colour: every rack serves both teams, so it is a neutral yellow rather than a team's
 * red or blue.
 */
export const RACK_RGB = [1, 0.78, 0.12];

/**
 * Each team's gun rack, blade rack, rail gun rack, laser rifle rack, flak shotgun rack and rocket
 * launcher rack, where it has them, as the own class sees them (`set`): none at all for a class that
 * takes nothing from them, the last two only for a class that takes them (`set` 'gear'), and the
 * rocket launcher's for the Hunter and the ninja too, whose wrist laser and crossbow (their kind 4)
 * are on it.
 */
export const racks = (
  out: Out,
  guns: readonly (Vec3 | undefined)[] = [],
  blades: readonly (Vec3 | undefined)[] = [],
  t = 0,
  rails: readonly (Vec3 | undefined)[] = [],
  rifles: readonly (Vec3 | undefined)[] = [],
  pieces?: Pieces,
  set: RackSet = 'gear',
  flaks: readonly (Vec3 | undefined)[] = [],
  rockets: readonly (Vec3 | undefined)[] = [],
) =>
  set != 'none' &&
  [guns, blades, rails, rifles, ...(set == 'gear' ? [flaks, rockets] : [rockets])].forEach(
    (list, kind) => list.forEach(at => at && rack(out, at, RACK_RGB, t, kind, pieces, set)),
  );

/** The faces of a cube: the normal and the two edges. */
const FACES: Vec3[][] = [
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 0],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
];

/** A glyph on a face: triangles of points across and up the face, in metres from its middle. */
type Glyph = [number, number][][];
/** A rectangle as two triangles. */
const rect = (a: number, b: number, d: number, e: number): Glyph => [
  [
    [a, b],
    [d, b],
    [d, e],
  ],
  [
    [a, b],
    [d, e],
    [a, e],
  ],
];
const CROSS: Glyph = [...rect(-0.13, -0.04, 0.13, 0.04), ...rect(-0.04, -0.13, 0.04, 0.13)];
/**
 * Three small cartridges lying level, one over the other, pointing forward: the laser rifle's
 * burst (the user, 2026-12-01). Each a round, a pointed tip and a rim.
 */
const BULLET: Glyph = [-0.075, 0, 0.075].flatMap((y): Glyph => [
  ...rect(-0.09, y - 0.022, 0.05, y + 0.022),
  [
    [0.05, y - 0.022],
    [0.11, y],
    [0.05, y + 0.022],
  ],
  ...rect(-0.115, y - 0.03, -0.095, y + 0.03),
]);

/** A bolt of lightning: a stroke down to the left, then one down to the right. */
const BOLT: Glyph = [
  [
    [0.03, 0.13],
    [-0.06, 0],
    [0.02, 0],
  ],
  [
    [-0.02, 0.01],
    [0.06, 0.01],
    [-0.03, -0.13],
  ],
];

/** An arrow pointing up: a shaft, a head and two flights at the nock (the ninja's yumi). */
const ARROW: Glyph = [
  ...rect(-0.012, -0.11, 0.012, 0.06),
  [
    [-0.045, 0.06],
    [0.045, 0.06],
    [0, 0.13],
  ],
  [
    [-0.012, -0.07],
    [-0.05, -0.13],
    [-0.012, -0.11],
  ],
  [
    [0.012, -0.07],
    [0.012, -0.11],
    [0.05, -0.13],
  ],
];

/** A harpoon pointing up: a shaft and a barbed head (the Hunter's). */
const HARPOON: Glyph = [
  ...rect(-0.014, -0.13, 0.014, 0.05),
  [
    [-0.035, 0.03],
    [0.035, 0.03],
    [0, 0.13],
  ],
  [
    [-0.014, 0.05],
    [-0.06, -0.01],
    [-0.014, 0.0],
  ],
  [
    [0.014, 0.05],
    [0.014, 0.0],
    [0.06, -0.01],
  ],
];

/** A shield: a square top and a point at the bottom. */
const SHIELD: Glyph = [
  ...rect(-0.11, 0, 0.11, 0.12),
  [
    [-0.11, 0],
    [0, -0.14],
    [0.11, 0],
  ],
];

/** A box of half side `h` turning and bobbing a little over `at` (on a top), `glyph` glowing in `lit` on each face, `k` times its size. */
const crate = (
  out: Out,
  at: Vec3,
  t: number,
  h: number,
  rgb: number[],
  glyph: Glyph,
  lit: number[],
  k = 1,
) => {
  const [r, , f] = basis(t * 0.9, 0);
  const o: Vec3 = [at[0], at[1] + 0.45 + 0.07 * Math.sin(t * 2.2 + at[0]), at[2]];
  /** A box-space vector to the world. */
  const w = ([a, b, d]: Vec3): Vec3 => [r[0] * a - f[0] * d, b, r[2] * a - f[2] * d];
  for (const [n, u, v] of FACES) {
    const q = (a: number, b: number, k: number): Vec3 => {
      const [X, Y, Z] = w([0, 1, 2].map(i => n[i] * h * k + u[i] * a + v[i] * b) as Vec3);
      return [o[0] + X, o[1] + Y, o[2] + Z];
    };
    tri(out, q(-h, -h, 1), q(h, -h, 1), q(h, h, 1), rgb);
    tri(out, q(-h, -h, 1), q(h, h, 1), q(-h, h, 1), rgb);
    const from = out.length;
    for (const [a, b, c] of glyph) {
      const g = ([x, y]: [number, number]) => q(x * k, y * k, 1.01);
      tri(out, g(a), g(b), g(c), lit);
    }
    const a = room(out, 0);
    for (let i = from; i < out.length; i += STRIDE) {
      a[i + 8] = -2;
    }
  }
};

/** How much bigger the health and ammo packs are than they were (the user, 2026-11-14: bigger). */
const BIG = 1.5;

/** A health pack at `at`: a white box with a glowing green cross on each side. */
export const kit = (out: Out, at: Vec3, t: number) =>
  crate(out, at, t, 0.17 * BIG, [0.86, 0.9, 0.88], CROSS, [0.1, 1.2, 0.4], BIG);

/**
 * An ammo pack at `at`, as the own class (`set`, rackSetOf()) sees it, the user, 2026-12-01: a
 * violet box with a glowing cyan cartridge, the gun's colours (marine, astronaut); a black lacquer
 * box with a glowing orange arrow for the ninja (it fills his arrows, bombs and shuriken); a bronze
 * box with a glowing red harpoon for the Hunter (it fills his harpoon alone), or with `rounds` a
 * red cartridge (the caves, where it fills his wrist laser and pistol); nothing for the xeno, which
 * takes none (room/duel.ts `wants`).
 */
export const cell = (out: Out, at: Vec3, t: number, set: RackSet = 'gear', rounds = false) => {
  const h = 0.15 * BIG;
  if (set == 'ninja') {
    crate(out, at, t, h, [0.1, 0.07, 0.08], ARROW, [2.0, 0.6, 0.15], BIG);
  } else if (set == 'hunter') {
    const glyph = rounds ? BULLET : HARPOON;
    crate(out, at, t, h, [0.42, 0.27, 0.12], glyph, [2.2, 0.25, 0.12], BIG);
  } else if (set == 'gear') {
    crate(out, at, t, h, [0.34, 0.14, 0.58], BULLET, [0.3, 1.4, 1.8], BIG);
  }
};

/**
 * A rail cell at `at`, as the own class sees it: a gunmetal box with a glowing violet-white bolt,
 * the rail gun's colours; nothing for the Hunter (his cannon charges itself), the ninja (his
 * kusarigama needs none) or the xeno.
 */
export const battery = (out: Out, at: Vec3, t: number, set: RackSet = 'gear') => {
  if (set == 'gear') {
    crate(out, at, t, 0.15, [0.14, 0.15, 0.18], BOLT, [1.1, 0.85, 2.6]);
  }
};

/** The armour's green, its grooves', its inside's, and its glowing shield's. */
const ARMOUR = [0.16, 0.85, 0.22];
const GROOVE = [0.05, 0.26, 0.07];
const INSIDE = [0.04, 0.12, 0.05];
const EMBLEM = [0.9, 1.7, 0.35];

/** The cuirass's half width and half depth at the height y (-0.25 to 0.25 m): broad at the chest, in at the waist. */
const girth = (y: number): [number, number] => [
  0.145 + 0.075 * Math.sqrt(Math.max(0, y + 0.25)),
  0.09 + 0.05 * Math.sqrt(Math.max(0, y + 0.25)),
];

/**
 * Its edges at the angle a round it (0 in front): the top dips in a neckline front and back and
 * deep into an armhole at each side, the shoulders between; the bottom comes to a point in front.
 */
const edges = (a: number): [number, number] => {
  const [c, s] = [Math.cos(a), Math.abs(Math.sin(a))];
  return [
    -0.25 - 0.05 * Math.max(0, c) ** 6,
    0.25 - 0.24 * s ** 4 - 0.09 * Math.max(0, c) ** 8 - 0.04 * Math.max(0, -c) ** 8,
  ];
};

/** The point of the cuirass at the angle a and the share t of the way up, `k` of its size. */
const shellAt = (a: number, t: number, k = 1): Vec3 => {
  const [lo, hi] = edges(a);
  const y = lo + t * (hi - lo);
  const [w, d] = girth(y);
  // The chest stands out in front, over the belly.
  const chest =
    0.025 * Math.max(0, Math.cos(a)) ** 2 * Math.max(0, Math.sin((Math.PI * (y + 0.05)) / 0.3));
  return [Math.sin(a) * w * k, y, -(Math.cos(a) * d + chest) * k];
};

let cuirass: number[] | undefined;
let shield: number[] = [];

/** The outward normal of the cuirass at the angle a and the share t of the way up. */
const shellNormal = (a: number, t: number): Vec3 => {
  const e = 1e-3;
  const [p, q, r] = [shellAt(a, t), shellAt(a + e, t), shellAt(a, t + e)];
  const [u, v] = [q.map((c, i) => c - p[i]), r.map((c, i) => c - p[i])];
  const n: Vec3 = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]];
  const l = Math.hypot(...n) || 1;
  return n.map(c => c / l) as Vec3;
};

/**
 * The armour (the user, 2026-11-14: a green armour as in Quake 3, and it must shine), built once in
 * model space: a shell of polished green metal (GILT: a sharp highlight and the sky in it tinted by
 * its colour, smooth normals so they glide) round the chest and back, open at the neck and the
 * arms, grooves across the belly, a plate on each shoulder and a glowing shield on the chest.
 */
export const armour = (): number[] => {
  if (cuirass) {
    return cuirass;
  }
  const out: number[] = [];
  const [N, M] = [32, 16];
  const at = (i: number, j: number, k: number) => shellAt(((i / N) * 2 - 1) * Math.PI, j / M, k);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      // The belly's grooves: the rows between its plates, in front.
      const front = Math.abs(((i + 0.5) / N) * 2 - 1) < 0.35;
      const [cr, cg, cb] = front && (j == 2 || j == 4 || j == 6) ? GROOVE : ARMOUR;
      for (const [di, dj] of [
        [0, 0],
        [1, 1],
        [1, 0],
        [0, 0],
        [0, 1],
        [1, 1],
      ]) {
        const a = (((i + di) / N) * 2 - 1) * Math.PI;
        out.push(...at(i + di, j + dj, 1), ...shellNormal(a, (j + dj) / M), cr, cg, GILT, cb);
      }
      // The inside, a little in, facing in.
      const [e, f, g, h] = [
        at(i, j, 0.96),
        at(i + 1, j, 0.96),
        at(i + 1, j + 1, 0.96),
        at(i, j + 1, 0.96),
      ];
      tri(out, e, f, g, INSIDE);
      tri(out, e, g, h, INSIDE);
    }
  }
  for (let i = 0; i < out.length; i += STRIDE) {
    if (out[i + 8] == -1) {
      out[i + 8] = GLOSS;
    }
  }
  // The shoulder plates, over the tops between the neck and the armholes, sloping down outward.
  for (const x of [-1, 1]) {
    place(
      out,
      solid(2, 0, [1]),
      [x * 0.165, 0.19, 0.005],
      basis(0, 0, x * 0.5),
      [0, 0, 0],
      [0.1, 0.045, 0.125],
      ARMOUR,
    );
  }
  for (let i = out.length - 2 * solid(2, 0, [1]).length; i < out.length; i += STRIDE) {
    out[i + 8] = GILT;
  }
  // The shield on the chest, a little proud of it.
  const z = shellAt(0, 0.62)[2] - 0.012;
  const from = out.length;
  for (const [p, q, r] of SHIELD) {
    const v = (u: [number, number]): Vec3 => [u[0] * 0.55, shellAt(0, 0.62)[1] + u[1] * 0.55, z];
    tri(out, v(p), v(q), v(r), EMBLEM);
  }
  for (let i = from; i < out.length; i += STRIDE) {
    out[i + 8] = -2;
  }
  shield = out.slice(from);
  return (cuirass = out);
};

/** Keep the rigid shell on the GPU; the small shield still pulses in the frame. */
export const vestMesh = () =>
  mesh('pickup-vest', out => {
    const model = armour();
    const count = model.length - shield.length;
    const a = room(out, count);
    for (let i = 0; i < count; i++) {
      a[i] = model[i];
    }
    out.length = count;
  });

/** An armour at `at`: a green cuirass turning and bobbing over it, its shield pulsing. */
export const vest = (out: Out, at: Vec3, t: number, pieces?: Pieces) => {
  const model = armour();
  const pos: Vec3 = [at[0], at[1] + 0.6 + 0.07 * Math.sin(t * 2.2 + at[0]), at[2]];
  if (pieces) {
    const half = t * 0.45;
    pieces.push({ m: vestMesh(), q: [0, Math.sin(half), 0, Math.cos(half)], t: pos, k: 1 });
  }
  const from = out.length;
  place(out, pieces ? shield : model, pos, basis(t * 0.9, 0), [0, 0, 0], 1);
  dim(out, from, 0.75 + 0.25 * Math.sin(t * 3));
};
