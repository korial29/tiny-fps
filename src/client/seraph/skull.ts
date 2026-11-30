// Seraphfall's skull (docs/SERAPH.md): the block a runner pulls up onto from the back. Its top and
// the face toward the back are the box's; everywhere else the box swells into a cranium, with a
// circlet round the brow that hides the top's corners, and under it the face, looking down at
// Hell: the sockets, the nose, the teeth and the jaw hanging open.
import { GILT, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { GOLD, PALE_GOLD, PLUME_EDGE } from './constants';
import { ball, blend, rbox, sm, TAU, tone, tube } from './mesh';
import { bony } from './rib';

/** How far from the two faces a runner touches the swelling is whole, metres. */
const EASE = 2.6;

export const skull = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const mid = (lo[2] + hi[2]) / 2;
  const c: Vec3 = [(lo[0] + hi[0]) / 2 + 1, (lo[1] + hi[1]) / 2 - 0.5, mid];
  const r: Vec3 = [8.6, 7.6, 7.9];
  /** How much of the swelling a point of the box takes: none on the two faces a runner touches. */
  const swell = (q: Vec3) => sm((hi[1] - q[1]) / EASE) * sm((q[0] - lo[0]) / EASE);
  rbox(o, lo, hi, {
    seg: [7, 6, 7],
    // The worn edge only where the box's edges are still edges: on the cranium they are gone.
    paint: (q, edge) => blend(bony(q), PLUME_EDGE, edge * 0.5 * (1 - swell(q))),
    warp: (q): Vec3 => {
      const b = swell(q);
      const d = unit([q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
      const k = 1 / Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]);
      return [0, 1, 2].map(i => q[i] + (c[i] + d[i] * k - q[i]) * b) as Vec3;
    },
  });
  // The circlet: a band of gold round the brow, under the top.
  const ring = Array.from({ length: 28 }, (_, i): Vec3 => {
    const a = (i / 28) * TAU;
    return [c[0] - 0.6 + 8.75 * Math.cos(a), hi[1] - 1.5, mid + 8.3 * Math.sin(a)];
  }).filter(q => q[0] > lo[0] + 0.6);
  tube(
    o,
    ring,
    () => [0.62, 0.3],
    6,
    (_, i) => blend(GOLD, PALE_GOLD, i % 2),
    [0, 1, 0],
    false,
    GILT,
  );
  // The face, under: dark hollows for the sockets and the nose, a row of teeth, the jaw.
  const dark = () => [0.03, 0.02, 0.02];
  const y = c[1] - r[1];
  for (const s of [-1, 1]) {
    ball(o, [c[0] + 2.8, y + 1, mid + s * 3], [2.2, 1.5, 2], 6, dark);
    // The brow over each socket.
    ball(o, [c[0] + 5.2, y + 2.3, mid + s * 3], [1.3, 1.1, 2.6], 5, q => bony(q, 1.05));
  }
  ball(o, [c[0] + 5.6, y + 1.9, mid], [1.1, 1.2, 0.8], 5, dark);
  for (let i = -5; i <= 5; i++) {
    const a = (i / 5) * 1.25;
    ball(
      o,
      [c[0] + 3.2 + 4.3 * Math.cos(a), y + 2.3 + 1.6 * (1 - Math.cos(a)), mid + 4.6 * Math.sin(a)],
      [0.42, 0.75, 0.42],
      4,
      q => tone(bony(q), 1.15),
    );
  }
  const jaw = Array.from({ length: 13 }, (_, i): Vec3 => {
    const a = (i / 12 - 0.5) * 2.9;
    return [
      c[0] + 1.8 + 6.4 * Math.cos(a),
      y - 0.4 - 1.5 * Math.cos(a) + 3.4 * (1 - Math.cos(a)),
      mid + 5.6 * Math.sin(a),
    ];
  });
  tube(
    o,
    jaw,
    i => [1.25 - 0.4 * Math.sin((Math.PI * i) / 12), 0.8],
    7,
    q => bony(q, 0.85),
  );
};
