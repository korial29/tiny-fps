// The hunters' machines in the boxes of the first fort's: a console with a claw of screens, racks of skulls fed by
// cables, racks of discs and spears, a core that hums under its ribs, a vent on a roof; the map they hunt by, in light.
import { BARRACKS, HQ, MESS, RADIO } from '../../../../shared/fort/data';
import type { Vec3 } from '../../../mesh';
import { ring, swept } from '../../../shape/rounded';
import { lamp, rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { turned } from '../walls';
import { blade, cable, forged, line, mark, plate, shield } from './alloy';
import type { Pt, To } from './alloy';
import { GLOW, PELT } from './data';
import { trunk } from './chest';
import { bone, skull } from './logs';

type Rect = { x0: number; x1: number; z0: number; z1: number };
export const within = ({ x0, x1, z0, z1 }: Rect, [x, z]: readonly number[]) =>
  x > x0 && x < x1 && z > z0 && z < z1;

/** The long faces of a piece one can see: not one against its room's wall. */
const free = (p: Piece): number[] => {
  const room = [BARRACKS, RADIO, HQ].find(r => within(r, p.at));
  return [-1, 1].filter(e => {
    const [x, , z] = p.to([0, 0, e * (p.w / 2 + 0.3)]);
    const { x0, x1, z0, z1 } = room ?? { x0: -99, x1: 99, z0: -99, z1: 99 };
    // The hall's own cross wall, north of its rack.
    const cross = room === HQ && z < -21.85 && z > -22.4;
    return within({ x0: x0 + 0.5, x1: x1 - 0.5, z0: z0 + 0.5, z1: z1 - 0.5 }, [x, z]) && !cross;
  });
};

/** The flying disc of his belt, open, `r` its reach: a hub, six blades, a ring of light. */
export const disc = (s: Stuff, to: To, r: number) => {
  const steel = forged(s, 1.5, to);
  rod(steel, [0, 0, 0.01], [0, 0, 0.07], r * 0.42, 8, r * 0.34);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const P = (o: number, t: number): Vec3 => [o * c - t * d, o * d + t * c, 0.035];
    blade(
      steel,
      [P(r * 0.35, 0), P(r * 0.75, r * 0.12), P(r, r * 0.42)],
      [r * 0.2, r * 0.17, 0],
      0.016,
      [0, 0, 1],
    );
  }
  const q = Array.from({ length: 7 }, (_, i): Pt => {
    const a = (i * Math.PI) / 3 + 0.5;
    return [r * 0.24 * Math.cos(a), r * 0.24 * Math.sin(a)];
  });
  line(s, to, q, 0.073, r * 0.05);
};

/** A spear, upright: a shaft of wood, a forged head, a thong of hide. */
export const spear = (s: Stuff, to: To, x: number, y0: number, y1: number, z: number) => {
  rod({ ...s.of('wood', 1.05), to }, [x, y0, z], [x, y1 - 0.35, z], 0.024, 5);
  blade(
    forged(s, 1.5, to),
    [
      [x, y1 - 0.42, z],
      [x, y1 - 0.22, z],
      [x, y1, z],
    ],
    [0.03, 0.065, 0],
    0.02,
    [0, 0, 1],
  );
  rod({ ...s.of('rust', 1.4, PELT), to }, [x, y1 - 0.5, z], [x, y1 - 0.38, z], 0.034, 5);
};

/** A body closed to the floor, its corners cut, ribs up it. */
const cabinet = (s: Stuff, { l, w, h, to }: Piece, top = h) => {
  slab(forged(s, 0.9, to), [-l / 2, 0, -w / 2], [l / 2, top, w / 2], 0.09);
};

