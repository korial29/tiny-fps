// Landfall's buggy, its body (the user, 2026-11-27: a buggy for each camp; 2026-11-28: an armoured
// buggy, as a reference picture): a closed, armoured tub on the rover's chassis (shared/rover/),
// so the seats, the guns, the suspension's towers and the headlights stand where the rover's do.
// The hull (hull.ts) narrower than the track, its big wheels outside it with no mudguards; a cabin
// open on top, a raked windscreen and a cage of steel tubes with a gun on it (cabin.ts); a long low bonnet with
// a scoop and two humps, the grille's upright bars and a push bar ending in blades (front.ts). The
// plates in the team's colour darkened, the rest black iron. x right, y up, -z the nose, the
// origin at the body's centre.
import { GUNS } from '../../shared/rover/constants';
import { GLOW, glow } from '../flag/flag';
import { STRIDE, add, dress, smooth } from '../mesh';
import { LENS } from '../rover/constants';
import { LINK, P, TUBE, loft, panel, rod } from '../rover/mesh';
import { DARK, DIALS, IRON, LAMP, SEAT, STEEL, TAIL, WHITE } from './constants';
import { cabin } from './cabin';
import { front } from './front';
import { hull } from './hull';

/** The body in its own frame at a level of detail: what keeps its colours, and what takes the team's, white. */
export const body = (level: number): [number[], number[]] => {
  const [o, t]: number[][] = [[], []];
  const near = level > 1;
  const lit = (rgb: number[], k: number, draw: () => void, to = o) => {
    const from = to.length;
    draw();
    for (let i = from; i < to.length; i += STRIDE) {
      [to[i + 6], to[i + 7], to[i + 9]] = rgb;
    }
    glow(to, from, k);
  };

  hull(o, t, level);
  cabin(o, t, level);
  front(o, t, level);

  // The tail lamps on the tail's end.
  for (const s of [-1, 1]) {
    lit(TAIL, GLOW, () =>
      panel(
        o,
        [
          P(s * 0.3, -0.02, -1.755),
          P(s * 0.48, -0.02, -1.755),
          P(s * 0.48, 0.08, -1.755),
          P(s * 0.3, 0.08, -1.755),
        ],
        WHITE,
        [0, 0, 1],
      ),
    );
  }

  // The headlights, low in the nose either side of the grille.
  for (const s of [-1, 1]) {
    const at = P(s * LENS[0], LENS[1], LENS[2]);
    if (near) {
      o.push(
        ...dress(
          smooth(
            [
              [0.075, -0.1],
              [0.085, 0],
              [0, 0],
            ],
            6,
            at,
          ),
          STEEL,
        ),
      );
      const lens = o.length - 18 * STRIDE;
      for (let i = lens; i < o.length; i += STRIDE) {
        [o[i + 6], o[i + 7], o[i + 9]] = LAMP;
      }
      glow(o, lens, GLOW);
    } else {
      lit(LAMP, GLOW, () =>
        panel(
          o,
          [
            add(at, [-0.08, -0.08, 0]),
            add(at, [0.08, -0.08, 0]),
            add(at, [0.08, 0.08, 0]),
            add(at, [-0.08, 0.08, 0]),
          ],
          WHITE,
          [0, 0, -1],
        ),
      );
    }
  }
  if (!level) {
    return [o, t];
  }

  // The seats, the driver's on the left: a cushion and an upright back.
  for (const x of [-0.45, 0.45]) {
    const pad = (a: number, y: number, back: number) => [
      P(x - 0.21, y, a),
      P(x + 0.21, y, a),
      P(x + 0.21, y, a - back),
      P(x - 0.21, y, a - back),
    ];
    panel(o, pad(0.3, -0.22, 0.52), SEAT, [0, 1, 0]);
    const [low, high] = [pad(-0.2, -0.22, 0.08), pad(-0.3, 0.68, 0.07)];
    if (near) {
      panel(
        o,
        [...pad(0.3, -0.44, 0).slice(0, 2), ...pad(0.3, -0.22, 0).slice(2)],
        SEAT,
        [0, 0, -1],
      );
      loft(o, low, high, [SEAT, DARK, DARK, DARK], undefined, SEAT);
    } else {
      panel(o, [low[0], low[1], high[1], high[0]], SEAT, [0, 0, -1]);
    }
  }

  // The exhausts out under the tail.
  for (const s of [-1, 1]) {
    rod(o, LINK, P(s * 0.22, -0.3, -1.5), P(s * 0.24, -0.26, -1.9), 0.06, STEEL);
  }
  if (!near) {
    return [o, t];
  }
  for (const s of [-1, 1]) {
    rod(o, LINK, P(s * 0.24, -0.26, -1.88), P(s * 0.245, -0.255, -1.91), 0.045, DARK);
  }

  // A laser along each side, as the rover's (GUNS, shared/rover/): a dark barrel on two clamps, its mouth glowing green.
  for (const [x, y, a] of GUNS) {
    rod(o, TUBE, P(x, y, a - 1.1), P(x, y, a - 0.06), 0.065, [0.16, 0.17, 0.2]);
    rod(o, TUBE, P(x, y, a - 1.2), P(x, y, a - 1.1), 0.085, STEEL);
    for (const at of [a - 0.85, a - 0.35]) {
      rod(o, LINK, P(x * 0.7, y - 0.14, at), P(x, y, at), 0.03, STEEL);
    }
    lit([0.2, 1, 0.35], GLOW, () =>
      rod(o, TUBE, P(x, y, a - 0.06), P(x, y, a), 0.05, [0.2, 1, 0.35]),
    );
  }

  // The dials in front of the driver.
  lit(DIALS, 1.5, () =>
    panel(
      o,
      [P(-0.6, 0.1, 1.095), P(-0.3, 0.1, 1.095), P(-0.3, 0.22, 1.095), P(-0.6, 0.22, 1.095)],
      WHITE,
      [0, 0, 1],
    ),
  );

  // Rivets' seams down each door, and the line where the rocker meets it.
  for (const s of [-1, 1]) {
    for (const a of [-0.55, 0.45]) {
      rod(o, LINK, P(s * 0.77, -0.11, a), P(s * 0.79, 0.3, a), 0.012, IRON);
    }
    rod(o, LINK, P(s * 0.77, -0.12, -1.3), P(s * 0.75, -0.12, 0.9), 0.014, IRON);
  }
  return [o, t];
};
