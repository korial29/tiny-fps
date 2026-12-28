// What the Krigare build with: logs upright side by side, iron bands with their rivets, a horned skull.
import type { Vec3 } from '../../../mesh';
import { arc, ring, swept, tube } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod } from '../../../yard/kit';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { paced, upright } from '../walls';
import { forged } from './alloy';
import { TEX } from '../../../../shared/types';

/** A log's length and girth in the planks' texture: a plank 25 cm across, 1 m long, eight to its height. */
const PLANK = 0.25;
const ALONG = 0.42;

/** What `draw` puts out in wood drawn as logs: each piece's girth on one plank, its joints far apart, never a row of boards. */
export const bark = ({ out, tex }: Ink, draw: () => void) => {
  const from = out.length;
  draw();
  if (tex !== TEX.WOOD) {
    return;
  }
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = from; i < out.length; i += 10) {
    lo = Math.min(lo, out[i + 7]);
    hi = Math.max(hi, out[i + 7]);
  }
  const row = Math.floor(8 * chance(out[from], out[from + 2], 31));
  const off = 2 * chance(out[from], out[from + 2], 32);
  for (let i = from; i < out.length; i += 10) {
    out[i + 6] = out[i + 6] * ALONG + off;
    out[i + 7] = (row + 0.14 + (0.78 * (out[i + 7] - lo)) / Math.max(1e-6, hi - lo)) * PLANK;
  }
};

/** The same for a wall of logs laid from `y0` up, `h` of the wall to a log. */
export const laidBark = ({ out }: Ink, y0: number, h: number, draw: () => void) => {
  const from = out.length;
  draw();
  for (let i = from; i < out.length; i += 10) {
    if (out[i + 8] === TEX.WOOD) {
      out[i + 6] *= ALONG;
      out[i + 7] = ((out[i + 7] - y0) / h) * PLANK;
    }
  }
};

/** A round log along a path. */
export const pole = (k: Ink, path: readonly Vec3[], r: number, sides = 6) =>
  bark(k, () => tube(k, path, r, sides));

/** Logs along an outline from `y0` to `y1`, `r` their radius, `inset` their middles behind it; `point`: sharpened, that high. */
export const palisade = (
  s: Stuff,
  plan: readonly Rim[],
  {
    y0,
    y1,
    r,
    inset,
    point = 0,
  }: { y0: number; y1: number; r: number; inset: number; point?: number },
) => {
  // Sharpened, they stand free and are seen all round; against a wall, from outside alone.
  const outline = (x: number, z: number, q: number, n: number, m: number) => {
    const out = Math.atan2(m, n);
    return point ? ring(x, z, q, 5) : arc(x, z, q, out - 1.7, out + 1.7, 3);
  };
  for (const [px, pz, n, m] of paced(plan, r * 2)) {
    const [x, z] = [px - n * inset, pz - m * inset];
    const c = (k: number) => chance(px, pz, k);
    const k = s.of('wood', 0.62 + 0.3 * c(1));
    const h = y1 + (point ? 0.16 * (c(2) - 0.5) : 0);
    bark(k, () =>
      upright(k, () =>
        swept(k, outline(x, z, r * (0.94 + 0.1 * c(3)), n, m), [
          [0, y0],
          [-0.01, h],
          ...(point ? ([[-r * 0.92, h + point]] as const) : []),
        ]),
      ),
    );
  }
};

/** An iron band round an outline. */
export const band = (s: Stuff, plan: readonly Rim[], y: number, off: number, t = 0.09) => {
  const iron = forged(s, 1.1);
  swept(iron, plan, [
    [off - 0.03, y - t],
    [off + 0.025, y - t + 0.02],
    [off + 0.025, y + t - 0.02],
    [off - 0.03, y + t],
  ]);
  for (const [x, z, n, m] of paced(plan, 1.1)) {
    rod(
      iron,
      [x + n * off, y, z + m * off],
      [x + n * (off + 0.05), y, z + m * (off + 0.05)],
      0.045,
      4,
      0.02,
    );
  }
};

/** Old bone: the palette's own white, in the shade. */
export const bone = (s: Stuff, light: number, to: (p: Vec3) => Vec3): Ink => ({
  out: s.of('wood').out,
  tex: TEX.WALL,
  w: light,
  to,
});

/** Under this size a skull is drawn in fewer pieces. */
const SMALL = 1.2;

/** A beast's skull, `to` its frame: its face to z, `k` its size, horns swept up. */
export const skull = (s: Stuff, to: (p: Vec3) => Vec3, k = 1) => {
  const at = ([x, y, z]: Vec3) => to([x * k, y * k, z * k]);
  const small = k < SMALL;
  // Turned on its own length, from the nape down the muzzle.
  const along = bone(s, 1.25, ([x, y, z]) => at([x, -y, 0.12 + z * 0.55 + y * 0.2]));
  swept(
    along,
    ring(0, 0, 0.24, small ? 6 : 8),
    small
      ? [
          [-0.2, -0.3],
          [0, -0.1],
          [-0.09, 0.16],
          [-0.11, 0.56],
          [-0.24, 0.62],
        ]
      : [
          [-0.24, -0.32],
          [-0.08, -0.27],
          [0, -0.12],
          [-0.01, 0.04],
          [-0.09, 0.16],
          [-0.12, 0.42],
          [-0.1, 0.56],
          [-0.24, 0.62],
        ],
  );
  const dark: Ink = { ...s.of('soot', 0.4), to: at };
  const [parts, sides] = small ? [3, 4] : [6, 6];
  for (const e of [-1, 1]) {
    rod(dark, [0.11 * e, 0.03, 0.16], [0.13 * e, 0.04, 0.262], 0.06, small ? 5 : 7);
    if (!small) {
      rod(dark, [0.035 * e, -0.46, 0.2], [0.04 * e, -0.46, 0.305], 0.022, 5);
    }
    const horn: Ink = bone(s, 0.8, at);
    const path = arc(0.2, 0.55, 0.42, -Math.PI / 2, 0.35, parts).map(([x, y]): Vec3 => [
      e * (x + 0.02),
      y,
      0.1 + 0.18 * (x - 0.2),
    ]);
    const r = (i: number) => 0.075 * (1 - i / (parts * 1.07));
    for (let i = 0; i + 1 < path.length; i++) {
      rod(horn, path[i], path[i + 1], r(i), sides, r(i + 1));
    }
  }
};