/** The hunter's console: a slope of keys under a claw of panes, lines on each. */
const desk = (s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  cabinet(s, p, 0.95);
  for (const e of free(p)) {
    const side: To = turned(to, e, w / 2);
    for (let i = -1; i <= 1; i++) {
      plate(
        s,
        side,
        shield(0.4, 0.08, 0.85, 0.46, 0.08).map(([x, y]): Pt => [x + (i * l) / 3.1, y]),
        { deep: 0.03, cut: 0.03, light: 1.15 },
      );
      line(
        s,
        side,
        [
          [(i * l) / 3.1 - 0.25, 0.66],
          [(i * l) / 3.1 + 0.25, 0.66],
        ],
        0.033,
        0.03,
      );
    }
    // The panes, leaning in, a contour of the land, his four cells.
    for (let i = -1; i <= 1; i++) {
      const x = (i * l) / 3.1;
      const q: Pt[] = shield(0.5, 1.02, h - (i ? 0.14 : 0), 0.4, 0.1).map(([a, y]) => [a + x, y]);
      const pane: To = ([a, y, z]) => side([a, y, z - w / 2 + 0.02 - (y - 1) * 0.05]);
      plate(s, pane, q, { deep: 0.07, cut: 0.03, light: 0.55 });
      if (i) {
        for (let j = 0; j < 3; j++) {
          mark(s, pane, [x - 0.24 + 0.24 * j, 1.28], 0.2, i + j + 1, 0.075, 0.9);
        }
      } else {
        for (const [y, k] of [
          [1.18, 0.3],
          [1.32, 0.22],
          [1.45, 0.12],
        ]) {
          line(
            s,
            pane,
            [
              [x - k, y],
              [x - k * 0.3, y + 0.07],
              [x + k * 0.4, y + 0.02],
              [x + k, y + 0.09],
            ],
            0.075,
            0.022,
            0.9,
          );
        }
      }
    }
  }
  skull(s, ([a, b, c]) => to([l / 2 - 0.42 + a, 1.15 + b, c]), 0.42);
};

/** What shows of a rack from its ends. */
const ends = (s: Stuff, { l, w, h, to }: Piece) => {
  // Its ends: a hide thrown over, a mark, a line.
  for (const e of [-1, 1]) {
    const end: To = ([x, y, z]) => to([e * (l / 2 + z), y, -e * x]);
    slab(
      { ...s.of(e > 0 ? 'rust' : 'sack', 1.4, PELT), to: end },
      [-w / 2 + 0.02, h * 0.62, -0.18],
      [w / 2 - 0.02, h + 0.02, 0.02],
      0.03,
    );
    mark(s, end, [0, h * 0.42], Math.min(0.5, w * 0.55), e + 2, 0.005);
    line(
      s,
      end,
      [
        [-w * 0.3, h * 0.2],
        [w * 0.3, h * 0.2],
      ],
      0.005,
    );
  }
};

/** Skulls on a forged rack, a cable into each, a tube of light by it. */
const rack = (s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  cabinet(s, p, 0.42);
  slab(forged(s, 0.75, to), [-l / 2, 0.4, -0.05], [l / 2, h, 0.05], 0.03);
  slab(forged(s, 1.1, to), [-l / 2, h - 0.14, -w / 2], [l / 2, h, w / 2], 0.06);
  ends(s, p);
  const n = Math.max(2, Math.round(l / 0.85));
  for (let i = 0; i <= n; i++) {
    const x = -l / 2 + 0.06 + ((l - 0.12) * i) / n;
    slab(
      forged(s, 1.15, to),
      [x - 0.05, 0.4, -w / 2 + 0.03],
      [x + 0.05, h - 0.1, w / 2 - 0.03],
      0.02,
    );
  }
  for (const e of free(p)) {
    const side: To = turned(to, e, 0.05);
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + (l * (i + 0.5)) / n;
      const k = 0.62 + 0.14 * chance(p.at[0] + i, p.at[1]);
      skull(s, ([a, b, c]) => side([x + a, 1.02 + b, c + 0.02]), k);
      cable(s, side([x + 0.05, 1.2, 0.05]), side([x + 0.24, h - 0.12, 0.12]), 0.05, 0.02, 2);
      line(
        s,
        side,
        [
          [x - 0.3, 0.62],
          [x - 0.3, h - 0.3],
        ],
        w / 2 - 0.03,
        0.025,
        0.8,
      );
    }
  }
};

/** Discs over spears, on a frame of wood and alloy. */
const arsenal = (s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  cabinet(s, p, 0.3);
  slab(
    { ...s.of('wood', 0.8), to },
    [-l / 2 + 0.06, 0.28, -0.06],
    [l / 2 - 0.06, h - 0.02, 0.06],
    0.02,
  );
  for (const x of [-l / 2 + 0.08, l / 2 - 0.08]) {
    slab(forged(s, 1.1, to), [x - 0.08, 0.2, -w / 2 + 0.04], [x + 0.08, h, w / 2 - 0.04], 0.04);
  }
  ends(s, p);
  for (const y of [0.62, h - 0.2]) {
    slab(forged(s, 1.1, to), [-l / 2 + 0.1, y - 0.04, -0.2], [l / 2 - 0.1, y + 0.04, 0.2], 0.02);
  }
  for (const e of free(p)) {
    const side: To = turned(to, e, 0.06);
    const n = Math.round((l - 0.5) / 0.55);
    for (let i = 0; i <= n; i++) {
      const x = -l / 2 + 0.3 + ((l - 0.6) * i) / n;
      if (i % 2) {
        disc(s, ([a, b, c]) => side([x + a, 1.08 + b, c + 0.02]), 0.3);
      } else {
        spear(s, side, x, 0.3, h + 0.12, 0.1);
      }
    }
  }
};

