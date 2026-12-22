// The claws' charge (the user, 2026-12-22): one click one swipe, FIRE held charges it, let go it
// strikes harder and bounds forward.
import { describe, expect, it } from 'vitest';
import { IDLE } from '../../../test/teams';
import { XENO, at, box, pit } from '../../../test/xeno';
import { clawing, sting, swingOf } from '../blade';
import { HEAVY_MAX, HEAVY_TAP } from '../constants/blade';
import { DASH_SPEED, SPRINT_SPEED } from '../constants/movement';
import {
  BLOW,
  CLAW_HEAVY,
  CLAW_LUNGE,
  CLAW_SURGE,
  HP_MAX,
  TAILS,
  XENO_CLAW,
  XENO_CLAW_FULL,
  XENO_DASH,
  XENO_PACE,
} from '../constants/health';
import { STRIKE, step } from '../gun';
import { wind } from '../gun/swing';
import { ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { decodeSnapshot } from '../protocol/decode';
import { encodeSnapshot } from '../protocol/encode';
import { Room } from '../room';
import { pouncing } from '../tackle';
import { EV, KEY, MODE } from '../types';
import type { Conn, Input, PlayerState } from '../types';
import { build } from '../world';

const { FIRE, BLADE } = KEY;
const CLAW = TAILS[BLOW.CLAW_L];
/** Its sprint, m/s. */
const SPRINT = SPRINT_SPEED * XENO_PACE;

const hit = (p: PlayerState, keys: number, armed = true, w = pit) =>
  step(p, { seq: 0, keys, yaw: 0, pitch: 0 }, w, 0, armed, [], XENO);
const xeno = (over: Partial<PlayerState> = {}) => at(-20, 0, { z: 50, yaw: 0, ...over });

/** FIRE held `held` steps (with `keys` all along), then `after` steps let go: the health each strike takes, by its step. */
const swipe = (p: PlayerState, held: number, after = 60, keys = 0) => {
  const out: [at: number, hp: number][] = [];
  for (let k = 0; k < held + after; k++) {
    if (hit(p, keys | (k < held ? FIRE : 0)) === STRIKE.CUT) {
      out.push([k, sting(p)]);
    }
  }
  return out;
};
/** Steps FIRE is held for a charge of `c`: the wind-up's, then one a tick from 1. */
const steps = (c: number) => CLAW.hold + c;

describe('a click and a charge', () => {
  it('swipes once a click, on its tick when let go in the wind-up, 2 after the last tick held past it', () => {
    for (const [held, strike] of [
      [1, 5],
      [2, 5],
      [4, 5],
      [5, 6],
      [6, 7],
      [steps(HEAVY_TAP - 1), steps(HEAVY_TAP - 1) + 1],
    ]) {
      expect(swipe(xeno(), held), `held ${held}`).toEqual([[strike, XENO_CLAW]]);
    }
  });

  it('strikes no one while FIRE is held, 3 s, then once, for the whole charge', () => {
    const p = xeno();
    for (let k = 0; k < 180; k++) {
      expect(hit(p, FIRE)).toBe(STRIKE.NONE);
    }
    expect([p.swing, p.charge, p.heavy]).toEqual([CLAW.ticks - CLAW.hold, HEAVY_MAX, false]);
    expect(swipe(p, 0)).toEqual([[CLAW_HEAVY.strike, XENO_CLAW_FULL]]);
    expect([p.swing, p.charge, p.heavy]).toEqual([0, 0, false]);
  });

  it('takes more the longer it charged: 2 under HEAVY_TAP, 5 at the full charge', () => {
    const hp = (c: number) => swipe(xeno(), steps(c)).map(([, h]) => h);
    expect(hp(HEAVY_TAP - 1)).toEqual([XENO_CLAW]);
    expect([hp(HEAVY_TAP), hp(HEAVY_MAX / 2), hp(HEAVY_MAX)]).toEqual([[3], [4], [XENO_CLAW_FULL]]);
  });

  it('is longer and further as a charged one, its arc the click’s', () => {
    const p = xeno();
    swipe(p, steps(HEAVY_MAX), 1);
    expect(swingOf(p, TAILS)).toEqual({
      ...CLAW,
      ticks: CLAW_HEAVY.ticks,
      strike: CLAW_HEAVY.strike,
      reach: CLAW.reach + CLAW_HEAVY.far,
    });
  });

  it('throws the other hand’s swipe at once on a fresh press after the strike, a charged one’s too', () => {
    for (const held of [1, steps(HEAVY_MAX)]) {
      const p = xeno();
      const strike = held === 1 ? 5 : held + CLAW_HEAVY.strike;
      swipe(p, held, strike - held + 1);
      expect(p.cut).toBe(BLOW.CLAW_L);
      hit(p, FIRE);
      expect([p.cut, p.swing, p.heavy, p.charge]).toEqual([BLOW.CLAW_R, CLAW.ticks, false, 1]);
    }
    // The fastest clicks there are strike every 6 steps, as before the charge.
    const p = xeno();
    const struck: number[] = [];
    for (let k = 0; k < 30; k++) {
      if (hit(p, k % 2 ? 0 : FIRE) === STRIKE.CUT) {
        struck.push(k);
      }
    }
    expect(struck).toEqual([5, 11, 17, 23, 29]);
  });

  it('hits a man in the room for 2 on a click and 5 on a full charge, without a stun', () => {
    const lost = (held: number) => {
      const r = new Room({}, ROOFTOPS);
      [ROLE.XENO, ROLE.MARINE].forEach((role, k) => {
        const c: Conn = { send: () => {} };
        r.connect(c);
        r.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role }));
      });
      type Pl = { info: { name: string }; state: PlayerState; bank?: number };
      const inner = r as unknown as { players(): Pl[]; apply(p: Pl, i: Input): void };
      const [x, m] = [0, 1].map(k => inner.players().find(p => p.info.name === `p${k}`)!);
      const [sx, sy, sz] = ROOFTOPS.teams[0].spawns[0];
      const spot = { x: sx, y: sy, mode: MODE.GROUND, stun: 0, yaw: 0, pitch: 0 };
      for (let k = 0; k < held + 30; k++) {
        // Face to face all along: it is about the blow.
        Object.assign(x.state, { ...spot, z: sz, vx: 0, vz: 0 });
        Object.assign(m.state, { ...spot, z: sz - 1 });
        x.bank = 99;
        inner.apply(x, { seq: k + 1, keys: k < held ? FIRE : 0, yaw: 0, pitch: 0 });
      }
      return [HP_MAX - m.state.hp, m.state.stun];
    };
    expect(lost(2)).toEqual([XENO_CLAW, 0]);
    expect(lost(steps(HEAVY_MAX))).toEqual([XENO_CLAW_FULL, 0]);
  });
});

