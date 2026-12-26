// The strips under the Hunter's belt: each hangs on a hinge and swings out of his thighs' way.
import { STRIDE, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { HUNTER_REST } from './rest';
import { SKIRT } from './data/animation';

/**
 * A strip under the belt, hung on a hinge at the middle of its top edge: its number, the hinge
 * from the pelvis at rest, and the hinge's axis (about which a positive turn swings the strip out of
 * the body).
 */
export interface HunterStrip {
  i: number;
  at: Vec3;
  axis: Vec3;
  /** Half its width and its length from the hinge, metres. */
  half: number;
  long: number;
  /** Its inner face: the turn from straight down at each row (from the hinge) and column (across), radians. */
  face: Float64Array;
  /** The least of those turns, its top row left out: there the face leans in to the belt, near level. */
  least: number;
}

/** The strips' numbers round the belt, and the tassets after them (model/torso.ts). */
export const [STRIPS, TASSETS] = [16, 4];
/** How finely a face is sampled for its table. */
const FINE = 8;
/** And a face of the thighs' skin for its points. */
const CUT = 4;

/**
 * The hinge of the strip `i` whose vertices are `v`, in model space: over the strip's middle, at
 * its top, and its inner face as seen from it.
 */
export const hingeOf = (i: number, v: number[]): HunterStrip => {
  let [x, z, top] = [0, 0, -Infinity];
  for (let k = 0; k < v.length; k += STRIDE) {
    x += (v[k] * STRIDE) / v.length;
    z += (v[k + 2] * STRIDE) / v.length;
    top = Math.max(top, v[k + 1]);
  }
  // Out of the body: level, away from its axis. A turn about the hinge's axis, level and square
  // to it, swings the strip's foot that way.
  const [ox, , oz] = unit([x, 0, z]);
  const { rows, cols } = SKIRT;
  // Every face sampled: across, out and down from the hinge, then as a turn and a reach.
  const seen: Vec3[] = [];
  let [half, long] = [0, 0];
  for (let k = 0; k < v.length; k += 3 * STRIDE) {
    for (let a = 0; a <= FINE; a++) {
      for (let b = 0; b <= FINE - a; b++) {
        const at = (c: number) =>
          (v[k + c] * a + v[k + STRIDE + c] * b + v[k + 2 * STRIDE + c] * (FINE - a - b)) / FINE;
        const [dx, dy, dz] = [at(0) - x, top - at(1), at(2) - z];
        const [across, out] = [-oz * dx + ox * dz, ox * dx + oz * dz];
        const reach = Math.hypot(out, dy);
        [half, long] = [Math.max(half, Math.abs(across)), Math.max(long, reach)];
        seen.push([across, reach, Math.atan2(out, dy)]);
      }
    }
  }
  const face = new Float64Array(rows * cols).fill(Infinity);
  for (const [across, reach, angle] of seen) {
    const r = Math.round((reach / long) * (rows - 1));
    const c = Math.round(((across / half + 1) / 2) * (cols - 1));
    face[r * cols + c] = Math.min(face[r * cols + c], angle);
  }
  // A corner no face reaches (the foot is round) takes the nearest over it.
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (let n = 1; face[r * cols + c] === Infinity && n < rows * cols; n++) {
        for (const [up, on] of [
          [n, 0],
          [0, n],
          [0, -n],
          [-n, 0],
        ]) {
          const [rr, cc] = [r - up, c + on];
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
            face[r * cols + c] = Math.min(face[r * cols + c], face[rr * cols + cc]);
          }
        }
      }
    }
  }
  return {
    i,
    at: sub([x, top, z], HUNTER_REST[J.PELVIS]),
    axis: [-oz, 0, ox],
    ...{ half, long, face, least: Math.max(-0.5, Math.min(...face.slice(cols))) },
  };
};

/** What the strips lie on: his thighs' skin at rest from the pelvis, raised, each point's share of its thigh; the left one's points, then the right one's. */
export interface Thighs {
  /** Three floats a point. */
  at: Float64Array;
  share: Float64Array;
  /** Where the right thigh's points start. */
  right: number;
  /** The points in patches, a patch passed over whole when a strip is clear of it: the first point of each (and the end), the one in its middle, how far its others are from that. */
  first: number[];
  mid: number[];
  round: number[];
}

