// The marine at his sabre and shield from frame to frame: out of his state (the cut's ticks, the guard, the weapon in hand, as
// the katana reads them) and the clock, a row of numbers for his body (rows.ts) and how far both are deployed. Drawing only:
// seeded by his id, the same for every client.
import { chained } from '../../../shared/blade';
import { CUTS } from '../../../shared/constants/blade';
import { sabering } from '../../../shared/gun';
import { guarding } from '../../../shared/gun/guard';
import { clamp } from '../../../shared/maths/clamp';
import { TAU } from '../../../shared/physics';
import { SPECIAL_CUT } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { stowed } from '../../body/motion';
import { damp, sway } from '../../gait/spring';
import { progress } from '../../katana/progress';
import type { Fend } from '../../katana/ward/state';
import { drift, dwell } from '../../ready/life';
import { ease } from '../../shape/ease';
import { lerp } from '../../shape/vec';
import { SEAT } from '../data';
import { CLEAVE, LEFT_OWN, RETURN, SLASH, THRUST } from './data/blows';
import type { Blow } from './data/blows';
import { GUARD, GUARD_OWN, READY, READY_OWN, RUN, RUN_OWN } from './data/holds';
import * as L from './data/life';
import { BLOCK, DRAW, DRAWN, OPENED, PARRY, STOPPED, STOW, STOWED } from './data/passes';
import { AT, N, PART_OF, along, flat, trackOf, zeros } from './rows';
import type { Track } from './rows';

/** What he is at: his hold, a cut, the draw, the putting away. */
type Act = 'hold' | 'cut' | 'draw' | 'stow';

/** The cut's play head as his view draws it (held at an own hit, a saber lock's slash): progress(), and its CUT. */
export interface Play {
  prog: number;
  cut: number;
}

export interface Bout {
  /** In his own eyes, not as the others see him. */
  readonly own: boolean;
  readonly seed: number;
  t: number;
  /** His body now and its speed, and what the last act has left in it [value, speed] by number, which wears off. */
  v: number[];
  speed: number[];
  left: number[];
  act: Act;
  /** Which act this is, by number: no two alike. */
  n: number;
  /** The cut under way, where it is (progress()), whether a guard has stopped it. */
  cut: number;
  prog: number;
  heavy: boolean;
  stopped: boolean;
  /** Whether both are in hand, and the seconds since they were taken or put away. */
  taken: boolean;
  since: number;
  /** The guard's springs [value, speed] (data/life.ts SPRING). */
  up: number[];
  /** Seconds since a cut met his shield, and how; since his own was thrown aside, and how hard; the stumble last seen. */
  met: number;
  how: Fend;
  open: number;
  hard: number;
  stun: number;
  /** The feet's turn after the hips [value, speed], the left then the right: degrees. */
  pivots: number[];
  /** How much he is on the run, and how much his feet are the gait's. */
  run: number;
  feet: number;
  /** How much his pose is this one, not what is under it. */
  w: number;
  /** What to draw: the hilt in his hand or not, the blade and the shield out, 0 to 1, how closed his hands are, the left first. */
  hilt: boolean;
  blade: number;
  shield: number;
  curls: [number, number];
}

interface Views {
  seen: Track;
  own: Track;
}
const cutOf = (b: Blow): Views => {
  const seen = trackOf(b.seen);
  return { seen, own: { ...seen, ...trackOf(LEFT_OWN), ...trackOf(b.own) } };
};
/** His left arm keeps his own eyes' hold through these. */
const passOf = (b: Blow): Views => {
  const seen = trackOf(b.seen);
  return { seen, own: { ...seen, wrist: undefined, ...trackOf(b.own) } };
};
/** By CUT: a special goes as its base cut. */
export const BLOWS = [THRUST, RETURN, SLASH, CLEAVE].map(cutOf);
export const [DRAWS, STOWS] = [DRAW, STOW].map(passOf);
const [BLOCKS, PARRIES, OPENS] = [BLOCK, PARRY, OPENED].map(trackOf);
export const HOLDS = {
  seen: [READY, RUN, GUARD].map(flat),
  own: [
    { ...READY, ...READY_OWN },
    { ...RUN, ...RUN_OWN },
    { ...GUARD, ...GUARD_OWN },
  ].map(flat),
};
const viewOf = (b: Bout) => (b.own ? 'own' : 'seen');

