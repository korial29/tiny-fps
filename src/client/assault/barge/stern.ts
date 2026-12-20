// The barge's stern (docs/ASSAULT.md "The barges"): on the raised deck the slanted armoured helm
// with its view slits, the two round gun tubs, the exhaust stack, the aerial, the winches, the
// transom's bulwark and its louvres; and the laser turret drawn in each tub (draw.ts swings it).
// In the model's frame (data.ts); the turret in its own, its pivot at the origin, the barrel to -z.
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { lathe, ring, rod } from '../../shape/lathe';
import { section, skin } from '../../shape/sweep';
import { AERIAL, GUNWALE, HELM, HULL, LOUVRE, PAINT, STACK, TURRET, WINCH } from './data';
import { flat, slab } from './kit';

/** Axes whose forward is up: a lathe turned about them stands upright. */
const UPRIGHT = basis(0, Math.PI / 2);
/** Axes whose forward is +x: a lathe turned about them lies across the hull. */
const ACROSS = basis(-Math.PI / 2, 0);

/** The helm: a frustum of rounded section, its front and sides slanted, the slits, a hatch on the roof. */
const helm = (o: number[], lod: Lod) => {
  const y0 = HULL.raised;
  const { x, z, foot, roof, aft, high } = HELM;
  const n = lod ? 16 : 8;
  const at = (k: number, s = 1): Vec3[] => {
    const [a, b] = [foot[0] + (roof[0] - foot[0]) * k, foot[1] + (roof[1] - foot[1]) * k];
    return section([x, y0 + high * k, z + aft * k], [1, 0, 0], [0, 0, 1], a * s, b * s, n, 0.3);
  };
  // X × Y = -up: the rings go up, the skin faces out.
  skin(
    o,
    [[[x, y0 - 0.02, z]], at(0), at(0.94), at(1, 0.92), [[x, y0 + high + 0.01, z + aft]]],
    flat(PAINT.hull),
  );
  // The slits: a dark bar across the front at the eye, and one down each side.
  const front = (k: number) => z - foot[1] + (aft + foot[1] - roof[1]) * k;
  const k = HELM.slit.y / high;
  const zf = front(k);
  slab(
    o,
    [x, y0 + HELM.slit.y, zf + 0.02],
    [x, y0 + HELM.slit.y, zf - 0.025],
    [1, 0, 0],
    HELM.slit.half[0],
    HELM.slit.half[1],
    flat(PAINT.slit),
    8,
    0.4,
    0.008,
  );
  const wx = foot[0] + (roof[0] - foot[0]) * k;
  for (const s of [-1, 1]) {
    const c: Vec3 = [x + s * wx, y0 + HELM.slit.y, z + aft * k - 0.08];
    slab(
      o,
      [c[0] - s * 0.02, c[1], c[2]],
      [c[0] + s * 0.025, c[1], c[2]],
      [0, 0, 1],
      HELM.slit.side,
      HELM.slit.half[1],
      flat(PAINT.slit),
      8,
      0.4,
      0.008,
    );
  }
  // A brow over the front slit.
  slab(
    o,
    [x, y0 + HELM.slit.y + 0.09, zf + 0.04],
    [x, y0 + HELM.slit.y + 0.09, zf - 0.07],
    [1, 0, 0],
    HELM.slit.half[0] + 0.06,
    0.025,
    flat(PAINT.hull),
    8,
    0.4,
    0.015,
  );
  if (lod > 0) {
    lathe(
      o,
      [
        [0, 0],
        [0.24, 0],
        [0.26, 0.03],
        [0.22, 0.06],
        [0, 0.07],
      ],
      lod,
      [x + 0.12, y0 + high - 0.01, z + aft + 0.05],
      PAINT.hull,
      -1,
      UPRIGHT,
    );
  }
};

/** A gun tub at side `s`: a round steel tub on the stern deck, its rim rolled. */
const tub = (o: number[], s: number, lod: Lod) => {
  const { tub: r, tall } = TURRET;
  const at: Vec3 = [s * TURRET.x, HULL.raised, TURRET.z];
  lathe(
    o,
    [
      [0, 0],
      [r - 0.04, 0],
      [r, 0.05],
      [r, tall - 0.02],
      [r - 0.05, tall - 0.02],
      [r - 0.05, 0.25],
      [0, 0.25],
    ],
    lod,
    at,
    PAINT.hull,
    -1,
    UPRIGHT,
    1,
    lod * 3 + 1,
  );
  ring(o, r - 0.025, 0.035, lod, [at[0], at[1] + tall - 0.02, at[2]], UPRIGHT, PAINT.hull);
  // The turret's pedestal.
  lathe(
    o,
    [
      [0, 0],
      [0.12, 0],
      [0.12, tall - 0.3],
      [0, tall - 0.25],
    ],
    lod,
    at,
    PAINT.gun,
    -1,
    UPRIGHT,
  );
};

/** Where a turret's pivot stands on side `s`. */
export const turretAt = (s: number): Vec3 => [
  s * TURRET.x,
  HULL.raised + TURRET.tall - 0.12,
  TURRET.z,
];