/** A core under ribs: a forged drum in a cage of blades, a slit of light round it, cables to the ground. */
const core = (s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  slab(forged(s, 0.85, to), [-l / 2, 0, -w / 2], [l / 2, 0.32, w / 2], 0.1);
  const r = Math.min(l, w) / 2 - 0.14;
  const n = Math.max(1, Math.round(l / (2 * r + 0.3)));
  for (let i = 0; i < n; i++) {
    const x = n > 1 ? -l / 2 + r + 0.14 + ((l - 2 * r - 0.28) * i) / (n - 1) : 0;
    swept(
      forged(s, 1, to),
      ring(x, 0, r, 10),
      [
        [0, 0.3],
        [0, h * 0.42],
        [-0.12, h * 0.46],
        [-0.12, h * 0.6],
        [0, h * 0.64],
        [-0.05, h * 0.86],
        [-r * 0.55, h],
      ],
      true,
    );
    // The slit's fire, dim.
    ringOf(s, to, [x, h * 0.53], r - 0.11, 10);
    for (let j = 0; j < 4; j++) {
      const a = Math.PI / 4 + (j * Math.PI) / 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const P = (o: number, y: number): Vec3 => [x + o * c, y, o * d];
      blade(
        forged(s, 1.2, to),
        [P(r + 0.1, 0.25), P(r + 0.12, h * 0.6), P(r * 0.45, h + 0.02)],
        [0.12, 0.1, 0],
        0.07,
        [-d, 0, c],
      );
    }
  }
  // Bones lashed to its foot, as he does with all he owns.
  for (const e of [-1, 1]) {
    rod(
      bone(s, 1, to),
      [-l / 2 + 0.1, 0.38, e * (w / 2 - 0.08)],
      [l / 2 - 0.1, 0.38, e * (w / 2 - 0.08)],
      0.05,
      5,
      0.03,
    );
  }
};

/** A band of light, dim, round (x, y) in a piece's frame. */
const ringOf = (s: Stuff, to: To, [x, y]: Pt, r: number, n: number) => {
  const { out } = s.of('iron');
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i * 2 * Math.PI) / n, ((i + 1) * 2 * Math.PI) / n];
    const P = (t: number, v: number): Vec3 => [x + r * Math.cos(t), y + v, r * Math.sin(t)];
    lamp(
      out,
      [P(a, -0.025), P(b, -0.025), P(b, 0.025), P(a, 0.025)],
      [x, y, 0],
      GLOW.map(c => c * 0.8),
      to,
    );
  }
};

/** A roof's vent: a low cowl of blades about a dim throat. */
const vent = (s: Stuff, { l, w, h, to }: Piece) => {
  slab(forged(s, 0.9, to), [-l / 2, 0, -w / 2], [l / 2, h * 0.5, w / 2], 0.12);
  slab(
    { ...s.of('sack', 1.3, PELT), to },
    [-l / 2 - 0.01, h * 0.12, -w / 2 - 0.01],
    [l / 2 + 0.01, h * 0.34, w / 2 + 0.01],
    0.04,
  );
  const r = Math.min(l, w) / 2 - 0.1;
  swept(forged(s, 1.1, to), ring(0, 0, r, 10), [
    [0, h * 0.48],
    [-0.1, h * 0.8],
    [0, h],
    [-0.14, h],
    [-0.3, h * 0.7],
  ]);
  rod({ ...s.of('soot', 0.4), to }, [0, h * 0.5, 0], [0, h * 0.74, 0], r - 0.2, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    blade(
      forged(s, 1.3, to),
      [
        [0, h * 0.8, 0],
        [c * r * 0.5, h * 0.84, d * r * 0.5],
        [c * (r - 0.12), h * 0.88, d * (r - 0.12)],
      ],
      [0.05, 0.16, 0],
      0.03,
      [0.2 * d, 1, -0.2 * c],
    );
  }
};

/** Which machine a box holds: by the room it is in, on a roof or in the yard. */
export const machine = (out: number[], s: Stuff, p: Piece) => {
  const up = p.to([0, 0, 0])[1];
  if (up >= BARRACKS.top) {
    vent(s, p);
  } else if (within(RADIO, p.at)) {
    desk(s, p);
  } else if (within(BARRACKS, p.at)) {
    arsenal(s, p);
  } else if (within(MESS, p.at)) {
    trunk(out, s, p);
  } else if (within(HQ, p.at)) {
    (p.l > 2.8 ? rack : arsenal)(s, p);
  } else {
    core(s, p);
  }
};