/** The bout of player `id`, `ready` for one first seen with both in hand. */
export const createBout = (id = 0, own = false, ready = false): Bout => ({
  ...{ own, seed: id * 13 + 500, t: 0 },
  ...{ v: [...HOLDS[own ? 'own' : 'seen'][0]], speed: zeros(), left: [...zeros(), ...zeros()] },
  ...{ act: 'hold', n: 0, cut: 0, prog: -1, heavy: false, stopped: false },
  ...{ taken: ready, since: Infinity, up: L.RISE.flatMap(() => [0, 0]) },
  ...{ met: Infinity, how: 'block', open: Infinity, hard: 0, stun: 0 },
  pivots: [0, 0, 0, 0],
  ...{ run: 0, feet: 0, w: +ready, hilt: ready, blade: +ready, shield: 0 },
  curls: [L.FISTED[0], SEAT.curl],
});

/** A cut or a laser met by his shield, up or not (it springs open), seen `late` seconds before it is drawn. */
export const shielded = (b: Bout, how: Fend, late = 0): void => {
  [b.met, b.how] = [-late, how];
};
/** His own cut stopped by a foe's guard: he recoils out of it. */
export const rebuffed = (b: Bout): void => {
  if (b.prog >= 0 && !b.stopped) {
    [b.stopped, b.open, b.hard] = [true, 0, STOPPED];
  }
};

/** Where `prog` of cut `c` is: -1 as it starts, 0 as it strikes, 1 as it ends. */
export const phaseOf = (c: number, prog: number): number => {
  const s = CUTS[c].strike / CUTS[c].ticks;
  return prog < s ? prog / s - 1 : (prog - s) / (1 - s);
};
/** How far through a span `x` is, eased. */
const span = (x: number, [a, b]: readonly [number, number]) => ease(clamp((x - a) / (b - a)));

/** His hold: ready, on the run or behind his shield, breathing, never still. */
const hold = (b: Bout, v: number[]): void => {
  const [ready, run, guard] = HOLDS[viewOf(b)];
  const { t, seed } = b;
  const still = 1 - b.run;
  const on = dwell(t, seed + 7, L.SHIFT.every, L.SHIFT.go);
  const breath = Math.sin(TAU * (L.BREATH.hz * t + 0.17 * drift(t, seed + 8, 0.23)));
  for (let j = 0; j < N; j++) {
    const part = PART_OF[j];
    const [by, hz] = L.STRAY[part];
    const base = ready[j] + (run[j] - ready[j]) * b.run;
    v[j] =
      base +
      (guard[j] - base) * b.up[2 * L.SPRING[part]] +
      (by && by * drift(t, seed + 20 + 3 * j, hz * (1 + 0.21 * (j % 5))));
  }
  v[AT.hips] += still * L.SHIFT.by * on;
  v[AT.hips + 1] -= still * L.SHIFT.sink * (1 - on * on);
  v[AT.pelvis] += still * L.SHIFT.turn * on;
  v[AT.pelvis + 2] -= still * L.SHIFT.tip * on;
  v[AT.spine + 2] += 0.6 * still * L.SHIFT.tip * on;
  v[AT.chest + 1] -= L.BREATH.chest * breath;
  v[AT.spine + 1] -= L.BREATH.spine * breath;
  v[AT.grip + 1] += L.BREATH.lift * breath;
  v[AT.wrist + 1] += 0.8 * L.BREATH.lift * breath;
  for (const [i, foot] of [AT.footL, AT.footR].entries()) {
    v[foot + 3] += L.TREAD.nose * drift(t, seed + 61 + i, L.TREAD.hz);
    const heel = Math.min(0, drift(t, seed + 71 + i, L.TREAD.hz * (1.2 + 0.3 * i)));
    v[foot + 4] += L.TREAD.heel * heel;
  }
};