/** The laser turret: a dome, the jacketed barrel to -z and its glowing emitter ring. */
export const turret = (o: number[], lod: Lod) => {
  const d = TURRET.dome;
  lathe(
    o,
    [
      [0, -0.05],
      [d, -0.04],
      [d * 1.02, 0.02],
      [d * 0.9, d * 0.45],
      [d * 0.55, d * 0.85],
      [0, d],
    ],
    lod,
    [0, -0.05, 0],
    PAINT.gun,
    -1,
    UPRIGHT,
    1,
    lod * 3 + 2,
  );
  const b = TURRET.barrel;
  const y = d * 0.35;
  rod(o, lod, [0, y, -d * 0.6], [0, y, -d * 0.6 - b], [1, 0, 0], 0.042, PAINT.gun);
  rod(
    o,
    lod,
    [0, y, -d * 0.6],
    [0, y, -d * 0.6 - b * 0.5],
    [1, 0, 0],
    0.068,
    PAINT.gun.map(v => v * 1.3),
  );
  // The emitter: a ring that glows (layer -2) at the muzzle.
  ring(o, 0.05, 0.022, lod, [0, y, -d * 0.6 - b], basis(0, 0), PAINT.glow, -2);
};

/** The exhaust stack: a pipe up from the stern deck, a collar, a bent cap. */
const stack = (o: number[], lod: Lod) => {
  const { x, z, r, top } = STACK;
  const y0 = HULL.raised;
  lathe(
    o,
    [
      [0, 0],
      [r * 1.5, 0],
      [r * 1.5, 0.08],
      [r, 0.14],
      [r, top - y0 - 0.25],
      [r * 1.25, top - y0 - 0.22],
      [r * 1.25, top - y0 - 0.14],
      [r, top - y0 - 0.1],
      [r * 0.9, top - y0],
      [r * 0.6, top - y0],
      [r * 0.6, top - y0 - 0.15],
      [0, top - y0 - 0.15],
    ],
    lod,
    [x, y0, z],
    PAINT.gun,
    -1,
    UPRIGHT,
  );
};

/** The winch on side `s` at the stern deck's front, where the ramp's cable is wound. */
const winch = (o: number[], s: number, lod: Lod) => {
  const { x, y, z, r } = WINCH;
  slab(
    o,
    [s * x, HULL.raised, z + 0.12],
    [s * x, y - 0.02, z + 0.12],
    [1, 0, 0],
    0.11,
    0.07,
    flat(PAINT.hull),
    8,
    0.4,
    0.03,
  );
  lathe(
    o,
    [
      [0, 0],
      [r, 0],
      [r * 0.8, 0.04],
      [r * 0.8, 0.2],
      [r, 0.24],
      [0, 0.24],
    ],
    lod,
    [s * x - 0.12, y, z],
    PAINT.gun,
    -1,
    ACROSS,
  );
};

/** Where the cable comes off the winch on side `s`. */
export const drum = (s: number): Vec3 => [s * WINCH.x, WINCH.y + WINCH.r * 0.8, WINCH.z];

/** The transom's bulwark over the stern deck, and the louvres outside under it. */
const transom = (o: number[], lod: Lod) => {
  const z = HULL.stern - 0.07;
  const y = (HULL.raised + GUNWALE.y) / 2;
  slab(
    o,
    [-HULL.inner[0] - 0.02, y, z],
    [HULL.inner[0] + 0.02, y, z],
    [0, 1, 0],
    (GUNWALE.y - HULL.raised) / 2 + 0.02,
    0.07,
    flat(PAINT.hull),
    lod ? 10 : 6,
    0.25,
    0.03,
  );
  if (!lod) {
    return;
  }
  const { half, from, n, gap } = LOUVRE;
  const zo = HULL.stern;
  slab(
    o,
    [0, from + (gap * (n - 1)) / 2, zo - 0.01],
    [0, from + (gap * (n - 1)) / 2, zo + 0.02],
    [1, 0, 0],
    half + 0.06,
    (gap * n) / 2 + 0.03,
    flat(PAINT.slit),
    10,
    0.25,
    0.01,
  );
  for (let i = 0; i < n; i++) {
    const yy = from + gap * i;
    // Each slat tipped down and out, so the vent reads as louvred.
    slab(
      o,
      [-half, yy, zo + 0.035],
      [half, yy, zo + 0.035],
      [0, 0.8, 0.6],
      0.045,
      0.012,
      flat(PAINT.hull),
      6,
      0.5,
      0.01,
    );
  }
};

/** The aerial: a sprung foot on the helm's roof and a whip tapering up. */
const aerial = (o: number[], lod: Lod) => {
  const foot: Vec3 = [AERIAL.x, HULL.raised + HELM.high - 0.02, AERIAL.z];
  lathe(
    o,
    [
      [0, 0],
      [0.05, 0],
      [0.05, 0.06],
      [0.03, 0.14],
      [0, 0.16],
    ],
    lod,
    foot,
    PAINT.gun,
    -1,
    UPRIGHT,
  );
  rod(
    o,
    lod,
    [foot[0], foot[1] + 0.14, foot[2]],
    [foot[0], foot[1] + AERIAL.tall, foot[2] + 0.12],
    [1, 0, 0],
    AERIAL.r,
    PAINT.gun,
    -1,
    [1, 0.45],
  );
};

/** The stern's kit at a level of detail. */
export const stern = (o: number[], lod: Lod) => {
  helm(o, lod);
  // The round pieces with the far level's sides until close by.
  const round: Lod = lod > 1 ? lod : 0;
  for (const s of [-1, 1]) {
    tub(o, s, round);
    if (lod > 0) {
      winch(o, s, lod);
    }
  }
  stack(o, round);
  transom(o, lod);
  if (lod > 0) {
    aerial(o, lod);
  }
};
