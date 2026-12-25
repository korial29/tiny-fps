// ACT.RISE: up from his knees in fury, the arms thrown wide.
import { mixed, plus } from './body';
import type { Body } from './body';
import { reeling, spent } from './broken';
import { cast } from './thrown';
import { COILED, KNELT, OPEN, RISE, TRAILED } from './data';
import { bump, drift, eased, shake } from './life';
import { alive } from './moment';
import type { Moment } from './moment';

/** RISE's clock at `u` seconds of one thrown down first (`W`: RISE.warp, or RAISES.warp into his shell). */
export const warped = (u: number, W = RISE.warp): number => {
  const i = Math.max(
    1,
    W.findIndex(([a]) => a >= u),
  );
  const [[a, x], [b, y]] = u >= RISE.length ? [W[W.length - 2], W[W.length - 1]] : [W[i - 1], W[i]];
  return x + ((y - x) * (Math.min(u, RISE.length) - a)) / (b - a);
};

/** Up in fury: coiled on his knees, a foot ahead, driven up, the arms thrown wide; from the floor when `felled`. */
export const rise = ({ t, left, stand, blade, felled, fist }: Moment): Body => {
  const own = Number.isFinite(left) ? Math.max(0, RISE.length - Math.max(left, 0)) : t;
  const u = felled ? warped(own) : own;
  const at = (k: number[], late = 0, over = 0) => eased(u, k, late, over);
  const coil = at(RISE.coil);
  const wound = blade ? { ...COILED, armR: TRAILED, drag: [1, 0.55] } : COILED;
  let b = mixed(spent(blade), wound, coil, {
    head: at(RISE.coil, 0.06, 5),
    neck: at(RISE.coil, 0.03, 5),
    armL: at([0.08, 0.6], 0, 5),
    armR: at([0.02, 0.52], 0, 6),
  });
  b = reeling(b, t + 3.1, 0.7 * (1 - coil));
  // The left foot planted ahead, then the hips driven up over it.
  const foot = at(RISE.step);
  const drive = at(RISE.drive);
  const [near, back] = [at([1.2, 1.55]), at(RISE.back)];
  const planted = KNELT.legL;
  b.legL = b.legL.map((v, i) => v + (planted[i] - v) * foot);
  b.legL = b.legL.map((v, i) => v + (stand.legL[i] - v) * near);
  b.legL[1] += 0.13 * bump(u, ...(RISE.step as [number, number])) + 0.05 * bump(u, 1.2, 1.55);
  b.legL[7] = 1 - at([RISE.step[0], RISE.step[0] + 0.12]);
  const tuck = at(felled ? [0.5, 0.82] : [0.3, 0.7]);
  b.legR = b.legR.map((v, i) => v + (KNELT.legR[i] - v) * tuck);
  b.legR = b.legR.map((v, i) => v + (stand.legR[i] - v) * back);
  b.legR[1] += 0.1 * bump(u, ...(RISE.back as [number, number]));
  b.legR[7] = 1 - at([RISE.drive[0], RISE.drive[0] + 0.2]);
  const low = b.hips[1];
  b.hips = b.hips.map((v, i) => v + (stand.hips[i] - v) * (i === 1 ? drive : at(RISE.drive, 0.08)));
  // Crouched under the last of it, then up with the arms.
  b.hips[1] = low + (stand.hips[1] - 0.1 - low) * drive + 0.06 * at(RISE.open);
  b.hips[2] -= 0.09 * bump(u, 0.6, 1.3);
  // The burst: the hips first, the chest, the arms, the head last, each past its place and back.
  const wide = (late: number, over: number) => at(RISE.open, late, over);
  const shown = { ...OPEN, hips: b.hips, legL: b.legL, legR: b.legR };
  b = mixed(b, shown, wide(0, 0), {
    pelvis: wide(-0.16, 4),
    spine: wide(-0.1, 7),
    chest: wide(-0.05, 8),
    clavL: wide(-0.02, 8),
    clavR: wide(-0.04, 8),
    armL: wide(0.02, 7),
    armR: wide(0, 8),
    drag: at(RISE.off),
    neck: wide(0.04, 6),
    head: wide(0.08, 7),
  });
  const fury = coil * (0.4 + 0.6 * at([0.6, 1.4])) * (1 - 0.4 * wide(0.2, 0));
  const S = (k: number, by: number) => by * fury * shake(t, k);
  const roar = wide(0.05, 0);
  b = plus(b, {
    hips: [0.02 * drift(t, 90, 1.1), 0.006 * S(3, 1), 0],
    pelvis: [0.12 * bump(u, 0.55, 1.35), 0.12 * bump(u, 0.6, 1.4), -0.05 * bump(u, 0.55, 1.2)],
    spine: [0.12 * bump(u, 1.1, 1.52) + S(4, 0.008), -0.08 * bump(u, 0.9, 1.5), 0],
    chest: [0.14 * bump(u, 1.16, 1.56) + S(5, 0.012), 0.02 * S(1, 1), S(6, 0.008)],
    neck: [-0.24 * bump(u, 0.5, 1.45) + S(7, 0.012), 0, 0],
    head: [-0.3 * bump(u, 0.55, 1.5) + S(8, 0.016), 0.05 * roar * drift(t, 91, 2.6), 0],
    clavL: [S(9, 0.02), 0],
    clavR: [S(10, 0.02), 0],
    armL: [S(11, 0.007), S(12, 0.007) + 0.05 * drift(t, 92, 1.6) * roar, S(13, 0.006)],
    armR: [S(14, 0.007), S(15, 0.008) + 0.05 * drift(t, 93, 1.4) * roar, S(16, 0.006)],
  });
  return alive(felled ? cast(b, t, blade, fist) : b, t, 1 - 0.4 * fury);
};