describe('what drops or crosses the charge', () => {
  it('keeps the claws’ and the tail’s charges apart', () => {
    // The tail's button in a claw charge does nothing, held or not when FIRE is let go.
    const p = xeno();
    swipe(p, 30, 0);
    const c = p.charge!;
    hit(p, FIRE | BLADE);
    expect([clawing(p), p.charge, p.heavy]).toEqual([true, c + 1, false]);
    hit(p, BLADE);
    expect([clawing(p), p.charge, p.heavy]).toEqual([true, c + 1, true]);
    // FIRE in the tail's: no swipe, and it holds nothing once the button is let go.
    const q = xeno();
    for (let k = 0; k < 30; k++) {
      hit(q, BLADE | (k > 10 ? FIRE : 0));
    }
    expect([clawing(q), q.charge]).toEqual([false, 30]);
    hit(q, FIRE);
    expect([clawing(q), q.charge, q.heavy]).toEqual([false, 30, true]);
    // FIRE still held as the tail's strike ends: a swipe of its own, its charge from the start.
    while (q.heavy) {
      hit(q, FIRE);
    }
    expect([clawing(q), q.charge]).toEqual([true, 1]);
  });

  it('is dropped by a bump, busy hands, going down and the end of the match', () => {
    const charging = () => {
      const p = xeno();
      swipe(p, 40, 0);
      expect(p.charge).toBeGreaterThan(HEAVY_TAP);
      return p;
    };
    const bumped = Object.assign(charging(), { stun: 20, bump: true });
    hit(bumped, FIRE);
    expect([bumped.charge, bumped.swing, bumped.heavy]).toEqual([0, 0, false]);
    // Hands busy (a hang, a climb): wind() is told they are not free.
    const busy = charging();
    wind(pit, busy, { seq: 0, keys: FIRE, yaw: 0, pitch: 0 }, XENO, false);
    expect([busy.charge, busy.swing, busy.heavy]).toEqual([0, 0, false]);
    const over = charging();
    expect(hit(over, FIRE, false)).toBe(STRIKE.NONE);
    expect([over.charge, over.swing]).toEqual([0, 0]);
    // Down (as the host leaves him), then up at his spawn: nothing is let go.
    const p = Object.assign(charging(), { hp: 0, down: 5, swing: 0, charge: 0 });
    for (let k = 0; k < 40; k++) {
      expect(hit(p, 0)).toBe(STRIKE.NONE);
    }
    expect([p.charge, p.swing, p.heavy]).toEqual([0, 0, false]);
  });

  it('is dropped on a wall it clings to, where each press is one plain swipe', () => {
    // At the foot of the tower's side (x -60 to -50), looking at it (toward -x).
    const wall = (p: PlayerState, keys: number) =>
      step(p, { seq: 0, keys, yaw: Math.PI / 2, pitch: 0 }, pit, 0, true, [], XENO);
    const up = KEY.FORWARD | KEY.SPRINT;
    const p = at(-46, 0, { yaw: Math.PI / 2 });
    let most = 0;
    for (let k = 0; k < 90 && p.mode !== MODE.CLING; k++) {
      wall(p, up | FIRE);
      most = Math.max(most, p.charge!);
    }
    expect(most).toBeGreaterThan(HEAVY_TAP);
    expect([p.mode, p.charge, p.swing]).toEqual([MODE.CLING, 0, 0]);
    // Held on: nothing. Let go and pressed again, held: one swipe, no charge.
    const strikes = (n: number, keys: number) => {
      let c = 0;
      for (let k = 0; k < n; k++) {
        c += +(wall(p, keys) === STRIKE.CUT);
        expect(p.charge).toBe(0);
      }
      return c;
    };
    expect(strikes(30, FIRE)).toBe(0);
    expect(strikes(1, 0)).toBe(0);
    expect(strikes(40, FIRE)).toBe(1);
    expect(p.mode).toBe(MODE.CLING);
  });

  it('goes on the wire, charging and let go', () => {
    const p = xeno();
    swipe(p, 40, 0);
    const wire = () =>
      decodeSnapshot(encodeSnapshot({ tick: 1, players: [{ ...p, ack: 0, by: 0 }], ...IDLE }))!
        .players[0];
    const kept = (q: PlayerState) => [q.cut, q.swing, q.charge, q.heavy, q.vx, q.vz];
    expect(p.charge).toBe(40 - CLAW.hold);
    expect(kept(wire())).toEqual(kept(p));
    hit(p, 0);
    expect(p.heavy).toBe(true);
    expect(kept(wire())).toEqual(kept(p));
  });
});

