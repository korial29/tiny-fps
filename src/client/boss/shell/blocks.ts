// The shell's stones as they stand, frame by frame, as pieces of the store: their assembly in his
// RISE (torn from the floor, turning round him, locked one after the other, the last with the shock
// wave), then in their turning rows (shared/boss/stones.ts has their places); the ones that broke in
// pieces (drawn from the tick they went); the loose rocks and the holes in the floor.
import { FLOAT, RISE, RISE_SHOCK } from '../../../shared/boss/acts';
import { ACT } from '../../../shared/boss/data';
import { STONES, stoneAt } from '../../../shared/boss/stones';
import { TICK_HZ } from '../../../shared/constants/core';
import { hash } from '../../../shared/maths/hash';
import type { Draw, Pieces } from '../../render/store';
import { RAISE, ROCKS, SHARDS } from './data';
import { spotOf } from './stone';
import type { Kit, Lit } from './stone';
import { since } from './track';
import type { Track } from './track';

type Point = readonly [number, number, number];

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** An angle brought to -π to π. */
const near = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** The tick of his RISE stone `k` leaves the floor at, and the one it locks at: the last with the shock wave. */
export const tearsAt = (k: number): number =>
  RAISE.first + (k % 3) * RAISE.beat + RAISE.spread * hash(k, 3, 72);
export const locksAt = (k: number): number => lerp(RAISE.lock, RISE - RISE_SHOCK, k / (STONES - 1));

/** A piece drawn again and again: its light's colour its own to write. */
const piece = ({ m, run }: Lit): Draw => ({
  ...{ m, q: [0, 0, 0, 1], t: [0, 0, 0], k: 1 },
  c: { rgb: [0, 0, 0], run },
});

/** Turns `d` to the yaw `yaw`, then tumbled `a` round an axis of its own, (x, y, z). */
const face = (d: Draw, yaw: number, a: number, x: number, y: number, z: number) => {
  const s = Math.sin(yaw / 2);
  const c = Math.cos(yaw / 2);
  const t = Math.sin(a / 2);
  const w = Math.cos(a / 2);
  d.q[0] = c * t * x + s * t * z;
  d.q[1] = c * t * y + s * w;
  d.q[2] = c * t * z - s * t * x;
  d.q[3] = c * w - s * t * y;
};