/** The cut under way laid over the hold `v`. */
const strike = (b: Bout, p: PlayerState, v: number[]): void => {
  const u = phaseOf(b.cut, b.prog);
  const track = BLOWS[b.cut % SPECIAL_CUT][viewOf(b)];
  const next = p.chain ? BLOWS[chained(b.cut)][viewOf(b)] : undefined;
  // Off its keys between the strike and the ends alone; nothing is late at either end.
  const free = Math.sin(Math.PI * clamp(u, -1, 1)) ** 2;
  const loose = Math.min(1, 4 * (1 - Math.abs(u)));
  const wide = b.heavy ? L.HEAVIER : 1;
  for (let j = 0; j < N; j++) {
    const part = PART_OF[j];
    const i = j - AT[part];
    const at = u - loose * (L.LATE[part] ?? 0);
    const was = v[j];
    const on = ease(clamp((at + 1) / L.COMES));
    let k = was + (along(track, part, i, at, was) - was) * on * wide;
    if (next) {
      // On to the top of the next one's wind-up from where this one ends.
      const top = along(next, part, i, -0.55, was);
      k += (top - k) * L.GATHERED * ease(clamp((at - L.GATHERS) / (1 - L.GATHERS)));
    } else {
      k += (was - k) * ease(clamp((at - L.GOES) / (1 - L.GOES)));
    }
    const own = L.VARIED[part];
    v[j] = k + (own ? free * own * drift(0.7 * u + 3, b.seed + 300 + 11 * b.n + 5 * j, 1) : 0);
  }
  if (p.charge && !p.heavy) {
    for (let i = 0; i < 3; i++) {
      v[AT.grip + i] += L.TREMBLE * drift(b.t, b.seed + 90 + i, 9 + 2 * i);
    }
  }
};

/** A move in seconds since it began, laid over the hold until it is `done`. */
const pass = (track: Track, at: number, done: number, v: number[]): void => {
  const w = ease(clamp(at / 0.1)) * (1 - ease(clamp((at / done - 0.7) / 0.3)));
  for (let j = 0; j < N; j++) {
    const part = PART_OF[j];
    v[j] += (along(track, part, j - AT[part], at, v[j]) - v[j]) * w;
  }
};

/** What meets him, off the hold: a cut blocked or parried, his own thrown aside. */
const jolted = (b: Bout, v: number[]): void => {
  for (const [track, at, k] of [
    [b.how === 'block' ? BLOCKS : PARRIES, b.met, 1],
    [OPENS, b.open, b.hard],
  ] as const) {
    if (at > 0 && at < 1) {
      // No two as hard, each by its own clock: the other one is Infinity until its first.
      const own = k * (1 + 0.16 * drift(b.n * 1.7 + b.t - at, b.seed + 40, 1));
      for (let j = 0; j < N; j++) {
        v[j] += own * along(track, PART_OF[j], j - AT[PART_OF[j]], at);
      }
    }
  }
};

/** What he is at this frame, told from his state; whether he has just come to it. */
const acting = (b: Bout, p: PlayerState, dt: number, play?: Play): boolean => {
  // Not on a ledge, on a wall nor in the water: his hands are the move's.
  const has = !!p.wield && !p.down && !stowed(p);
  b.since += dt;
  if (has !== b.taken) {
    [b.taken, b.since] = [has, 0];
  }
  const was = b.prog;
  b.prog = has ? (play ? play.prog : progress(was, p, dt)) : -1;
  const fresh = b.prog >= 0 && (was < 0 || b.prog < was - 0.5);
  if (fresh) {
    [b.cut, b.stopped] = [play?.cut ?? p.cut ?? 0, false];
  }
  b.heavy = !!p.heavy;
  const cutting = b.prog >= 0 && !b.stopped;
  const on = b.since < (has ? DRAWN : STOWED).done;
  const act: Act = cutting
    ? 'cut'
    : !on || (has && (b.up[4] > 0.05 || (b.act !== 'draw' && b.since > dt)))
      ? 'hold'
      : has
        ? 'draw'
        : 'stow';
  const now = act !== b.act || fresh;
  [b.act, b.n] = [act, b.n + +now];
  return now;
};

