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
import { BAY, face, HORN_X, hornBack, JOINTS, LIP_Y, topOf, WALLS } from './cliff';
import { BUNKERS, FRAME, type Vec3 } from './frame';
import { surface } from './ground';

/**
 * Metres along z of one of the walls' boxes at its narrowest and its widest, and the most the rock's
 * faces and ledges move over one: the boxes follow the rock's facets (cliff.ts), narrow where these
 * turn away and wide where they are flat.
 */
const STRIP = { least: 0.25, most: 1, move: 0.2 };
/** Metres past the beach's ends the strips start and stop: behind the headlands' face (heads.ts). */
export const ENDS = 10;
const GRID = 8;
/** Metres the lip stands over the highest ground behind it: the bots' mesh then takes its edge as rock, not as a slope. */
const PROUD = 0.03;

/** The walls, the lowest first. */
const LEVELS = Array.from({ length: WALLS }, (_, k) => k);

const snap = (v: number) => Math.round(v * GRID) / GRID;

/** Where the ground behind the lip is up on the clifftop over the strip z0 to z1: the boxes run back to there. */
const backOf = (z0: number, z1: number): number => {
  let x = face((z0 + z1) / 2, WALLS - 1) + 11;
  while ([z0, (z0 + z1) / 2, z1].every(z => surface(x - 0.25, z) > LIP_Y - 0.2)) {
    x -= 0.25;
  }
  return snap(x + 0.1);
};

/**
 * Whether strip `i` of wall `k` is a bound to bodies (Brush.sheer: endless to a body, its own height
 * to a bolt and to sight): the rock over the lower ledge before each bunker's slit, `FRONT` m either side
 * of its middle, as wide as the casemate between its horns (cliff.ts HORN_X). Nobody stands nor hangs before a gun.
 */
const FRONT = 5.5;
const shut = (z: number, k: number): boolean =>
  k > 0 && BUNKERS.some(([, bz]) => Math.abs(z - bz) < FRONT);

/** How far over the clifftop a lip's rock is a crest of its own, cut at HORN_X or `deep` m back. */
export const CREST = { over: 0.4, deep: 2.2 };

/** A strip of the cliffs, along z from z0 to z1: each wall's face and top, how far back a crest runs (0: none), and where and how high the lip's rock meets the clifftop. */
export interface Row {
  z0: number;
  z1: number;
  x: number[];
  top: number[];
  crest: number;
  back: number;
  deck: number;
}
/** Where the strips end: at each joint of the rock and bound, else where the rock has moved by STRIP.move. */
const strips = (): P[] => {
  const cuts = [...JOINTS, ...BUNKERS.flatMap(([, z]) => [z - FRONT, z + FRONT])];
  const out: P[] = [];
  const at = (z: number) => LEVELS.flatMap(k => [face(z, k), topOf(z, k)]);
  for (let z = -ENDS; z < FRAME.wide + ENDS;) {
    const from = at(z + 0.01);
    let end = z + STRIP.least;
    while (
      end < FRAME.wide + ENDS &&
      end - z < STRIP.most &&
      !cuts.includes(end) &&
      at(end + STRIP.least - 0.01).every((v, i) => Math.abs(v - from[i]) < STRIP.move)
    ) {
      end += STRIP.least;
    }
    out.push([z, end]);
    z = end;
  }
  return out;
};
/** The strips from the beach's south end to its north one: the boxes below, and the drawing (client/beachhead/cliff.ts). */
export const ROWS: Row[] = strips().map(([z0, z1]) => {
  const z = (z0 + z1) / 2;
  const x = LEVELS.map(k => snap(face(z, k)));
  const top = LEVELS.map(k => snap(topOf(z, k)));
  const lip = x[WALLS - 1];
  const back = Math.max(backOf(z0, z1), lip + 1);
  // The lip stands over the ground behind it, which it follows.
  let deck = LIP_Y;
  for (let u = lip; u <= back; u += 0.25) {
    deck = Math.max(deck, surface(u, z0) + PROUD, surface(u, z1) + PROUD);
  }
  deck = Math.min(deck, LIP_Y + 0.35);
  const crest =
    top[WALLS - 1] > LIP_Y + CREST.over
      ? Math.max(hornBack(z) ? snap(hornBack(z)) : HORN_X, lip + CREST.deep)
      : 0;
  return {
    z0,
    z1,
    x,
    top: [...top.slice(0, -1), crest ? top[WALLS - 1] : deck],
    crest,
    back,
    deck,
  };
});