/** The thighs of the skin `v` (model space), `share` the part of a point that follows its thigh. */
export const thighsOf = (v: number[], share: (p: Vec3, side: number) => number): Thighs => {
  const sides = [-1, 1].map(side => {
    const seen = new Map<string, number[]>();
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      const c = [0, 1, 2].map(n => v.slice(i + n * STRIDE, i + n * STRIDE + 6));
      if (c.some(p => p[0] * side <= 0 || Math.abs(p[0]) > SKIRT.wide)) {
        continue;
      }
      // Its corners alone are 7 cm apart, a strip 9 cm wide: points all over each face.
      for (let a = 0; a <= CUT; a++) {
        for (let b = 0; b <= CUT - a; b++) {
          const p = c[0].map((_, k) => (c[0][k] * a + c[1][k] * b + c[2][k] * (CUT - a - b)) / CUT);
          const at = p.slice(0, 3) as Vec3;
          const w = p[1] > SKIRT.from && p[1] < SKIRT.to ? share(at, side) : 0;
          // Between the legs no strip hangs.
          if (w > 0 && p[3] * side > -0.75) {
            const n = unit(p.slice(3) as Vec3);
            const cell = at.map(x => Math.round(x / SKIRT.cell)).join();
            if (!seen.has(cell)) {
              seen.set(cell, [
                ...at.map((x, k) => x + SKIRT.over * n[k] - HUNTER_REST[J.PELVIS][k]),
                w,
              ]);
            }
          }
        }
      }
    }
    return [...seen.values()];
  });
  // Patch by patch, the points of one beside each other.
  const patches = sides.map(points => {
    const by = new Map<string, number[][]>();
    for (const p of points) {
      const key = p
        .slice(0, 3)
        .map(x => Math.floor(x / SKIRT.patch))
        .join();
      by.set(key, [...(by.get(key) ?? []), p]);
    }
    return [...by.values()];
  });
  const [first, mid, round]: number[][] = [[0], [], []];
  for (const patch of patches.flat()) {
    const from = first[first.length - 1];
    const reach = (p: number[]) =>
      Math.max(...patch.map(o => Math.hypot(...sub(o as Vec3, p as Vec3))));
    const reaches = patch.map(reach);
    const least = Math.min(...reaches);
    mid.push(from + reaches.indexOf(least));
    round.push(least);
    first.push(from + patch.length);
  }
  const all = patches.flat(2);
  return {
    at: Float64Array.from(all.flatMap(p => p.slice(0, 3))),
    share: Float64Array.from(all, p => p[3]),
    right: patches[0].flat().length,
    ...{ first, mid, round },
  };
};

/** The thighs' points posed, from the pelvis in its own frame; and the strips' turns: reused each frame. */
let posed = new Float64Array(0);
const turns = new Float64Array(STRIPS + TASSETS);
const offs = new Float64Array(STRIPS + TASSETS);
/** How the strips hang, by their numbers: how far each is swung out, radians, and held off the thigh, metres. */
export interface Hung {
  turns: Float64Array;
  offs: Float64Array;
  /** The runner's clock then, seconds. */
  t: number;
}
/** What each point before a strip asks of it: the turn, how far it is from the hinge, how much less past the strip's edges. */
let asks = new Float64Array(0);

/** Math.atan2(y, x) within 1e-3, five times as fast: it is asked for each point before a strip. */
const leant = (y: number, x: number) => {
  const [a, b] = [Math.abs(x), Math.abs(y)];
  const z = a > b ? b / a : a / b;
  const w = z * z;
  const t = z * (0.9953 + w * (-0.2887 + w * 0.0794));
  const turned = a > b ? t : Math.PI / 2 - t;
  const ahead = x < 0 ? Math.PI - turned : turned;
  return y < 0 ? -ahead : ahead;
};
/** Each strip's patch that pushed it most when last hung: asked first, it spares most of the others. */
const leads = new Int32Array(STRIPS + TASSETS);
/** The turn `through` asks of its strip, and how many points it left in `asks`. */
let [swing, count] = [0, 0];

