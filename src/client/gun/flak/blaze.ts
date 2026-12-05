// The heart of the flak shotgun's flash in the own view: a ragged white-hot star over the muzzles,
// drawn with the gun, which is drawn over the sprites of the rest of it (beams/flak.ts). No DOM.
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';

/** Seconds it lasts, its radius (metres) for one barrel and for both, its points. */
export const BLAZE = { life: 0.09, r: [0.05, 0.085], points: 11 };
/** Its colours, the edge and the heart: over 1, so that the bloom softens it. */
const [EDGE, HEART] = [
  [2.6, 1.25, 0.25],
  [6, 5, 3],
];

/**
 * Appends it over the muzzles at `m`, turned to the eye by the view's axes [right, up, forward],
 * `age` seconds after a shot of `shells` shells.
 */
export const blaze = (
  out: Out,
  m: Vec3,
  [right, up, ahead]: Vec3[],
  age: number,
  shells: number,
) => {
  const t = age / BLAZE.life;
  if (t >= 1) {
    return;
  }
  // Before the muzzles, toward the eye: they are in it.
  const at = m.map((c, j) => c - ahead[j] * 0.06) as Vec3;
  const r = BLAZE.r[+(shells > 1)] * (1 - t * t);
  const n = 2 * BLAZE.points;
  // A new shape a frame at 60 Hz, the same whatever the frame rate.
  const beat = Math.floor(age * 60);
  const rim = (i: number): Vec3 => {
    const a = ((i % n) * 2 * Math.PI) / n + beat;
    const jag = i % 2 ? 0.45 : 0.75 + 0.5 * Math.abs(Math.sin((i % n) * 5.3 + 2 * beat));
    const [x, y] = [Math.cos(a) * r * jag, Math.sin(a) * r * jag];
    return at.map((c, j) => c + right[j] * x + up[j] * y) as Vec3;
  };
  const put = (p: Vec3, c: number[]) => out.push(...p, 0, 1, 0, c[0], c[1], -2, c[2]);
  for (let i = 0; i < n; i++) {
    put(at, HEART);
    put(rim(i), EDGE);
    put(rim(i + 1), EDGE);
  }
};
