// The Hyoko's curtain wall, its drums and its watchtowers (yagura): plaster in timber on fitted stone, under
// tiles and snow. The lamps' heads and pivots stay the first fort's.
import type { Stretch } from '../../../../shared/fort/curtain';
import { CRACKED, DRUMS, TOWERS, WALL } from '../../../../shared/fort/data';
import type { Tower } from '../../../../shared/fort/towers';
import { towerTo } from '../../../../shared/fort/towers';
import { arc, lid, ring, roundBox, swept, tube } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import type { Vec3 } from '../../../mesh';
import { BACKS } from '../../curtain';
import { FOOT, ROUND } from '../../data';
import type { Face } from '../../house';
import type { Stuff } from '../../stuff';
import { front, placed } from '../../towers';
import { onFace, paced, upright } from '../walls';
import { snowInk } from './data';
import { ridge, tiled } from './roofs';

/** How far the coping hangs out, over a man's head; the west wall's less, over the climb's cornice. */
const HANG = 0.46;
const CLIMB = 0.17;

/** The beam along a face, over a man's head. */
const tie = (s: Stuff, at: Face, a: number, b: number) =>
  slab({ ...s.of('wood', 0.8), to: onFace(at) }, [a, 4.55, -0.02], [b, 4.75, 0.07], 0.03);

export const stretch = (s: Stuff, { along, c, a, b, y }: Stretch) => {
  const x = along === 'x';
  const plan = x
    ? roundBox(a - 0.02, b + 0.02, c - 0.5, c + 0.5, 0)
    : roundBox(c - 0.5, c + 0.5, a - 0.02, b + 0.02, 0);
  const o = !x && c < 0 ? CLIMB : HANG;
  const { top } = WALL;
  // The tiles, gabled along the wall; their snow.
  swept(s.of('wood', 0.7), plan, [
    [0, top - 0.5],
    [o - 0.04, top - 0.3],
  ]);
  swept(
    s.of('iron', 1),
    plan,
    [
      [o - 0.04, top - 0.3],
      [o, top - 0.26],
      [o, top - 0.16],
      [0, top + 0.14],
    ],
    true,
  );
  swept(
    s.own(...snowInk),
    plan,
    [
      [o * 0.55, top - 0.03],
      [o * 0.52, top + 0.07],
      [0, top + 0.24],
      [-0.3, top + 0.36],
    ],
    true,
  );
  // Iron thorns along the ridge in the wire's place: nobody goes over.
  const P = (d: number, h: number, off: number): Vec3 => (x ? [d, h, c + off] : [c + off, h, d]);
  const iron = s.of('soot', 1.5);
  for (let d = a + 0.3; d < b; d += 0.62) {
    for (const e of [-1, 1]) {
      rod(iron, P(d, top + 0.3, 0.1 * e), P(d + 0.1 * e, top + 0.86, 0.34 * e), 0.035, 3, 0);
    }
  }
  for (const way of [-1, 1] as const) {
    tie(s, { x, f: c + way * 0.5, way }, a, b);
  }
  if (y !== 0) {
    return;
  }
  swept(
    s.of('bunker', 0.9),
    plan,
    FOOT.map(([p, h]) => [p, h * 1.5] as const),
  );
  // A drift of snow against it.
  swept(s.own(...snowInk), plan, [
    [0.3, 0],
    [0.24, 0.07],
    [0.15, 0.16],
    [0.1, 0.2],
  ]);
  const n = Math.max(1, Math.round((b - a) / 2.8));
  for (const way of [-1, 1] as const) {
    const at: Face = { x, f: c + way * 0.5, way };
    const k: Ink = { ...s.of('wood', 0.8), to: onFace(at) };
    const hidden = (u: number) =>
      way * c < 0 && BACKS.some(q => q[0] === along && c < 0 && u > q[1] && u < q[2]);
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * (i + 0.5)) / n;
      if (!hidden(u)) {
        upright(k, () => slab(k, [u - 0.13, 0.9, -0.02], [u + 0.13, top - 0.35, 0.09], 0.03));
      }
    }
  }
};

/** The drift goes on, low, before the cracked stretch. */
export const drift = (_: number[], s: Stuff) =>
  swept(s.own(...snowInk), roundBox(WALL.half, WALL.out, CRACKED.z0, CRACKED.z1, 0), [
    [0.3, 0],
    [0.23, 0.05],
    [0.16, 0.09],
  ]);