/** Both on `dt` seconds with him, now `p`, his cut as `play` has it when told: once a frame, before he is posed. */
export const boutOn = (b: Bout, p: PlayerState, dt: number, play?: Play): void => {
  [b.t, b.met, b.open] = [b.t + dt, b.met + dt, b.open + dt];
  if (p.stun > b.stun && b.prog >= 0) {
    [b.open, b.hard] = [0, 1];
  }
  b.stun = p.stun;
  const speed = Math.hypot(p.vx, p.vz);
  const k = 1 - Math.exp(-L.PACED.rate * dt);
  b.run += (ease(clamp((speed - L.PACED.from) / (L.PACED.run - L.PACED.from))) - b.run) * k;
  b.feet += (Math.max(clamp(speed / L.PACED.feet), +!p.ground) - b.feet) * k;
  const now = acting(b, p, dt, play);
  const cutting = b.act === 'cut';
  const up =
    b.taken &&
    (guarding(p) ||
      (b.met >= -L.SEES && b.met < L.KEPT && !cutting && !p.stun) ||
      // Blade to blade, he puts it behind his (lock.ts).
      (sabering(p) && !cutting));
  (up ? L.RISE : L.FALL).forEach(([rate, z], i) => sway(b.up, 2 * i, +up, rate, dt, z));

  const was = b.v;
  const v = zeros();
  hold(b, v);
  if (cutting) {
    strike(b, p, v);
  } else if (b.act === 'draw') {
    pass(DRAWS[viewOf(b)], b.since, DRAWN.done, v);
  } else if (b.act === 'stow') {
    pass(STOWS[viewOf(b)], b.since, 1.4 * STOWED.done, v);
  }
  jolted(b, v);
  for (let j = 0; j < N; j++) {
    if (now) {
      // He goes on from where he was, at the speed he had.
      [b.left[2 * j], b.left[2 * j + 1]] = [was[j] - v[j], b.speed[j]];
    }
    v[j] += damp(b.left, 2 * j, 0, L.WEARS, dt);
    b.speed[j] = dt > 0 ? (v[j] - was[j]) / dt : 0;
  }
  b.v = v;
  L.PIVOTS.forEach(([, rate], i) => damp(b.pivots, 2 * i, v[AT.pelvis], rate, dt));

  b.w = b.taken
    ? Math.max(b.w, cutting ? 1 : ease(clamp(b.since / 0.2)))
    : Math.min(b.w, 1 - span(b.since, [STOWED.left, STOWED.done]));
  b.hilt = b.taken ? cutting || b.since > DRAWN.taken : b.since < STOWED.left && b.w > 0;
  const out = b.taken
    ? Math.max(span(b.since, DRAWN.out), +(cutting || up))
    : 1 - span(b.since, STOWED.in);
  // It runs out in a few frames at the fastest, whatever calls for it.
  b.blade = clamp(b.blade + clamp(out - b.blade, -14 * dt, 16 * dt));
  b.shield = span(b.up[4], L.GROWS);
  b.curls = [
    lerp(L.FISTED[0], L.FISTED[1], clamp(b.up[4])),
    b.hilt ? SEAT.curl : lerp(SEAT.curl, 0.35, span(b.since, [0, 0.1])),
  ];
};

/** The roll of his own view, radians to his left. */
export const rollOf = (b: Bout): number => {
  const u = phaseOf(b.cut, b.prog);
  const cut = b.act === 'cut' ? L.ROLL.cuts[b.cut % SPECIAL_CUT] : 0;
  const met = b.met > 0 && b.met < 0.5 ? Math.sin((Math.PI * b.met) / 0.5) ** 2 : 0;
  return cut * Math.sin((Math.PI * clamp(u + 0.4, 0, 1.4)) / 1.4) ** 2 + met * L.ROLL[b.how];
};