describe('the bound', () => {
  /** How far ahead (-z) and how fast at most the release of a charge `c` takes it, `keys` held after it. */
  const bound = (c: number, over: Partial<PlayerState> = {}, keys = 0) => {
    const p = xeno(over);
    swipe(p, steps(c), 0);
    const [z, y] = [p.z, p.y];
    let [top, high] = [0, y];
    for (let k = 0; k < 40; k++) {
      hit(p, keys);
      top = Math.max(top, Math.hypot(p.vx, p.vz));
      high = Math.max(high, p.y);
      expect([p.dash, p.ev & EV.DASH, pouncing(p)]).toEqual([0, 0, false]);
    }
    return { far: z - p.z, top, up: high - y };
  };

  it('goes about 1.2 m along the look at a full charge, as the charge less, nothing on a tap', () => {
    const [none, tap, half, full] = [HEAVY_TAP - 1, HEAVY_TAP, 30, HEAVY_MAX].map(c => bound(c));
    expect(none.far).toBe(0);
    expect(full.far).toBeGreaterThan(1.1);
    expect(full.far).toBeLessThan(1.3);
    expect(half.far / full.far).toBeCloseTo(0.5, 1);
    expect(tap.far).toBeGreaterThan(0.2);
    expect(tap.far).toBeLessThan(half.far);
    expect(full.up).toBe(0);
  });

  it('stays under a sprint’s speed from a stand', () => {
    expect(CLAW_LUNGE).toBeLessThan(SPRINT);
    expect(bound(HEAVY_MAX).top).toBeLessThanOrEqual(CLAW_LUNGE + 1e-5);
  });

  it('starts from the ground alone', () => {
    for (const over of [
      { mode: MODE.AIR, ground: false, y: 60 },
      { stun: 90 },
    ] as Partial<PlayerState>[]) {
      const p = xeno(over);
      swipe(p, steps(HEAVY_MAX), 1);
      expect([p.heavy, p.vx, p.vz]).toEqual([true, 0, 0]);
    }
  });

  it('falls off an edge as from a run, no faster and never up', () => {
    const roof = build({ ...pit.def, brushes: [box([-30, -5, 49], [-10, 0, 60])] });
    const p = xeno({ z: 49.3 });
    for (let k = 0; k < steps(HEAVY_MAX); k++) {
      hit(p, FIRE, true, roof);
    }
    for (let k = 0; k < 20; k++) {
      hit(p, 0, true, roof);
      expect(Math.hypot(p.vx, p.vz)).toBeLessThanOrEqual(CLAW_LUNGE + 1e-5);
      expect(p.vy).toBeLessThanOrEqual(0);
    }
    expect([p.mode, p.y < 0]).toEqual([MODE.AIR, true]);
  });
});