/** The drums: stone, a plastered head, a round tiled hat. */
export const drum = (s: Stuff, { x, z, half }: { x: number; z: number; half?: boolean }) => {
  const { r, top } = DRUMS;
  const plan = half ? arc(x, z, r, Math.PI / 2, 1.5 * Math.PI, ROUND / 2) : ring(x, z, r, ROUND);
  swept(s.of('bunker', 0.9), plan, [
    [0.14, 0],
    [0.1, 0.6],
    [0, 2],
    [-0.05, 3.6],
  ]);
  swept(s.of('wood', 0.8), plan, [
    [-0.05, 3.6],
    [0.06, 3.64],
    [0.06, 3.84],
    [-0.05, 3.88],
  ]);
  swept(s.of('wall', 1), plan, [
    [-0.05, 3.88],
    [-0.05, top - 0.5],
  ]);
  hat(s, plan, top - 0.5, 0.5, 1.9);
};

/** A round roof: its eave at `y`, `o` out, `h` high. */
const hat = (s: Stuff, plan: Rim[], y: number, o: number, h: number) => {
  swept(s.of('wood', 0.7), plan, [
    [-0.1, y + 0.1],
    [o - 0.05, y],
  ]);
  swept(s.of('iron', 1), plan, [
    [o - 0.05, y],
    [o, y + 0.05],
    [o, y + 0.16],
    [o - 0.5, y + 0.36],
  ]);
  swept(
    s.own(...snowInk),
    plan,
    [
      [o - 0.36, y + 0.3],
      [o - 0.42, y + 0.44],
      [-0.6, y + 0.4 + h * 0.3],
      [-1.2, y + 0.4 + h * 0.58],
      [-1.75, y + 0.4 + h],
    ],
    true,
  );
};

/** A watchtower: a stone shaft, a railed platform, a square roof with its corners up. */
export const yagura = (s: Stuff, t: Tower) => {
  const { r, top, w, rail, thick, eaves } = TOWERS;
  const to = towerTo(t);
  const [stone, timber] = [s.of('bunker', 0.95), s.of('wood', 0.85)];
  swept(stone, front(t, -r), [
    [0.14, 0],
    [0.08, 0.8],
    [-0.04, 2.2],
    [-0.1, 4.1],
  ]);
  swept(timber, front(t, -r), [
    [-0.1, 4.1],
    [0.04, 4.2],
    [0.04, 4.42],
    [-0.02, 4.46],
    [0.13, 4.7],
    [0.13, 4.95],
    [0, 5],
  ]);
  const back = placed(t, [[-r, -r, 0, 0]]);
  lid(s.of('wood', 0.75), [...front(t, -r), ...back], top + 0.002);
  const wall = front(t, w - r);
  swept(s.of('wall', 0.95), wall, [
    [0, top],
    [0, top + rail - 0.1],
  ]);
  swept(timber, wall, [
    [0, top + rail - 0.12],
    [0.08, top + rail - 0.08],
    [0.08, top + rail + 0.05],
    [-thick - 0.05, top + rail + 0.05],
    [-thick - 0.05, top + rail - 0.1],
    [-thick, top + rail - 0.12],
    [-thick, top],
  ]);
  for (const [x, z, n, m] of paced(wall, 0.85)) {
    tube(
      timber,
      [
        [x + 0.01 * n, top, z + 0.01 * m],
        [x + 0.01 * n, top + rail, z + 0.01 * m],
      ],
      0.07,
      6,
    );
  }
  // Four posts under the roof, tied by a beam.
  const p = r - thick / 2;
  const posts: [number, number][] = [
    [p * 0.81, p * 0.59],
    [-p * 0.81, p * 0.59],
    [p, -r + 0.2],
    [-p, -r + 0.2],
  ];
  for (const [a, b] of posts) {
    tube(timber, [to([a, top + 0.9, b]), to([a, eaves + 0.1, b])], 0.1, 8);
  }
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [1, 3],
  ]) {
    tube(
      timber,
      [to([posts[i][0], eaves - 0.25, posts[i][1]]), to([posts[j][0], eaves - 0.25, posts[j][1]])],
      0.07,
      6,
    );
  }
  const [x, , z] = to([0, 0, 0]);
  const q = { x0: x - r, x1: x + r, z0: z - r, z1: z + r };
  tiled(s, q, {
    y: eaves + 0.04,
    out: 0.85,
    lift: 0.5,
    rows: [
      [0, 0, eaves + 0.62, 0.15],
      [0.8, 0.8, eaves + 1.1],
      [1, r - 0.02, eaves + 2],
    ],
    step: 0.45,
    closed: r - 0.02,
  });
  ridge(s, [x - 1, eaves + 2.05, z], [x + 1, eaves + 2.05, z], 0.13);
};