/**
 * The points of `posed` that come through the strip as it is swung out so far, into `asks`, and its
 * turn on to where it is clear of them.
 */
const through = (
  { i: number, at, axis, half, long, face, least }: HunterStrip,
  { first, mid, round }: Thighs,
): void => {
  const { rows, cols, near, ease, most, slack, taut } = SKIRT;
  const hx = at[0],
    hy = at[1],
    hz = at[2],
    sx = axis[0],
    sz = axis[2];
  const edge = half + most / ease;
  // The module's own arrays, read once.
  const [from, to] = [posed, asks];
  let n = 0,
    turned = 0,
    passed = 0,
    lead = Math.min(leads[number], mid.length - 1);
  let sin = Math.sin(least),
    cos = Math.cos(least);
  const start = lead;
  for (let turnOf = -1; turnOf < mid.length; turnOf++) {
    // The one that led last time, then the others.
    const patch = turnOf < 0 ? start : turnOf;
    if (turnOf === start) {
      continue;
    }
    const m = 3 * mid[patch],
      wide = edge + round[patch];
    const mx = from[m] - hx,
      mz = from[m + 2] - hz;
    const beside = sx * mx + sz * mz;
    if (
      beside > wide ||
      beside < -wide ||
      (sz * mx - sx * mz) * cos - (hy - from[m + 1]) * sin < -round[patch]
    ) {
      continue;
    }
    for (let k = 3 * first[patch], end = 3 * first[patch + 1]; k < end; k += 3) {
      const dx = from[k] - hx,
        dz = from[k + 2] - hz;
      const across = sx * dx + sz * dz,
        out = sz * dx - sx * dz;
      if (out < -near || across > edge || across < -edge) {
        continue;
      }
      // Beside the hinge the crease of a raised thigh comes over it, where no turn clears it: held
      // under it there, or its push would turn right over as it passes.
      const down = Math.max(hy - from[k + 1], 3 * (near - Math.max(0, out)));
      // Behind the strip wherever it is: most points, told without their angle.
      if (out * cos <= down * sin) {
        continue;
      }
      const reach = Math.sqrt(out * out + down * down);
      const less = ease * (Math.max(0, Math.abs(across) - half) + Math.max(0, reach - long));
      if (less > most) {
        continue;
      }
      // The inner face's own turn there, between the table's four corners.
      const r = Math.min(rows - 1.001, (reach / long) * (rows - 1));
      const c = Math.min(cols - 1.001, Math.max(0, ((across / half + 1) / 2) * (cols - 1)));
      const i = r | 0,
        j = c | 0;
      const f = r - i,
        g = c - j;
      const e = i * cols + j;
      const own =
        (face[e] * (1 - g) + face[e + 1] * g) * (1 - f) +
        (face[e + cols] * (1 - g) + face[e + cols + 1] * g) * f;
      const ask = leant(out, down) - own;
      if (ask > turned) {
        to[n] = ask;
        to[n + 1] = reach;
        to[n + 2] = less;
        n += 3;
        // Near the hinge a little comes through a turn alone: the strip is held off for it.
        const close = Math.max(0, 1 - reach / taut);
        const turn = ask - less - slack * close * close;
        if (turn > turned) {
          turned = turn;
          lead = patch;
        }
      }
    }
    if (turned > passed) {
      passed = turned;
      sin = Math.sin(least + turned);
      cos = Math.cos(least + turned);
    }
  }
  leads[number] = lead;
  swing = turned;
  count = n;
};

/**
 * How far each strip under the belt is swung out, radians, by its number, on a posed Hunter (the user,
 * 2026-11-25: strips that follow the thighs): his joints turned by `rot`. It hangs as it is modelled
 * unless a thigh comes through it: then it swings out about its hinge until it lies on that thigh's
 * skin. Each point of the skin asks for its own turn, from where it is and the strip's inner face there
 * (no search): it follows the thigh closely, and does not hunt.
 */
