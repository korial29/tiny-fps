// The Hunter's wrist laser as it is drawn on his forearm: the body, and in use the blade and the
// barrels slid out of it, turning.
import { STRIDE, add } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import { BORE, MUZZLE, SLIDE, heat, spin } from './frame';
import { repeaterBarrels, repeaterBody, repeaterFore } from './model';
import type { Heat, RepeaterLod } from './model';

/** A rigid piece: its key in the store, its vertices, where it lies and its turn. */
type Piece = [key: string, vertices: number[], at: Vec3, q: Quat];

const HEATS = [0, 1, 2] as const;
const [bodyKeys, barrelKeys] = ['', ' barrels'].map(name =>
  HEATS.map(lod => HEATS.map(hot => `wrist laser${name} ${lod} ${hot}`)),
);
const foreKeys = HEATS.map(lod => `wrist laser fore ${lod}`);

/** How far back along the forearm the sliding parts are, out by `k` (0 to 1): a smooth start and stop. */
const back = (k: number): number => SLIDE * (1 - k * k * (3 - 2 * k));

/**
 * Its pieces with the right hand's joint at `hand` and the forearm turned by `q`: its barrels out
 * by `k` (0 to 1), `since` seconds after its last shot.
 */
export const repeaterPieces = (
  hand: Vec3,
  q: Quat,
  lod: RepeaterLod,
  k: number,
  since: number,
): Piece[] => {
  const hot = lod && k > 0 ? heat(since) : 0;
  const pieces: Piece[] = [[bodyKeys[lod][hot], repeaterBody(lod, hot), hand, q]];
  if (k > 0) {
    const y = back(k);
    pieces.push([foreKeys[lod], repeaterFore(lod), add(hand, turn(q, [0, y, 0])), q]);
    if (lod) {
      pieces.push([
        barrelKeys[lod][hot],
        repeaterBarrels(lod, hot),
        add(hand, turn(q, [BORE[0], y, BORE[2]])),
        mul(q, axis([0, 1, 0], spin(since))),
      ]);
    }
  }
  return pieces;
};

/** Every piece it is ever drawn with, to build before a match. */
export const repeaterAll = (): [key: string, vertices: number[]][] => [
  [bodyKeys[0][0], repeaterBody(0, 0)],
  ...HEATS.map((lod): [string, number[]] => [foreKeys[lod], repeaterFore(lod)]),
  ...([1, 2] as const).flatMap(lod =>
    HEATS.flatMap((hot: Heat): [string, number[]][] => [
      [bodyKeys[lod][hot], repeaterBody(lod, hot)],
      [barrelKeys[lod][hot], repeaterBarrels(lod, hot)],
    ]),
  ),
];

/** The whole of it in one piece, its barrels out: over its rack. */
export const repeaterWhole = (lod: 1 | 2): number[] => [
  ...repeaterBody(lod, 1),
  ...repeaterFore(lod),
  ...repeaterBarrels(lod, 1).map((v, i) => (i % STRIDE < 3 ? v + BORE[i % STRIDE] : v)),
];

/** Its muzzle, with the right hand's joint at `hand`, the forearm turned by `q` and the barrels out by `k`. */
export const repeaterMuzzle = (hand: Vec3, q: Quat, k: number): Vec3 =>
  add(hand, turn(q, [MUZZLE[0], MUZZLE[1] + back(k), MUZZLE[2]]));
