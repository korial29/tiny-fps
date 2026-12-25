// The Hunter's arm brought to its sections (ARM_SECTIONS), round the bones of his rest skeleton.
import { ease } from '../../shape/ease';
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';
import { stature } from '../constants';
import { ARM_CAP, ARM_FREE, ARM_RIGHT, ARM_ROUND, ARM_SECTIONS } from '../data/marine';
import { HUNTER_REST } from '../rest';
import { legRise, trunkShare } from './rise';

/** fit()'s scale from the runner's metres to his. */
const FIT: Vec3 = [0.9 * stature, stature, 0.92 * stature];

/** The section `t` along the arm: outward, inward, ahead, behind. */
const sectionAt = (t: number) => {
  let k = 0;
  while (k < ARM_SECTIONS.length - 2 && ARM_SECTIONS[k + 1][0] < t) {
    k++;
  }
  const [a, b] = [ARM_SECTIONS[k], ARM_SECTIONS[k + 1]];
  const u = ease((t - a[0]) / (b[0] - a[0]));
  return [1, 2, 3, 4].map(i => a[i] + (b[i] - a[i]) * u);
};

/** The bone's line, straight down past the wrist into the hand, at the fitted height `y`: across, ahead or behind, and how far along the arm (as ARM_SECTIONS). */
const lineAt = (y: number) => {
  const [a, b, c] = [J.ARM_R, J.FOREARM_R, J.HAND_R].map(j => HUNTER_REST[j]);
  const upper = y > b[1];
  const [from, to] = upper ? [a, b] : [b, c];
  const u = (from[1] - y) / (from[1] - to[1]);
  const at = (k: number) => from[k] + (to[k] - from[k]) * Math.min(u, 1);
  return { x: at(0), z: at(2), t: upper ? u : 1 + u };
};

/** The height fit() lifts to `y` at `x` across, both the runner's metres: it lifts what is near the trunk. */
const beforeFit = (x: number, y: number) => {
  const share = trunkShare(x) ** 2 * (3 - 2 * trunkShare(x));
  let low = y;
  for (let n = 0; n < 12; n++) {
    low += 0.6 * (y - low - share * legRise(low)[0]);
  }
  return low;
};

/** How far along the arm the skin's point `p` (runner's metres) is, and its turn round the bone: 0 outward, a quarter ahead. */
export const boneAt = (p: Vec3) => {
  const x = Math.abs(p[0]);
  const share = trunkShare(x) ** 2 * (3 - 2 * trunkShare(x));
  const line = lineAt((p[1] + share * legRise(p[1])[0]) * FIT[1]);
  return { t: line.t, angle: Math.atan2(line.z - p[2] * FIT[2], x * FIT[0] - line.x) };
};

/** The point `r` from the bone's line, `t` along the arm on `side` and `angle` round it, before fit(): runner's metres. */
export const unfitted = (side: number, t: number, angle: number, r: number): Vec3 => {
  const [a, b, c] = [J.ARM_R, J.FOREARM_R, J.HAND_R].map(j => HUNTER_REST[j][1]);
  const y = t < 1 ? a + (b - a) * t : b + (c - b) * (t - 1);
  const line = lineAt(y);
  const x = (line.x + r * Math.cos(angle)) / FIT[0];
  return [side * x, beforeFit(x, y / FIT[1]), (line.z - r * Math.sin(angle)) / FIT[2]];
};

/**
 * The point `p` of the arm's skin (runner's metres, `arm` its share of the arm) on its section, and how
 * far it was brought there: none on the trunk, and on the arm's inside only past the armpit.
 */
export const onSection = (p: Vec3, arm: number): [Vec3, number] => {
  const side = Math.sign(p[0]);
  const [x, y, z] = [side * p[0] * FIT[0], p[1] * FIT[1], p[2] * FIT[2]];
  const { x: bx, z: bz, t } = lineAt(y);
  if (!arm || t < ARM_CAP) {
    return [p, 0];
  }
  const [dx, dz] = [x - bx, z - bz];
  const [out, into, ahead, behind] = sectionAt(Math.max(t, ARM_SECTIONS[0][0]));
  // The marine's flat section opened out, so its corners spread evenly.
  const angle = Math.atan2(dz / 0.095, (dx + 0.012) / 0.052);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [w, d] = [cos > 0 ? out : into, sin > 0 ? behind : ahead];
  const r =
    (side > 0 ? ARM_RIGHT : 1) /
    (Math.abs(cos) ** ARM_ROUND + Math.abs(sin) ** ARM_ROUND) ** (1 / ARM_ROUND);
  const inside = ease((0.3 - cos) / 0.6);
  const free = ease((t - ARM_FREE[0]) / (ARM_FREE[1] - ARM_FREE[0]));
  // The inside is on its own section from the armpit's fold down, the deltoid by degrees.
  const over = 0.2 - 0.1 * inside;
  // Its outer side from further up: the cap runs into the arm without a dip.
  const from = -0.1 + (ARM_CAP + 0.1) * ease((cos - 0.1) / 0.5);
  const k = arm * ease((t - from) / over) * (1 - inside * (1 - free));
  const [nx, nz] = [x + (w * r * cos - dx) * k, z + (d * r * sin - dz) * k];
  const low = beforeFit(nx / FIT[0], p[1]);
  return [[(side * nx) / FIT[0], p[1] + (low - p[1]) * k, nz / FIT[2]], k];
};