/** The walls' boxes: a row a wall, each from its face into the next one's, the top one's to the clifftop's ground. */
const ROCK: Brush[] = (() => {
  const out: Brush[] = [];
  /** Boxes over the runs of like strips: `of` gives a strip's x0, x1 and top, or nothing. */
  const runs = (of: (r: Row) => [number, number, number] | undefined, k: number) => {
    for (let i = 0; i < ROWS.length;) {
      const a = of(ROWS[i]);
      let j = i + 1;
      while (
        j < ROWS.length &&
        String(of(ROWS[j])) === String(a) &&
        shut(ROWS[j].z0 + 0.01, k) === shut(ROWS[i].z0 + 0.01, k)
      ) {
        j++;
      }
      if (a) {
        const b = ghost(box(a[0], 0, ROWS[i].z0, a[1], a[2], ROWS[j - 1].z1, STONE));
        const z = (ROWS[i].z0 + ROWS[i].z1) / 2;
        // A horn's rock (the last of the lip's) gives no hold: its top is over a jump and out of reach.
        const horn = k === WALLS - 1 && a[2] > LIP_Y + 2;
        out.push(
          shut(z, k) ? { ...b, sheer: true, slick: true } : horn ? { ...b, slick: true } : b,
        );
      }
      i = j;
    }
  };
  for (let k = 0; k < WALLS - 1; k++) {
    runs(r => [r.x[k], r.x[k + 1] + 0.5, r.top[k]], k);
  }
  const lip = WALLS - 1;
  runs(r => [r.x[lip], r.back, r.deck], lip);
  runs(r => (r.crest ? [r.x[lip], r.crest, r.top[lip]] : undefined), lip);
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
 * `a` and `b` are the easy way's two (z0, z1; `b` stands a gap off `a`), `tall` the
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
 * Most easy pairs stand 0.6 m apart, too near to fall between: over 2 m the bots missed the third
 * wall's jump, and touching they took the mesh's own hop, which ends at the block's edge, and stood
 * against it for minutes (2026-12-22). The side climbs, along z from their bay's outer end; the
 * north one is its mirror image.
 */
const SIDE: Rung[] = [
  { a: [1, 4], b: [6, 8.6] },
  { a: [12.9, 15.2], b: [10, 12.3], tall: [4.6, 7.4] },
  { a: [0.6, 3.1], b: [3.7, 6], tall: [11.4, 14.2] },
  { a: [10.5, 12.8], b: [7.6, 9.9], tall: [1.8, 4.6] },
];
/** The middle one. */
const MIDDLE: Rung[] = [
  { a: [7, 9.3], b: [9.9, 12.2] },
  { a: [18.4, 21.2], b: [13.6, 16.4], tall: [7, 9.8] },
  { a: [3.4, 5.9], b: [6.5, 8.8], tall: [15.4, 18.2] },
  { a: [15.9, 18.2], b: [13, 15.3], tall: [5.6, 8.4] },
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
  foot[1] = surface(foot[0], foot[2]);
  rungs.forEach(({ a, b, tall }, k) => {
    const wall = BAY.x[k];
    const under = k ? tops[k - 1] : surface(wall - DEEP - 1, mid(a));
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
      leap([on, ea - s * (gap > 1 ? 0.35 : 0.8)], [on, eb + s * 0.9], cb.top, { sprint: false }),
      go(on, mid(b), cb.top),
      leap([wall - 1, mid(b)], [wall + 0.9, mid(b)], y, { sprint: false }),
    ];
    easy.push(...up);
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

/** The strip at z. */
export const rowAt = (z: number): Row => ROWS.find(r => z < r.z1) ?? ROWS[ROWS.length - 1];
/** The height of the rock over wall `k` at z. */
const ledgeAt = (z: number, k: number) => rowAt(z).top[k];
/**
 * The ways off the four shoulders, 12 m under the horns, for whoever fell on one: a jump over the
 * chimney beside it, toward the bay's upper ledge. x and z of each one's take-off and landing.
 */
const ACROSS: [P, P][] = [
  [
    [96, 26.8],
    [100.6, 23],
  ],
  [
    [95.6, 45.2],
    [96, 49],
  ],
  [
    [96.4, 74.8],
    [100.6, 71],
  ],
  [
    [96, 93.2],
    [100.6, 97],
  ],
];
/**
 * The ledges with no way on, wall 0's before the bunkers and wall 2's at the beach's ends: the bots' mesh drops
 * 2 m at most, and a defender who fell on one stood there for the round (2026-12-22). The z a body
 * steps off each at, down its face, and the wall it is on.
 */
const EDGES: [z: number, k: number][] = [
  [35.6, 0],
  [42.5, 0],
  [77.5, 0],
  [87.3, 0],
  [3, 2],
  [117, 2],
];
/** What a body falls on (it comes down about a metre past the point it steers for) in front of the face of wall `k` at (x, z): the ledge there, else the sand. */
const under = (x: number, z: number, k: number): number =>
  k > 0 && x > rowAt(z).x[0] ? ledgeAt(z, 0) : surface(x, z);
export const WAYS_OFF: Climb['jumps'] = [
  ...ACROSS.map(([at, to]) => ({
    from: [at[0], ledgeAt(at[1], 2), at[1]] as Vec3,
    legs: [leap(at, to, ledgeAt(to[1], 2), { sprint: false, double: 16 })],
  })),
  ...EDGES.map(([z, k]) => {
    const x = rowAt(z).x[k];
    const [at, to]: P[] = [
      [x + 0.8, z],
      [x - 2.7, z],
    ];
    return {
      from: [at[0], ledgeAt(z, k), z] as Vec3,
      legs: [leap(at, to, under(to[0] - 1, z, k), { sprint: false })],
    };
  }),
];

/** The jumps the bots' mesh has no link for (WorldDef.jumps, nav/build.ts): the climbs', and off the shoulders. */
export const JUMPS = [...CLIMBS.flatMap(c => c.jumps), ...WAYS_OFF];