export const stripTurns = (
  strips: HunterStrip[],
  thighs: Thighs,
  rot: Quat[],
  t = 0,
  /** How they hung on his last frame: moved on to this one. */
  hung?: Hung,
): Hung => {
  const { at, share, right } = thighs;
  const n = share.length;
  if (posed.length < 3 * n) {
    posed = new Float64Array(3 * n);
    asks = new Float64Array(3 * n);
  }
  const [px, py, pz, pw] = rot[J.PELVIS];
  for (let side = 0; side < 2; side++) {
    const hip = side ? J.THIGH_R : J.THIGH_L;
    // The thigh's turn from the pelvis.
    const [x, y, z, w] = mul([-px, -py, -pz, pw], rot[hip]);
    const [hx, hy, hz] = HUNTER_REST[hip];
    const [cx, cy, cz] = HUNTER_REST[J.PELVIS];
    const [ax, ay, az] = [hx - cx, hy - cy, hz - cz];
    for (let i = side ? right : 0, end = side ? n : right; i < end; i++) {
      const k = 3 * i;
      const vx = at[k] - ax,
        vy = at[k + 1] - ay,
        vz = at[k + 2] - az;
      const tx = 2 * (y * vz - z * vy),
        ty = 2 * (z * vx - x * vz),
        tz = 2 * (x * vy - y * vx);
      const s = share[i];
      posed[k] = at[k] + s * (w * tx + y * tz - z * ty);
      posed[k + 1] = at[k + 1] + s * (w * ty + z * tx - x * tz);
      posed[k + 2] = at[k + 2] + s * (w * tz + x * ty - y * tx);
    }
  }
  const { most, apart, under, give, soft, fall, drop } = SKIRT;
  for (const strip of strips) {
    through(strip, thighs);
    turns[strip.i] = Math.min(most, swing);
    let off = 0;
    for (let k = 0; k < count; k += 3) {
      const over = asks[k] - swing;
      if (over > 0) {
        off = Math.max(off, asks[k + 1] * Math.min(1, over) - asks[k + 2] * soft);
      }
    }
    offs[strip.i] = Math.min(give, off);
  }
  // Leather on one belt: a strip held out takes the next ones along, and lifts the tasset on it.
  for (let i = 0; i < 2 * STRIPS; i++) {
    const [a, b] = [i % STRIPS, (i + 1) % STRIPS];
    turns[b] = Math.max(turns[b], turns[a] - apart);
  }
  for (let i = 2 * STRIPS; i > 0; i--) {
    const [a, b] = [i % STRIPS, (i - 1) % STRIPS];
    turns[b] = Math.max(turns[b], turns[a] - apart);
  }
  for (let t = 0; t < TASSETS; t++) {
    const i = (t * STRIPS) / TASSETS;
    const beside = Math.max(turns[(i + 1) % STRIPS], turns[(i + STRIPS - 1) % STRIPS]);
    turns[STRIPS + t] = Math.max(turns[STRIPS + t], turns[i], beside - under);
    offs[STRIPS + t] = Math.max(offs[STRIPS + t], offs[i]);
  }
  if (!hung) {
    return { turns: turns.slice(), offs: offs.slice(), t };
  }
  // Pushed out at once, or the thigh would show; let fall no faster than leather does.
  const dt = Math.max(0, t - hung.t);
  hung.t = t;
  for (let i = 0; i < turns.length; i++) {
    hung.turns[i] = Math.max(turns[i], hung.turns[i] - fall * dt);
    hung.offs[i] = Math.max(offs[i], hung.offs[i] - drop * dt);
  }
  return hung;
};

/** Where the strip `strip` hangs as `hung` (stripTurns()): its hinge and its turn, the pelvis at `pelvis` turned by `q`. */
export const stripSwing = (
  { i, at, axis: [x, , z] }: HunterStrip,
  pelvis: Vec3,
  q: Quat,
  { turns, offs }: Hung,
): [Vec3, Quat] => {
  const [s, c, off] = [Math.sin(turns[i] / 2), Math.cos(turns[i] / 2), offs[i]];
  // Off along the strip's own outward side as it is turned: out, and up once it is raised.
  const [cos, sin] = [off * Math.cos(turns[i]), off * Math.sin(turns[i])];
  const [hx, hy, hz] = turn(q, [at[0] + z * cos, at[1] + sin, at[2] - x * cos]);
  return [[pelvis[0] + hx, pelvis[1] + hy, pelvis[2] + hz], mul(q, [x * s, 0, z * s, c])];
};
