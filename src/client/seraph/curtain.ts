// Seraphfall's curtain (docs/SERAPH.md): the wall of iron along the stair's flank, between the
// stair's links and the deck (chains.ts CURTAIN). A runner runs along both its flanks and may land
// on its top, so all of them are drawn within SKIN of the box: a dark forged sheet set 0.1 m in,
// framed by a rolled bar round its top and its two ends, and on each flank giant links laid flat,
// columns of them hanging down it, their bars standing no more than 0.12 m off the box. Under the
// play space (the box's foot) the sheet ends torn and the columns hang on as free chains.
import type { Vec3 } from '../mesh';
import type { Piece } from '../../shared/seraph/constants';
import { LEVEL } from '../../shared/seraph/frame';
import { IRON, RUST } from './constants';
import { chain } from './chain';
import { blend, clamp, noise, rbox, rnd, tone, tube } from './mesh';

const iron = (p: Vec3, k = 1) => tone(blend(IRON, RUST, 0.6 * noise(p, 0.6) ** 2), k);

/** How far in the sheet is set from the box's faces, metres. */
const SET = 0.1;
/** The rolled bar of the frame: its radius, a hair over the box's half-thickness. */
const BAR = 0.55;
/** A relief link: its length, its width, its bar across the wall and along it, metres. */
const LINK = [6.6, 4.3, 0.11, 0.26];
/** How far down one link's top stands from the last's: they interlock by the rest of their length. */
const PITCH = 5.2;

/** A link laid flat on a flank at `x`, centred on `c` (y, z), long along y: a stadium of a flat bar. */
const flat = (o: number[], x: number, y: number, z: number, out: number) => {
  const [long, wide, ra, rb] = LINK;
  const half = (long - wide) / 2;
  const path: Vec3[] = [];
  for (const s of [1, -1]) {
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6 - 0.5) * Math.PI;
      path.push([x, y + s * (half + (wide / 2) * Math.cos(a)), z + s * (wide / 2) * Math.sin(a)]);
    }
  }
  tube(
    o,
    path,
    () => [ra, rb],
    5,
    (q, _, a) => iron(q, 1.05 + 0.35 * Math.max(0, Math.cos(a * Math.PI * 2)) * out),
    [1, 0, 0],
    true,
  );
};

/** The curtain over the box of `p`: thin across x, long along z, tall. */
export const curtain = (o: number[], p: Piece) => {
  const { min: lo, max: hi } = p;
  const xm = (lo[0] + hi[0]) / 2;
  // How far under the box's foot the torn sheet reaches at z: between 0.8 and 2.6 m.
  const tear = (z: number) =>
    0.8 + 1.8 * clamp(0.5 + 0.5 * Math.sin(z * 2.3) * Math.cos(z * 0.9) + 0.3 * (rnd(z) - 0.5));
  const foot = lo[1] - 2.6;
  // The frame: a rolled bar along the top and down both ends, past the foot.
  const z0 = lo[2] + BAR - 0.05;
  const z1 = hi[2] - BAR + 0.05;
  const top = hi[1] - BAR + 0.05;
  const rail = (path: Vec3[]) =>
    tube(
      o,
      path,
      () => [BAR],
      10,
      q => iron(q, 0.95),
      [1, 0, 0],
    );
  const bend = (cz: number, s: number): Vec3[] =>
    [0, 1, 2, 3].map((i): Vec3 => {
      const a = (i / 3) * (Math.PI / 2);
      return [xm, top - 0.6 + 0.6 * Math.sin(a), cz + s * 0.6 * (1 - Math.cos(a))];
    });
  const down = (cz: number): Vec3[] =>
    [0, 0.25, 0.5, 0.75, 1].map((t): Vec3 => [xm, top - 0.6 - t * (top - 0.6 - lo[1] + 0.6), cz]);
  rail([
    ...down(z0).reverse(),
    ...bend(z0, 1).slice(1, 3),
    ...Array.from({ length: 7 }, (_, i): Vec3 => [xm, top, z0 + 0.6 + ((z1 - z0 - 1.2) * i) / 6]),
    ...bend(z1, -1).reverse().slice(1, 3),
    ...down(z1),
  ]);
  // The links, laid flat on each flank: columns across the field, every other one half a link lower.
  const cols = 2;
  const field = [z0 + BAR + 0.2, z1 - BAR - 0.2];
  for (let c = 0; c < cols; c++) {
    const z = field[0] + ((field[1] - field[0]) * (c + 0.5)) / cols;
    let y = top - 0.3 - LINK[0] / 2 - (c % 2) * (PITCH / 2);
    let k = 0;
    // Down to a little past the foot: the free chain under it then starts clear of the touched faces.
    for (; y - LINK[0] / 2 > lo[1] - 1.5; y -= PITCH, k++) {
      for (const [x, s] of [
        [lo[0], -1],
        [hi[0], 1],
      ]) {
        // One link of two stands a hair further out: it lies over the one it threads.
        flat(o, x + s * (k % 2 ? 0.0 : 0.02), y, z, s);
      }
    }
    // Under the play space: the column hangs on as a free chain, two to four links.
    const end = y + PITCH - LINK[0] / 2;
    // Over Hell's crust (hell.ts) it ends 2.3 m clear of it: nothing drawn hangs where a runner walks.
    const n = Math.max(
      1,
      Math.min(2 + Math.floor(3 * rnd(c, 11)), Math.floor((end - LEVEL.crust - 2.3) / 3.9)),
    );
    // Its first link flat in the wall's plane like the relief's, the next across.
    chain(
      o,
      [xm, end + 0.2, z],
      [xm, end - n * 3.9, z],
      [4.4, 2.9, 0.2],
      undefined,
      0.9,
      1,
      [5, 5],
    );
  }
  // The sheet last: where the links and the frame cover it, its pixels fail the depth test unshaded.
  rbox(o, [lo[0] + SET, foot, lo[2] + SET], [hi[0] - SET, hi[1] - SET, hi[2] - SET], {
    seg: [1, 4, 14],
    paint: (q, edge) => {
      const burn = clamp((lo[1] - q[1]) / 2);
      return tone(blend(iron(q, 0.55 + 0.25 * edge), [0.45, 0.16, 0.06], 0.6 * burn), 1);
    },
    warp: q => {
      if (q[1] > lo[1] - 0.2) {
        return q;
      }
      // Under the play space the sheet is torn: its foot rises to `tear` under the box.
      const t = (lo[1] - 0.2 - q[1]) / (lo[1] - 0.2 - foot);
      return [q[0], lo[1] - 0.2 - t * (tear(q[2]) - 0.2), q[2]];
    },
  });
};
