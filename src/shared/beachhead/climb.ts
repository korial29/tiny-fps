// The cliffs' boxes and the three climbs up them (the user, 2026-12-22: "a platforming game on the
// cliff's rocks to climb up to the summit"). Each wall of the cliffs (cliff.ts) is boxes along z;
// in each bay columns of rock stand against each wall, a way up from one ledge to the next: the easy
// one three moves (a pull up, a jump onto the next, over a gap or not, a pull onto the ledge), the
// hard one, on three of the four walls, two (a double jump onto a tall column, a pull). A slip falls
// on the ledge below, never further. The ledges are the rests, out of both guns' arcs. The legs are
// flown with the real physics (climb.test.ts); the bots' mesh links the touching columns by itself
// and takes the others from JUMPS (WorldDef.jumps). No DOM, no Node API.
import { STONE } from '../beach/constants';
import { box, ghost } from '../beach/boxes';
import { leap, type Leg, type P } from '../routes/legs';
import type { Brush } from '../world';
import { BAY, face, LIP_Y, topOf, WALLS } from './cliff';
import { BUNKERS, FRAME, type Vec3 } from './frame';
import { gy } from './ground';

/** Metres along z of one of the walls' boxes at its narrowest (like ones are merged), and the grid their faces are laid on. */
const [STRIP, GRID] = [0.5, 8];
/** Metres the lip stands over the highest ground behind it: the bots' mesh then takes its edge as rock, not as a slope. */
const PROUD = 0.03;

/** The walls, the lowest first. */
const LEVELS = Array.from({ length: WALLS }, (_, k) => k);

const snap = (v: number) => Math.round(v * GRID) / GRID;

/** Where the ground behind the lip is up on the clifftop over the strip z0 to z1: the boxes run back to there. */
const backOf = (z0: number, z1: number): number => {
  let x = face((z0 + z1) / 2, WALLS - 1) + 11;
  while ([z0, (z0 + z1) / 2, z1].every(z => gy(x - 0.25, z) > LIP_Y - 0.2)) {
    x -= 0.25;
  }
  return snap(x + 0.1);
};

/** Where the rock's top meets the clifftop's ground at z: the drawing's (client/beachhead/cliff.ts). */
export const backAt = (z: number): number => backOf(z - 0.5, z + 0.5) + 0.4;

/**
 * Whether strip `i` of wall `k` is a bound to bodies (Brush.sheer: endless to a body, its own height
 * to a bolt and to sight): the rock over the lower ledge before each bunker's slit, `FRONT` m either side of its
 * middle, as far as its wire. Nobody stands nor hangs before a gun; bots that dropped on that ledge never got off it.
 */
const FRONT = 8;
const shut = (i: number, k: number): boolean =>
  k > 0 && BUNKERS.some(([, bz]) => Math.abs(-4 + (i + 0.5) * STRIP - bz) < FRONT);

/** The walls' boxes: a row a wall, each from its face into the next one's, the top one's to the clifftop's ground. */
const ROCK: Brush[] = (() => {
  const out: Brush[] = [];
  const n = (FRAME.wide + 8) / STRIP;
  const rows = Array.from({ length: n }, (_, i) => {
    const [z0, z1] = [-4 + i * STRIP, -4 + (i + 1) * STRIP];
    const xs = LEVELS.map(k => snap(face((z0 + z1) / 2, k)));
    return [...xs, backOf(z0, z1)];
  });
  const tops = rows.map((_, i) => LEVELS.map(k => snap(topOf(-4 + (i + 0.5) * STRIP, k))));
  for (let k = 0; k < WALLS; k++) {
    for (let i = 0; i < n;) {
      let j = i + 1;
      while (
        j < n &&
        // The lip follows the ground behind it: pieces of 2 m at most.
        (k < WALLS - 1 || (j - i) * STRIP < 2) &&
        rows[j][k] === rows[i][k] &&
        rows[j][k + 1] === rows[i][k + 1] &&
        tops[j][k] === tops[i][k] &&
        shut(j, k) === shut(i, k)
      ) {
        j++;
      }
      const [z0, z1] = [-4 + i * STRIP, -4 + j * STRIP];
      const x0 = rows[i][k];
      const x1 = k === WALLS - 1 ? rows[i][WALLS] : rows[i][k + 1] + 0.5;
      let top = tops[i][k];
      if (k === WALLS - 1) {
        for (let x = x0; x <= x1; x += 0.25) {
          for (let z = z0; z <= z1; z += STRIP) {
            top = Math.max(top, gy(x, z) + PROUD);
          }
        }
        top = Math.min(top, LIP_Y + 0.35);
      }
      const b = ghost(box(x0, 0, z0, x1, top, z1, STONE));
      out.push(shut(i, k) ? { ...b, sheer: true, slick: true } : b);
      i = j;
    }
  }
  return out;
})();

