import { describe, expect, it } from 'vitest';
import {
  FORWARD,
  JUMP,
  FIRE,
  LEFT,
  RIGHT,
  BLADE,
  SPECIAL,
  hit,
  go,
  tap,
  armed,
  sword,
} from '../../../test/gun';
import { EAST, yard } from '../../../test/yard';
import { AMMO_MAX } from '../constants/guns';
import { CUTS, HEAVY, HEAVY_MAX, HEAVY_TAP } from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { swingOf } from '../blade';
import { STRIKE, step } from '../gun';
import { KITS } from '../kit';
import { onWire } from '../protocol/input';
import { CUT, KEY, MODE } from '../types';
import type { PlayerState } from '../types';

describe('the swing', () => {
  /** The strikes of `n` steps holding `keys`, as the steps they came on. */
  const struck = (p: PlayerState, n: number, keys: number): number[] =>
    Array.from({ length: n }, (_, k) => (hit(p, keys) === STRIKE.CUT ? k : -1)).filter(k => k >= 0);

  it('starts with FIRE and a katana in hand: the swing is the cut’s ticks, the cut is the keys’', () => {
    for (const [keys, cut] of [
      [FIRE | FORWARD, CUT.THRUST],
      [FIRE | LEFT, CUT.LEFT],
      [FIRE | RIGHT, CUT.RIGHT],
      [FIRE, CUT.SLASH],
      [FIRE | KEY.BACK, CUT.SLASH],
      [FIRE | LEFT | RIGHT, CUT.SLASH],
      [FIRE | FORWARD | LEFT | RIGHT, CUT.THRUST],
    ]) {
      const p = sword();
      expect(hit(p, keys), `keys ${keys}`).toBe(STRIKE.NONE);
      expect([p.cut, p.swing], `keys ${keys}`).toEqual([cut, CUTS[cut].ticks]);
    }
  });

  it('counts down one a step, strikes once on the step CUTS[cut].strike ticks in, and ends after ticks', () => {
    for (const cut of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      const { ticks, strike } = CUTS[cut];
      const keys = [FORWARD, LEFT, RIGHT, 0][cut];
      const p = sword();
      hit(p, FIRE | keys);
      const hits: number[] = [];
      for (let k = 1; k < ticks; k++) {
        // The tick the swing says the strike is on: `ticks - swing === strike`, after the step.
        const r = hit(p, keys);
        expect(p.swing, `cut ${cut} step ${k}`).toBe(ticks - k);
        if (r === STRIKE.CUT) {
          hits.push(k);
          expect(ticks - (p.swing ?? 0)).toBe(strike);
        }
        expect(r).not.toBe(STRIKE.SHOT);
      }
      expect(hits, `cut ${cut}`).toEqual([strike]);
      // One more step ends it.
      expect(hit(p, keys)).toBe(STRIKE.NONE);
      expect(p.swing).toBe(0);
    }
  });

  it('is not cancelled or repeated by FIRE: held, it waits at the top of its wind-up; tapped, one swing is one cut', () => {
    const held = sword();
    const { ticks, strike, hold } = CUTS[CUT.SLASH];
    expect(struck(held, ticks * 3, FIRE)).toEqual([]);
    expect([held.swing, held.charge]).toEqual([ticks - hold, HEAVY_MAX]);
    // A tap and nothing after: the cut still comes.
    const tap = sword();
    hit(tap, FIRE);
    expect(struck(tap, ticks * 2, 0)).toEqual([strike - 1]);
    expect(tap.swing).toBe(0);
    // FIRE pressed again in the middle of a swing starts nothing.
    const again = sword();
    hit(again, FIRE);
    for (let k = 0; k < 5; k++) {
      hit(again, 0);
    }
    hit(again, FIRE | FORWARD);
    expect([again.cut, again.swing]).toEqual([CUT.SLASH, ticks - 6]);
  });

  it('charges at the top of its wind-up while FIRE is held, and lets a heavy cut go: slower, its own timer', () => {
    for (const [cut, keys] of [
      [CUT.THRUST, FORWARD],
      [CUT.LEFT, LEFT],
      [CUT.SLASH, 0],
    ]) {
      const { ticks, hold } = CUTS[cut];
      const p = sword();
      // Held well past the top: it stays there, the charge capped.
      expect(struck(p, hold + HEAVY_MAX + 20, FIRE | keys)).toEqual([]);
      expect([p.cut, p.swing, p.charge, !!p.heavy]).toEqual([cut, ticks - hold, HEAVY_MAX, false]);
      // Let go: the heavy release from the top, HEAVY times as slow, one strike at its own tick.
      const heavy = swingOf({ cut, heavy: true });
      expect(heavy.ticks).toBe(Math.round((ticks - hold) * HEAVY));
      expect(hit(p, keys)).toBe(STRIKE.NONE);
      expect([p.swing, p.charge, p.heavy]).toEqual([heavy.ticks, 0, true]);
      expect(struck(p, heavy.ticks + 5, keys)).toEqual([heavy.strike - 1]);
      expect([p.swing, p.heavy]).toEqual([0, false]);
    }
  });

  it('goes on as it was when let go before HEAVY_TAP, and charges neither a special nor in a hang', () => {
    const { ticks, strike, hold } = CUTS[CUT.SLASH];
    const p = sword();
    struck(p, hold + 1 + HEAVY_TAP - 2, FIRE);
    expect(p.charge).toBe(HEAVY_TAP - 2);
    expect(struck(p, ticks, 0)).toEqual([strike - hold - 1]);
    expect(p.heavy).toBe(false);
    // A special (G or the right button) runs through its top with FIRE held.
    const q = sword();
    hit(q, FIRE | SPECIAL);
    const special = CUTS[q.cut!];
    expect(special.hold).toBe(-1);
    expect(struck(q, special.ticks - 1, FIRE)).toEqual([special.strike - 1]);
    expect(q.heavy ?? false).toBe(false);
  });

  it('keeps the cut of the swing whatever the keys do after it starts', () => {
    const p = sword();
    hit(p, FIRE | FORWARD);
    for (let k = 0; k < 10; k++) {
      hit(p, LEFT | RIGHT | KEY.BACK);
    }
    expect(p.cut).toBe(CUT.THRUST);
  });

  it('does not fire the gun while the katana is in hand', () => {
    const p = armed(0, 0, { blade: true });
    for (let k = 0; k < 120; k++) {
      expect(hit(p, FIRE | BLADE)).not.toBe(STRIKE.SHOT);
    }
    expect([p.shots, p.ammo, p.cool]).toEqual([0, AMMO_MAX, 0]);
    // No gun at all: the katana is in hand, and swings.
    const q = sword();
    for (let k = 0; k < 120; k++) {
      hit(q, FIRE);
    }
    expect(q.shots).toBe(0);
    // With the gun in hand the katana does not swing: a tap fires the gun.
    const r = armed(0, 0, { blade: true });
    expect(tap(r)).toBe(true);
    expect([r.swing, r.shots]).toEqual([0, 1]);
  });

  it('never counts a cut as a shot, and a shot as a cut', () => {
    const p = armed(0, 0, { blade: true });
    const seen = new Set<number>();
    for (let k = 0; k < 300; k++) {
      const before = p.shots;
      // Swap the weapon every 40 steps, tapping FIRE all the while.
      const r = hit(p, (k % 2 ? 0 : FIRE) | (k % 80 < 40 ? BLADE : 0));
      seen.add(r);
      expect(r === STRIKE.SHOT, `step ${k}`).toBe(((p.shots - before) & 255) === 1);
    }
    expect([...seen].sort()).toEqual([STRIKE.NONE, STRIKE.SHOT, STRIKE.CUT]);
  });

  it('does not start in a hang or a climb, and does before and after', () => {
    const p = sword(8.5, 0);
    go(p, FORWARD | JUMP | FIRE);
    const modes = new Set<number>();
    let busy = 0;
    let swung = 0;
    for (let k = 0; k < 90; k++) {
      const before = p.swing ?? 0;
      // Never a new swing in the hands-busy steps: a swing only runs down there.
      hit(p, FORWARD | FIRE);
      modes.add(p.mode);
      if (p.mode === MODE.HANG || p.mode === MODE.CLIMB) {
        busy++;
        expect(p.swing, `step ${k}`).toBeLessThanOrEqual(Math.max(0, before - 1));
      }
      swung += +((p.swing ?? 0) > 0);
    }
    expect(modes.has(MODE.HANG) && modes.has(MODE.CLIMB)).toBe(true);
    expect(busy).toBeGreaterThan(5);
    expect(swung).toBeGreaterThan(20);
    // A player already in a hang cannot start one.
    const q = sword(0, 0, { mode: MODE.HANG, edge: 2, wall: 1 });
    hit(q, FIRE);
    expect(q.swing).toBe(0);
  });

  it('swings on the move: running, in the air, wall-running, sliding and crouching', () => {
    for (const mode of [MODE.GROUND, MODE.AIR, MODE.WALLRUN, MODE.SLIDE, MODE.CROUCH]) {
      const p = sword(0, 0, { mode });
      hit(p, FIRE | FORWARD);
      expect(p.swing, `mode ${mode}`).toBe(CUTS[CUT.THRUST].ticks);
    }
  });

  it('does not swing, strike or finish a swing in a match that is over, and not while down', () => {
    const p = sword();
    expect(step(p, onWire({ keys: FIRE, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, false)).toBe(
      STRIKE.NONE,
    );
    expect(p.swing).toBe(0);
    const q = sword(0, 0, { swing: 20, cut: CUT.SLASH });
    for (let k = 0; k < 30; k++) {
      expect(step(q, onWire({ keys: 0, yaw: EAST, pitch: 0, seq: 0 }), yard, 0, false)).toBe(
        STRIKE.NONE,
      );
    }
    // Down: the keys are dropped, nothing starts.
    const d = sword(0, 0, { down: 30, hp: 0 });
    for (let k = 0; k < 10; k++) {
      expect(hit(d, FIRE)).toBe(STRIKE.NONE);
    }
    expect(d.swing).toBe(0);
  });

  it('is replayed the same twice: the step is deterministic', () => {
    const run = () => {
      const p = armed(0, 0, { blade: true });
      const out: number[] = [];
      for (let k = 0; k < 400; k++) {
        const keys =
          (k % 97 < 60 ? FIRE : 0) | (k % 31 < 15 ? BLADE : 0) | [FORWARD, LEFT, 0, RIGHT][k % 4];
        out.push(
          hit(p, keys, EAST + k * 0.01),
          p.swing ?? 0,
          p.cut ?? 0,
          +!!p.wield,
          p.ammo,
          p.shots,
        );
      }
      return out;
    };
    expect(run()).toEqual(run());
  });
});

describe('the katana through a respawn and the shock', () => {
  it('is gone, with the swing, when he gets up at a spawn', () => {
    const p = sword(0, 0, { swing: 20, cut: CUT.RIGHT, hp: 0, down: 2, wield: true });
    go(p, 0);
    go(p, 0);
    expect(p).toMatchObject({ blade: false, wield: false, swing: 0, cut: 0, down: 0, hp: HP_MAX });
    // The kill floor does the same.
    const q = sword(0, 0, { swing: 20, cut: CUT.RIGHT });
    q.y = -60;
    go(q, 0);
    expect(q).toMatchObject({ blade: false, wield: false, swing: 0 });
  });

  it('clears zap when the stumble runs out, and not before', () => {
    const p = armed(0, 0, { stun: 5, zap: true });
    for (let k = 0; k < 4; k++) {
      go(p, 0);
      expect(p.zap, `step ${k}`).toBe(true);
    }
    go(p, 0);
    expect([p.stun, p.zap]).toEqual([0, false]);
    // A zap with no stumble (a stale flag) is dropped at once.
    const q = armed(0, 0, { zap: true });
    go(q, 0);
    expect(q.zap).toBe(false);
  });
});

describe('cuts chained (the user, 2026-12-26)', () => {
  /** The cuts of `n` steps, with a press every `every` steps, as [step it started, cut]. */
  const cutsOf = (p: PlayerState, n: number, every: number, keys: number, kit = KITS[0]) => {
    const seen: number[][] = [];
    for (let k = 0; k < n; k++) {
      const was = p.swing ?? 0;
      const i = onWire({ keys: k % every ? keys : keys | FIRE, yaw: EAST, pitch: 0, seq: 0 });
      step(p, i, yard, 0, true, [], kit);
      if ((p.swing ?? 0) > was) {
        seen.push([k, p.cut!]);
      }
    }
    return seen;
  };

  it('flow left, right, down and left again from where the blade ends, no faster than one by one', () => {
    const [across, down] = [CUTS[CUT.LEFT].ticks, CUTS[CUT.SLASH].ticks];
    expect(cutsOf(sword(), 100, 6, LEFT)).toEqual([
      [0, CUT.LEFT],
      [across, CUT.RIGHT],
      [2 * across, CUT.SLASH],
      [2 * across + down, CUT.LEFT],
    ]);
  });

  it('one press makes one cut more, and none before the wind-up is over', () => {
    const p = sword();
    hit(p, FIRE | LEFT);
    hit(p, 0);
    hit(p, FIRE);
    expect(p.chain).toBe(false);
    for (let k = 0; k < 8; k++) {
      hit(p, 0);
    }
    hit(p, FIRE);
    expect(p.chain).toBe(true);
    const cuts = cutsOf(p, 90, 1000, 0).filter(([k]) => k);
    expect(cuts.map(c => c[1])).toEqual([CUT.RIGHT]);
    expect(p).toMatchObject({ swing: 0, chain: false });
  });

  it('never by the Hunter’s blades, nor through a fall', () => {
    const hunter = KITS.find(k => k.hunter)!;
    const p = sword();
    cutsOf(p, 60, 6, LEFT, hunter);
    expect(p.chain).toBe(false);
    const q = sword(0, 0, { swing: 5, cut: CUT.LEFT, chain: true, hp: 0, down: 9, wield: true });
    hit(q, 0);
    expect(q.chain).toBe(false);
  });
});
