// The xenos' charged claws heard: driven by the host's own swing (shared/gun.ts), tick by tick.
import { describe, expect, it, vi } from 'vitest';
import { XENO, at, pit } from '../../../test/xeno';
import { HEAVY_MAX, HEAVY_TAP } from '../../shared/constants/blade';
import { BLOW, TAILS } from '../../shared/constants/health';
import { step } from '../../shared/gun';
import { TICK_HZ } from '../../shared/constants/core';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { secondsOf } from '../sfx/render';
import { SOUND } from '../sfx/sounds';
import { createCombat } from '.';
import { CLAW_RAISE } from './constants';
import { VIEW, WORLD, player, setup } from './testing';

const { hold } = TAILS[BLOW.CLAW_L];
/** Ticks FIRE is held for a full charge. */
const FULL = hold + HEAVY_MAX;

/** A combat whose players 1 to 3 are xenos (`beasts`); `cuts` has each sound's that was cut short. */
const rig = (beasts = new Set([1, 2, 3])) => {
  const t = setup();
  const cuts: number[] = [];
  const play = vi.fn(
    (id: number, ..._: unknown[]) =>
      () =>
        void cuts.push(id),
  );
  const none = undefined;
  const isBeast = (id: number) => beasts.has(id);
  const { hud, fx, tracer, ctl, balls } = t;
  const combat = createCombat(
    WORLD,
    { play },
    hud,
    fx,
    tracer,
    ctl,
    balls,
    none,
    none,
    none,
    isBeast,
  );
  let now = 1000;
  const frame = (me: PlayerState | undefined, others: PlayerState[] = []) =>
    combat.frame(me && VIEW, me, others, 0, 1 / 60, (now += 1000 / 60));
  return { play, combat, frame, beasts, cuts, ids: () => play.mock.calls.map(c => c[0]) };
};
const xeno = (o: Partial<PlayerState> = {}) => at(-20, 0, { id: 1, z: 50, yaw: 0, ...o });
/** `n` steps of `p` by the host with FIRE down or not, then `each`. */
const run = (p: PlayerState, n: number, fire: boolean, each: () => void) => {
  for (let k = 0; k < n; k++) {
    const keys = fire ? KEY.FIRE : 0;
    step(p, { seq: 0, keys, yaw: 0, pitch: 0 }, pit, 0, true, [], XENO);
    each();
  }
};

describe('the charged claws heard (the user, 2026-12-22: a movement that splits the air)', () => {
  it.each([1, 3, 6, hold + CLAW_RAISE.from - 1])(
    'a click of %i ticks is its swipe alone, as before',
    held => {
      const { frame, ids, cuts } = rig();
      const [me, foe] = [xeno(), xeno({ id: 2 })];
      frame(me, [foe]);
      run(foe, held, true, () => frame(me, [foe]));
      run(foe, 40, false, () => frame(me, [foe]));
      expect(ids()).toEqual([SOUND.CLAW]);
      expect(cuts).toEqual([]);
    },
  );

  it('sweeps the air once as the arm goes up, over before the full charge, then nothing while held', () => {
    const { frame, ids, play } = rig();
    const p = xeno();
    frame(p);
    let started = 0;
    run(p, FULL + 150, true, () => {
      frame(p);
      started ||= play.mock.calls.length ? p.charge! : 0;
    });
    expect(ids()).toEqual([SOUND.XENO_SWEEP]);
    // At the latest it can start and the slowest it plays (cues.ts rate()).
    const secs = secondsOf(SOUND.XENO_SWEEP) / 0.94;
    expect(started).toBe(CLAW_RAISE.from);
    expect((CLAW_RAISE.from + CLAW_RAISE.late) / TICK_HZ + secs).toBeLessThan(HEAVY_MAX / TICK_HZ);
  });

  it('whooshes with the swipe as it is let go, fuller and longer with the charge', () => {
    const [half, full] = [HEAVY_MAX / 2, HEAVY_MAX + 60].map(c => {
      const { frame, play, ids, cuts } = rig();
      const [me, foe] = [player({ id: 9 }), xeno({ id: 2 })];
      frame(me, [foe]);
      run(foe, hold + c, true, () => frame(me, [foe]));
      run(foe, 1, false, () => frame(me, [foe]));
      expect(ids()).toEqual([SOUND.XENO_SWEEP, SOUND.XENO_WHOOSH, SOUND.CLAW]);
      // What is left of the sweep goes as the blow starts.
      expect(cuts).toEqual([SOUND.XENO_SWEEP]);
      run(foe, 40, false, () => frame(me, [foe]));
      expect(ids()).toHaveLength(3);
      // Both where it stands.
      expect(play.mock.calls.every(a => (a[1] as number[])[0] === foe.x)).toBe(true);
      return play.mock.calls[1] as unknown as [number, unknown, number, number];
    });
    expect(full[2]).toBeGreaterThan(half[2] + 2);
    expect(full[3]).toBeLessThan(half[3]);
  });

  it.each<[string, (p: PlayerState, beasts: Set<number>) => void]>([
    ['let go under a charge', p => ((p.swing = 0), (p.charge = 0))],
    ['its death', p => (p.down = 60)],
    ['a change of class', (_, beasts) => beasts.clear()],
  ])('is cut short by %s, with no whoosh, the own and another’s', (_, drop) => {
    const { frame, ids, beasts, cuts } = rig();
    const [me, foe] = [xeno(), xeno({ id: 2 })];
    frame(me, [foe]);
    for (let k = 0; k < hold + HEAVY_TAP; k++) {
      run(me, 1, true, () => {});
      run(foe, 1, true, () => frame(me, [foe]));
    }
    expect(ids()).toEqual([SOUND.XENO_SWEEP, SOUND.XENO_SWEEP]);
    drop(me, beasts);
    drop(foe, beasts);
    frame(me, [foe]);
    frame(me, [foe]);
    expect(cuts).toEqual([SOUND.XENO_SWEEP, SOUND.XENO_SWEEP]);
    expect(ids()).not.toContain(SOUND.XENO_WHOOSH);
  });

  it('is cut short when its xeno leaves, or the own player is gone', () => {
    const { frame, cuts } = rig();
    const [me, foe] = [xeno(), xeno({ id: 2 })];
    frame(me, [foe]);
    for (let k = 0; k < hold + HEAVY_TAP; k++) {
      run(me, 1, true, () => {});
      run(foe, 1, true, () => frame(me, [foe]));
    }
    frame(me, []);
    expect(cuts).toHaveLength(1);
    frame(undefined, []);
    expect(cuts).toHaveLength(2);
  });

  it('comes with no laser: the right claw’s number is an ARC cut’s, which throws an arc', () => {
    const { frame, combat, ids } = rig();
    const p = xeno({ cut: BLOW.CLAW_L });
    frame(p);
    const live = (n: number, fire: boolean) => {
      for (let k = 0; k < n; k++) {
        const a = { ...p };
        run(p, 1, fire, () => {});
        combat.step(a, p);
        frame(p);
      }
    };
    live(FULL, true);
    expect(p.cut).toBe(BLOW.CLAW_R);
    live(40, false);
    expect(ids()).toEqual([SOUND.XENO_SWEEP, SOUND.XENO_WHOOSH, SOUND.CLAW]);
  });
});