/** A column: its footprint, its top, its wall (0 the lowest) and which move of the climb it is. */
export interface Column {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  top: number;
  wall: number;
  tall?: boolean;
}

/**
 * A climb's columns in its bay, by wall: along z from the bay's `from`, `deep` m out from the wall.
 * `a` and `b` are the easy way's two (z0, z1; `b` touches `a` or stands a gap off it), `tall` the
 * hard way's one.
 */
interface Rung {
  a: P;
  b: P;
  tall?: P;
}
const DEEP = 2.6;
/**
 * How far under its wall's top a column stands: `b`, `a` and the tall one. A move is a jump of at
 * most 1.6 m (1.7 m is the most a body lands on) or a pull up of at least 2.1 m: between the two
 * the hands find no hold, for the hanging feet (HANG_H, 2 m) would be in the rock jumped from.
 */
const [UNDER_B, UNDER_A, UNDER_TALL] = [2.25, 3.75, 2.625];
/**
 * The third wall's easy pair touches: over a gap that high the bots missed the jump and went from
 * climb to climb for minutes (2026-12-22). The side climbs, along z from their bay's outer end; the
 * north one is its mirror image.
 */
const SIDE: Rung[] = [
  { a: [1, 4], b: [6, 8.6] },
  { a: [12.6, 15.2], b: [10, 12.6], tall: [4.6, 7.4] },
  { a: [0.6, 3.4], b: [3.4, 6], tall: [11.4, 14.2] },
  { a: [10.2, 12.8], b: [7.6, 10.2], tall: [1.8, 4.6] },
];
/** The middle one. */
const MIDDLE: Rung[] = [
  { a: [7, 9.6], b: [9.6, 12.2] },
  { a: [18.4, 21.2], b: [13.6, 16.4], tall: [7, 9.8] },
  { a: [3.4, 6.2], b: [6.2, 8.8], tall: [15.4, 18.2] },
  { a: [15.6, 18.2], b: [13, 15.6], tall: [5.6, 8.4] },
];

/** One climb: its columns, its foot on the sand, and its two ways up as legs from there. */
export interface Climb {
  columns: Column[];
  foot: Vec3;
  easy: Leg[];
  /** The hard way, the easy one where a wall has no tall column. */
  hard: Leg[];
  /** The clifftop where it arrives. */
  top: Vec3;
  /**
   * Its jumps from a wall's first column onto the second, for the bots' mesh. The tall columns get none: a ninja bot
   * overshoots their narrow top again and again (2026-12-22), so the bots take the easy way.
   */
  jumps: { from: Vec3; legs: Leg[] }[];
}

const go = (x: number, z: number, y: number): Leg => ({ k: 'go', to: [x, z], y, sprint: false });