/** The splinters a stone throws, kept for each: the stone's own place written as it breaks. */
interface Burst {
  /** Its place as it broke. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  seen: boolean;
}

/** Each stone's splinters, fixed: where on it, how fast, about what axis. */
const throwOf = (k: number, i: number) => {
  const r = (j: number) => hash(k * 16 + i, j, 90);
  return {
    ax: r(1) - 0.5,
    ay: r(2) - 0.5,
    out: r(3),
    up: r(4),
    side: r(5) - 0.5,
    spin: r(6),
    size: r(7),
  };
};

export const createBlocks = (kit: Kit, arena: Point) => {
  const stones = kit.stones.map(piece);
  const hot = kit.hot.map(piece);
  const shards = Array.from({ length: STONES * SHARDS.n }, (_, i): Draw => ({
    ...piece(kit.shards[(i * 7) % SHARDS.shapes]),
    s: true,
  }));
  const throws = shards.map((_, i) => throwOf(Math.floor(i / SHARDS.n), i % SHARDS.n));
  const flat = (m: Draw['m']): Draw => ({ m, q: [0, 0, 0, 1], t: [...arena], k: 1 });
  const rocks = kit.rocks.map(flat);
  const scars = kit.scars.map((m): Draw => ({ ...flat(m), s: true }));
  const spots = stones.map((_, k) => spotOf(k));
  const bursts = stones.map((): Burst => ({ x: 0, y: 0, z: 0, yaw: 0, seen: false }));
  const B = {
    /** The colour of the stones' light this frame, `flare` that of a stone that has just locked. */
    light: [0, 0, 0] as number[],
    flare: [0, 0, 0] as readonly number[],
    /** Where stone `k` broke, for its star of light. */
    at: (k: number): Readonly<Burst> => bursts[k],
    /** Places what stands this frame into `pieces`; `open`, metres the stones are off their places, outward. */
    draw(pieces: Pieces, T: Track, open: number, now: number): void {
      const e = T.risen();
      const rising = e < RISE - RISE_SHOCK + RAISE.flare;
      const feet = arena[1] + FLOAT;
      for (let k = 0; k < STONES; k++) {
        const standing = (T.stones & (1 << k)) !== 0;
        if (!standing && T.broke[k] < 0) {
          bursts[k].seen = false;
          continue;
        }
        const d = stones[k];
        if (standing) {
          bursts[k].seen = false;
          place(d, k, T.clock, e, rising, open, feet, now);
          const lit = rising ? clamp(1 - Math.abs(e - locksAt(k)) / RAISE.flare) : 0;
          const rest = rising && e < locksAt(k) ? RAISE.dim : 1;
          for (let i = 0; i < 3; i++) {
            d.c!.rgb[i] = B.light[i] * rest + (B.flare[i] - B.light[i]) * lit;
          }
          if (!rising || e > tearsAt(k)) {
            pieces.push(d);
          }
          continue;
        }
        shatter(pieces, T, k, open, feet, now);
      }
      // The loose rocks come up with the last beat, and fall with the last stone.
      if (T.act !== ACT.BROKEN) {
        const up = rising ? smooth(clamp((e - 20) / 60)) : 1;
        for (let j = 0; j < rocks.length; j++) {
          const g = rocks[j];
          g.t[1] = feet - (1 - up) * 3.2 + 0.05 * Math.sin(now * 1.1 + j * 2);
          g.k = 0.75 + 0.25 * up;
          const a = (now * ROCKS[j].rate + (1 - up) * 3) / 2;
          // Their ring tips a little as it turns.
          const tip = 0.05 * Math.sin(now * 0.4 + j * 2.1);
          [g.q[0], g.q[1], g.q[2], g.q[3]] = [
            tip * Math.cos(a),
            Math.sin(a),
            -tip * Math.sin(a),
            Math.cos(a),
          ];
          if (up > 0) {
            pieces.push(g);
          }
        }
      }
      for (let g = 0; g < scars.length; g++) {
        const out = rising ? clamp((e - RAISE.first - g * RAISE.beat) / 10) : 1;
        if (out > 0) {
          // Out of the floor: no circle grows, the slabs break through it.
          scars[g].t[1] = arena[1] - 0.16 * (1 - smooth(out));
          pieces.push(scars[g]);
        }
      }
    },
  };

  /** The stone being placed, written over by each. */
  const turning = stoneAt(0);

  /** Stone `k` at the tick `clock`, `e` into his RISE. */
  const place = (
    d: Draw,
    k: number,
    clock: number,
    e: number,
    rising: boolean,
    open: number,
    feet: number,
    now: number,
  ) => {
    const at = stoneAt(k, clock, turning);
    let { yaw, r, y } = at;
    r += open * (at.row === 3 ? 0.4 : 1);
    y += feet + (at.row === 3 ? open * 0.9 : 0) + 0.012 * Math.sin(now * 1.7 + k * 2.4);
    let tumble = 0.02 * Math.sin(now * 1.3 + k);
    if (rising) {
      const t0 = tearsAt(k);
      const t1 = locksAt(k);
      const [by, br] = spots[k];
      if (e < t1) {
        const torn = clamp((e - t0) / RAISE.tear);
        const carry = smooth(
          clamp((e - t0 - RAISE.tear * 0.6) / (t1 - RAISE.snap - t0 - RAISE.tear * 0.6)),
        );
        const snap = clamp((e - t1 + RAISE.snap) / RAISE.snap) ** 2;
        const sunk = arena[1] - RAISE.sunk * (1 - torn) ** 2 + 0.45 * torn;
        const shake = 0.05 * torn * (1 - carry) * Math.sin(e * 1.9 + k);
        const over = RAISE.out * (1 - snap) - RAISE.over * snap;
        // It turns on the way: from its hole's bearing half round him to its place's.
        yaw += near(by - yaw) * (1 - carry) - 0.5 * (1 - snap) * carry;
        r = lerp(br, r + over, carry) + shake;
        y = lerp(sunk, y + 0.35 * (1 - snap), carry);
        tumble += 2.6 * (1 - carry) * (0.4 + 0.6 * torn) + 0.35 * (1 - snap);
      } else {
        r -= RAISE.over * (1 - smooth(clamp((e - t1) / 6)));
      }
    }
    const h = hash(k, 5, 72);
    face(d, yaw, tumble, 0.866 * Math.sin(h * 6.3), 0.5, 0.866 * Math.cos(h * 6.3));
    d.t[0] = arena[0] - Math.sin(yaw) * r;
    d.t[1] = y;
    d.t[2] = arena[2] - Math.cos(yaw) * r;
  };

  /** What is left of stone `k`: cracked through a moment, then its splinters, tumbling, down and gone. */
  const shatter = (
    pieces: Pieces,
    T: Track,
    k: number,
    open: number,
    feet: number,
    now: number,
  ) => {
    const b = bursts[k];
    const age = since(T.clock, T.broke[k]) / TICK_HZ;
    if (age < 0 || age > SHARDS.life) {
      return;
    }
    if (!b.seen) {
      place(stones[k], k, T.broke[k], RISE, false, open, feet, now);
      const { row, yaw } = stoneAt(k, T.broke[k]);
      [b.x, b.y, b.z] = stones[k].t;
      [b.yaw, b.seen] = [yaw, true];
      const { t, q, c } = hot[k];
      [t[0], t[1], t[2]] = stones[k].t;
      [q[0], q[1], q[2], q[3]] = stones[k].q;
      [c!.rgb[0], c!.rgb[1], c!.rgb[2]] = B.flare;
      b.y += row === 3 ? 0.1 : 0;
    }
    if (age < SHARDS.hot) {
      pieces.push(hot[k]);
      return;
    }
    const t = age - SHARDS.hot;
    const n = T.blown[k] ? SHARDS.last : SHARDS.n;
    const [slow, fast] = T.blown[k] ? SHARDS.blast : SHARDS.out;
    const [sn, cs] = [Math.sin(b.yaw), Math.cos(b.yaw)];
    const cool = clamp(1 - t / SHARDS.cool);
    for (let i = 0; i < n; i++) {
      const f = throws[k * SHARDS.n + i];
      const d = shards[k * SHARDS.n + i];
      const v = slow + (fast - slow) * f.out;
      const up = SHARDS.up[0] + (SHARDS.up[1] - SHARDS.up[0]) * f.up;
      const size = SHARDS.size[0] + (SHARDS.size[1] - SHARDS.size[0]) * f.size;
      const y0 = b.y + f.ay * 0.7;
      const lie = arena[1] + size * 0.6;
      // Down when it meets the floor; then it slides a little and lies.
      const g = SHARDS.fall;
      const down = (up + Math.sqrt(up * up + 2 * g * Math.max(0, y0 - lie))) / g;
      const air = Math.min(t, down);
      const past = t - air;
      const gone = air + 0.25 * (1 - Math.exp(-past * 5)) * (past > 0 ? 1 : 0);
      const [out, side] = [0.25 + v * gone, f.ax * 0.9 + f.side * v * 0.9 * gone];
      d.t[0] = b.x - sn * out + cs * side;
      d.t[1] = past > 0 ? lie : y0 + up * t - (g / 2) * t * t;
      d.t[2] = b.z - cs * out - sn * side;
      face(d, b.yaw + f.side * 4, f.spin * SHARDS.spin * gone + f.up * 6, 0.6, 0.53, 0.6);
      d.k = size * clamp((SHARDS.life - age) / SHARDS.gone);
      for (let j = 0; j < 3; j++) {
        d.c!.rgb[j] = B.flare[j] * cool * cool + SHARDS.cold[j];
      }
      pieces.push(d);
    }
  };
  return B;
};