describe('the bound at a full sprint (the user, 2026-12-22: it pushes there too)', () => {
  const RUN = KEY.FORWARD | KEY.SPRINT;
  /** A floor long enough for 10 s of it. */
  const road = build({ ...pit.def, brushes: [box([-50, -5, -400], [50, 0, 100])] });
  /** `n` steps at a sprint, `keys(k)` added: how far, the state at the end and its speed at each step. */
  const run = (n: number, keys: (k: number) => number) => {
    const p = xeno({ z: 90 });
    const speeds: number[] = [];
    for (let k = 0; k < n; k++) {
      hit(p, RUN | keys(k), true, road);
      speeds.push(Math.hypot(p.vx, p.vz));
      expect([p.dash, pouncing(p)]).toEqual([0, false]);
    }
    return { far: 90 - p.z, p, speeds };
  };
  /** At its sprint by then. */
  const T = 120;
  /** FIRE held from T for a charge `c`. */
  const fire = (c: number) => (k: number) => (k >= T && k < T + steps(c) ? FIRE : 0);

  it('gains nothing under half a charge, some from half up, 1.2 to 1.5 m at the full one, then the sprint again', () => {
    const gain = (c: number) => {
      const n = T + steps(c) + CLAW_HEAVY.ticks + 1;
      const r = run(n, fire(c));
      expect(r.speeds.at(-1)).toBeCloseTo(SPRINT, 4);
      expect(r.p.y).toBe(0);
      return { m: r.far - run(n, () => 0).far, top: Math.max(...r.speeds) / SPRINT };
    };
    expect(gain(HEAVY_MAX / 2 - 1)).toEqual({ m: 0, top: expect.closeTo(1, 5) });
    const [half, full] = [gain(HEAVY_MAX / 2), gain(HEAVY_MAX)];
    expect(half.m).toBeGreaterThan(0.2);
    expect(half.m).toBeLessThan(0.4);
    expect(half.top).toBeCloseTo(1 + CLAW_SURGE.half, 4);
    expect(full.m).toBeGreaterThanOrEqual(1.2);
    expect(full.m).toBeLessThan(1.5);
    expect(full.top).toBeCloseTo(1 + CLAW_SURGE.full, 4);
    expect(full.top * SPRINT).toBeLessThan(0.7 * DASH_SPEED * XENO_DASH);
  });

  it('is no travel tool: under 8 % over 10 s of charges let go, with a jump, a crouch or a cut at each or not', () => {
    const n = 600;
    let worst = 0;
    const base = run(T, () => 0).far;
    for (const extra of [0, KEY.JUMP, KEY.CROUCH]) {
      for (const c of [HEAVY_MAX / 2, 45, HEAVY_MAX]) {
        // The next press as the swing ends, or just after the strike, or late in the recovery.
        for (const next of [CLAW_HEAVY.ticks + 1, 6, 17]) {
          for (const late of extra ? [0, 1, 6, 14] : [0]) {
            const at = (k: number) => (k < T ? -1 : (k - T) % (steps(c) + next));
            const add = (k: number) => {
              const j = at(k) - steps(c) - late;
              return j >= 0 && j < 3 ? extra : 0;
            };
            const claws = run(T + n, k => add(k) | (at(k) >= 0 && at(k) < steps(c) ? FIRE : 0));
            const plain = run(T + n, add);
            const more = (claws.far - base) / (plain.far - base) - 1;
            worst = Math.max(worst, more);
          }
        }
      }
    }
    expect(worst).toBeGreaterThan(0.05);
    expect(worst).toBeLessThan(0.08);
  });

  it('gives a jump no more than a sprint’s: a tenth of a metre at most', () => {
    const loose = T + steps(HEAVY_MAX);
    const jump = (keys: (k: number) => number, at: number) => {
      const p = xeno({ z: 90 });
      let from = 0;
      for (let k = 0; ; k++) {
        if (k === at) {
          from = p.z;
        }
        hit(p, RUN | keys(k) | (k === at ? KEY.JUMP : 0), true, road);
        if (k > at && p.mode !== MODE.AIR) {
          return from - p.z;
        }
      }
    };
    for (const late of [0, 1, 2, 8, 15, 21]) {
      const more = jump(fire(HEAVY_MAX), loose + late) - jump(() => 0, loose + late);
      expect(more, `${late}`).toBeGreaterThanOrEqual(0);
      expect(more, `${late}`).toBeLessThan(0.1);
    }
  });

  it('is at the sprint’s speed at once when the next swipe cuts it short', () => {
    const loose = T + steps(HEAVY_MAX);
    const r = run(loose + 7, k => fire(HEAVY_MAX)(k) | (k === loose + 6 ? FIRE : 0));
    expect(r.speeds.at(-2)).toBeGreaterThan(1.3 * SPRINT);
    expect([r.p.heavy, r.p.cut]).toEqual([false, BLOW.CLAW_R]);
    expect(r.speeds.at(-1)).toBeCloseTo(SPRINT, 4);
  });
});