const climbOf = (rungs: Rung[], tops: number[], z: (u: number) => number): Climb => {
  const columns: Column[] = [];
  const [easy, hard]: Leg[][] = [[], []];
  const jumps: Climb['jumps'] = [];
  const jump = (l: Leg, y: number) =>
    l.k === 'leap' && jumps.push({ from: [l.at[0], y, l.at[1]], legs: [l] });
  const mid = ([p, q]: P) => z((p + q) / 2);
  const foot: Vec3 = [BAY.x[0] - 5, 0, mid(rungs[0].a)];
  foot[1] = gy(foot[0], foot[2]);
  rungs.forEach(({ a, b, tall }, k) => {
    const wall = BAY.x[k];
    const under = k ? tops[k - 1] : gy(wall - DEEP - 1, mid(a));
    const col = (p: P, down: number, t = false): Column => {
      const [z0, z1] = [z(p[0]), z(p[1])];
      const c = {
        x0: wall - DEEP,
        z0: Math.min(z0, z1),
        x1: wall,
        z1: Math.max(z0, z1),
        top: snap(tops[k] - down),
        wall: k,
        ...(t ? { tall: true } : {}),
      };
      columns.push(c);
      return c;
    };
    const [ca, cb] = [col(a, UNDER_A), col(b, UNDER_B)];
    // `on` is off the wall by more than the hands' reach of it: nearer, a jump along it runs along it.
    const [front, on, y] = [wall - DEEP, wall - 1.5, tops[k]];
    // Up onto the first from its ledge, along the wall onto the second, onto the next ledge.
    const s = Math.sign(mid(b) - mid(a));
    const [ea, eb] = s > 0 ? [ca.z1, cb.z0] : [ca.z0, cb.z1];
    const gap = Math.abs(eb - ea);
    const up: Leg[] = [
      go(front - 1.2, mid(a), under),
      leap([front - 0.9, mid(a)], [on, mid(a)], ca.top, { sprint: false }),
      go(on, mid(a), ca.top),
      leap([on, ea - s * (gap > 0.1 ? 0.35 : 0.9)], [on, eb + s * 0.9], cb.top, { sprint: false }),
      go(on, mid(b), cb.top),
      leap([wall - 1, mid(b)], [wall + 0.9, mid(b)], y, { sprint: false }),
    ];
    easy.push(...up);
    // The touching pairs too: the mesh's own hop ends at the block's edge, where a bot that came
    // close stood against it for minutes (2026-12-22).
    jump(up[3], ca.top);
    if (tall) {
      const c = col(tall, UNDER_TALL, true);
      hard.push(
        go(front - 1.4, mid(tall), under),
        leap([front - 1.1, mid(tall)], [on, mid(tall)], c.top, { sprint: false, double: 20 }),
        go(on, mid(tall), c.top),
        leap([wall - 1, mid(tall)], [wall + 0.9, mid(tall)], y, { sprint: false }),
      );
    } else {
      hard.push(...up);
    }
  });
  const last = easy[easy.length - 1].to;
  return { columns, foot, easy, hard, jumps, top: [last[0] + 1, LIP_Y, last[1]] };
};

/** Where the side bays start along z, from the beach's end, and the middle one. */
const [SIDE_Z, MIDDLE_Z] = [7.6, 48];
/** The three climbs, in the order of GULLIES: south, middle, north. */
export const CLIMBS: Climb[] = [
  climbOf(SIDE, BAY.tops[0], u => SIDE_Z + u),
  climbOf(MIDDLE, BAY.tops[1], u => MIDDLE_Z + u),
  climbOf(SIDE, BAY.tops[2], u => FRAME.wide - SIDE_Z - u),
];

/** Every box of the cliffs. */
export const CLIFFS: Brush[] = [
  ...ROCK,
  ...CLIMBS.flatMap((c, i) =>
    c.columns.map(({ x0, z0, x1, z1, top, wall }) =>
      ghost(box(x0, wall ? BAY.tops[i][wall - 1] - 0.5 : 0, z0, x1, top, z1, STONE)),
    ),
  ),
];

/** The height of the boxes of wall `k` at z. */
const deck = (z: number, k: number) =>
  snap(topOf(-4 + (Math.floor((z + 4) / STRIP) + 0.5) * STRIP, k));
/**
 * The ways off the four shoulders, 6 m under the lip, for whoever fell on one from the clifftop: a
 * jump over the cleft beside it, toward the bay's upper ledge and the climb's last wall. x and z of
 * each one's take-off and landing.
 */
const ACROSS: [P, P][] = [
  [
    [96.8, 26.6],
    [100.6, 23],
  ],
  [
    [95.6, 45.4],
    [96, 49],
  ],
  [
    [97.4, 74.8],
    [100.6, 71],
  ],
  [
    [97, 93.4],
    [100.6, 97],
  ],
];
export const WAYS_OFF: Climb['jumps'] = ACROSS.map(([at, to]) => ({
  from: [at[0], deck(at[1], 2), at[1]],
  legs: [leap(at, to, deck(to[1], 2), { sprint: false, double: 16 })],
}));

/** The jumps the bots' mesh has no link for (WorldDef.jumps, nav/build.ts): the climbs', and off the shoulders. */
export const JUMPS = [...CLIMBS.flatMap(c => c.jumps), ...WAYS_OFF];
