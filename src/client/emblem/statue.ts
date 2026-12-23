// A faction's emblem as a statue (the user, 2026-12-23), on any map: the emblem in relief on both
// faces, alike from the front and the back, on a stand of dark iron. Placed by the caller, who
// also lights it: true normals, and the relief's own tones in its colours (relief.ts).
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { facets } from '../shape/sweep';
import { along } from '../shape/vec';
import { GLOW, MIDDLE, NECKS, PLINTH, STAND } from './data';
import { piece } from './emit';
import { relief } from './relief';

export interface StatueAt {
  /** The faction, by its class (ROLE): MARINE, NINJA or HUNTER. */
  role: number;
  /** The middle of its foot. */
  foot: Vec3;
  /** Where it faces, as a player's yaw: 0 is -z. */
  yaw: number;
  /** Half the emblem's width, metres; the statue is about 2.1 times as high. */
  scale: number;
  /** For a spot the sun never reaches: the share of its colours the emblem glows at, in place of the map's light on it; without it, lit as any stone. */
  glow?: number;
}

/** Adds a faction's statue to `out`. */
export const statue = (out: number[], { role, foot, yaw, scale, glow: lamp }: StatueAt) => {
  const [r, u, f] = basis(yaw, 0);
  /** From the statue's own frame (across, up from its foot, forward), in its units. */
  const P = (x: number, y: number, z: number) =>
    along(along(along(foot, r, x * scale), u, y * scale), f, z * scale);
  const square = (w: number, d: number, y: number) => [
    P(-w, y, -d),
    P(w, y, -d),
    P(w, y, d),
    P(-w, y, d),
  ];
  const { w, d, h, cut } = PLINTH;
  const [w0, w1, top, d0, d1] = NECKS[role];
  const shell = (rings: Vec3[][]) => facets(out, rings, () => STAND);
  shell([square(w, d, 0), square(w, d, h - cut), square(w - cut, d - cut, h), [P(0, h, 0)]]);
  shell([square(w0, d0, h - cut), square(w1, d1, top - cut), [P(0, top, 0)]]);
  for (const { at, n, rgb, glow } of relief(role)) {
    for (const s of [1, -1]) {
      piece(
        out,
        at.map(([x, y, z]) => P(x, MIDDLE + y, s * z)),
        along(along(along([0, 0, 0], r, n[0]), u, n[1]), f, s * n[2]),
        glow || lamp ? rgb.map(c => c * (glow ? GLOW : lamp!)) : rgb,
        glow || lamp ? -2 : -1,
      );
    }
  }
};
