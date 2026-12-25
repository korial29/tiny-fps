// The Dictator's attack from his shell (docs/BOSS.md "SHELL"): which patterns follow which, when each
// burst is told, and where it is thrown for the red it is meant for. Drawn from the match's seed.
// Pure: room/boss/shell.ts throws them.
import { hash } from '../maths/hash';
import { toward } from '../bot/geometry';
import type { Burst } from '../types';
import { DIE_OUT, FANS, LEAVE, ORB_TELL, PAUSE, RINGS, SPIRAL, WAVE } from './acts';
import { BURST, burst, lastLeaves, lifeOf, pitchTo, turned } from './orbs';

/** A burst to come, told `at` ticks into the attack: the `k`-th of its pattern, curling by `seed`; `off` a ring's door off where the mark stood at the first ring. */
export interface Shot {
  at: number;
  kind: number;
  k: number;
  seed: number;
  off: number;
}

/** What he keeps of his attacks: how many, the first pattern of the last one, the bursts to come, the ticks into this one, and the bearing its rings' doors move round. */
export interface Barrage {
  attacks: number;
  first: number;
  shots: Shot[];
  t: number;
  ring: number;
}

export const barrage = (): Barrage => ({ attacks: 0, first: -1, shots: [], t: 0, ring: 0 });

/** The patterns, by their bursts' kind. */
export const PATTERNS: readonly number[] = [BURST.SPIRAL, BURST.RING, BURST.FAN, BURST.WAVE];

/** Bursts of each pattern, and ticks between two. */
const TIMES: Readonly<Record<number, readonly [n: number, gap: number]>> = {
  [BURST.SPIRAL]: [1, 0],
  [BURST.RING]: [RINGS.rings, RINGS.gap],
  [BURST.FAN]: [FANS.volleys, FANS.gap],
  [BURST.WAVE]: [WAVE.rings, WAVE.gap],
};

/**
 * The `n` patterns of attack `a` of the match `seed`, no two alike, the first never `last` again. `far`:
 * a red stands out of the others' reach (a gallery, the terrace), so the fans, which go anywhere, are one of them.
 */
export const patternsOf = (
  seed: number,
  a: number,
  n: number,
  last: number,
  far: boolean,
): number[] => {
  const left = PATTERNS.map((p): [number, number] => [p, hash(seed, a, 41 + p)])
    .sort((p, q) => p[1] - q[1])
    .map(([p]) => p);
  if (left[0] === last) {
    left.push(left.shift()!);
  }
  const out = left.slice(0, n);
  if (far && !out.includes(BURST.FAN)) {
    out[n - 1] = BURST.FAN;
  }
  return out;
};

/** Starts the next attack, `n` patterns one after the other: the ticks it lasts, its last balls dying out DIE_OUT after them. */
export const attack = (s: Barrage, seed: number, n: number, far: boolean): number => {
  const [a, patterns] = [s.attacks, patternsOf(seed, s.attacks, n, s.first, far)];
  [s.shots, s.t, s.first, s.attacks] = [[], 0, patterns[0], a + 1];
  let [from, end] = [0, 0];
  patterns.forEach((kind, i) => {
    const [bursts, gap] = TIMES[kind];
    // A column that hides from one pattern does not from the next: it curls the other way.
    const way = (a + i) & 1;
    let off = (hash(seed, a, 51) < 0.5 ? -1 : 1) * RINGS.from;
    for (let k = 0; k < bursts; k++) {
      const free = Math.floor(hash(seed, a * 32 + i * 8 + k, 52) * 128);
      s.shots.push({ at: from + k * gap, kind, k, seed: free * 2 + way, off });
      off += (hash(seed, a * 32 + k, 53) < 0.5 ? -1 : 1) * RINGS.step;
    }
    const last = from + (bursts - 1) * gap;
    end = Math.max(end, last + lifeOf(kind));
    from = last + lastLeaves(kind) - ORB_TELL + PAUSE;
  });
  return end - DIE_OUT;
};

/** Metres over his feet a fan is thrown at. */
const CHEST = 1.1;

/** The burst of the shot `s` of the attack `a` from the arena's floor point `o`, meant for the red at `q` (none up: ahead). */
export const thrown = (
  a: Barrage,
  s: Shot,
  o: readonly [number, number, number, ...number[]],
  q?: { x: number; y: number; z: number },
): Burst => {
  const [yaw, r] = q ? [toward(o[0], o[2], q.x, q.z), Math.hypot(q.x - o[0], q.z - o[2])] : [0, 8];
  const way = s.seed & 1 ? 1 : -1;
  // As it leaves, so that it comes at the red's bearing where he stands.
  const at = yaw - turned(s.kind, way, Math.max(LEAVE + 1, r));
  switch (s.kind) {
    case BURST.SPIRAL:
      // He stands midway between two arms as they reach him.
      return burst(s.kind, at + Math.PI / SPIRAL.arms, 0, s.seed);
    case BURST.RING:
      // Round where he stood at the first: a door is a step from the last one, however he ran.
      a.ring = s.k ? a.ring : at;
      return burst(s.kind, a.ring + s.off, 0, s.seed);
    case BURST.FAN:
      return burst(s.kind, at, pitchTo(r, (q ? q.y - o[1] : 0) + CHEST), s.seed);
    default:
      return burst(s.kind, at, 0, s.seed);
  }
};
