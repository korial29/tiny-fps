// The foot of what is drawn along an open map's outline (Tranquility's banks, Landfall's banks and
// kerbs): the face of the wall that stops a body there, so that no boot sinks into it. Pure.
import type { Field } from './field';

/** How far the search for the wall's face goes either side of the softened outline. */
const SEEK = 1.7;

/** An outline's point brought to the walls' own face there, and the way out of the ground. */
export interface Foot {
  x: number;
  z: number;
  u: number;
  v: number;
  /** Whether the ground there is bare, at its level: not a platform nor a bridge. */
  on: boolean;
}

/**
 * The outline's points moved to the walls' faces: the softened line cuts the cells' corners, and what
 * was drawn along it stood before the wall there, in a body's way. Never inside of a face, half a
 * metre in from the floor's own edge.
 */
export const feet = (f: Field, line: [number, number][]): Foot[] => {
  const raw = line.map(([x, z]) => {
    const [u, v] = f.way(x, z);
    let t = -SEEK;
    while (t < SEEK && f.edge(x + u * t, z + v * t) < -0.5) {
      t += 0.1;
    }
    return { x, z, u, v, t };
  });
  const n = raw.length;
  const around = (i: number, k: (v: number[]) => number, of: number[]) =>
    k([of[(i + n - 1) % n], of[i], of[(i + 1) % n]]);
  const most = raw.map((_, i) =>
    around(
      i,
      v => Math.max(...v),
      raw.map(r => r.t),
    ),
  );
  return raw.map(({ x, z, u, v }, i) => {
    const t = around(i, a => (a[0] + a[1] + a[2]) / 3, most);
    return { x: x + u * t, z: z + v * t, u, v, on: f.bare(x, z) };
  });
};
