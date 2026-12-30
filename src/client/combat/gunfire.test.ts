// The marine's pistol and rifle heard (gunfire.ts): who has them, their takes, their tails, their reloads.
import { describe, expect, it, vi } from 'vitest';
import { GUN_RELOAD, RIFLE_RELOAD } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { GUN_CUES } from '../gun/data/reload';
import { DRIFT } from '../sfx/guns/data/levels';
import { SOUND } from '../sfx/sounds';
import { createGunfire } from './gunfire';
import { player, setup } from './testing';

const PISTOL = [SOUND.PISTOL_OUT, SOUND.PISTOL_IN, SOUND.PISTOL_HOME, SOUND.PISTOL_READY];
const RIFLE = [SOUND.RIFLE_OUT, SOUND.RIFLE_IN, SOUND.RIFLE_HOME, SOUND.RIFLE_READY];
const RIFLED: Partial<PlayerState> = { rifled: true, clip: 60 };

describe('the shots', () => {
  it('never play the same take twice running, all four of them, hardly off their pitch', () => {
    const audio = { play: vi.fn() };
    const guns = createGunfire(audio);
    for (let i = 0; i < 60; i++) {
      guns.shot(1, 'rifle');
    }
    const ids = audio.play.mock.calls.map(c => c[0]);
    expect(ids.some((id, i) => id === ids[i - 1])).toBe(false);
    expect([...new Set(ids)].sort()).toEqual([
      SOUND.RIFLE_SHOT,
      SOUND.RIFLE_SHOT_B,
      SOUND.RIFLE_SHOT_C,
      SOUND.RIFLE_SHOT_D,
    ]);
    for (const [, , , rate] of audio.play.mock.calls) {
      expect(Math.abs(rate - 1)).toBeLessThan(DRIFT + 1e-9);
    }
  });

  it('cut the tail of the same shooter’s last, and no other’s', () => {
    const cuts = [vi.fn(), vi.fn(), vi.fn()];
    let n = 0;
    const guns = createGunfire({ play: () => cuts[n++] });
    guns.shot(1, 'pistol');
    guns.shot(2, 'pistol', [3, 1, 0]);
    expect(cuts[0]).not.toHaveBeenCalled();
    guns.shot(1, 'pistol');
    expect(cuts[0]).toHaveBeenCalledTimes(1);
    expect(cuts[1]).not.toHaveBeenCalled();
  });

  it('leave the plasma’s tail and rising pitch to the Hunter’s pistol', () => {
    const series = (hunter: boolean) => {
      const { combat, frame, audio } = setup(() => hunter);
      const sided = hunter;
      for (let i = 0; i < 5; i++) {
        combat.step(player({ sided, shots: i }), player({ sided, shots: i + 1 }));
        for (let k = 0; k < 7; k++) {
          frame(player({ sided, shots: i + 1 }));
        }
      }
      for (let k = 0; k < 30; k++) {
        frame(player({ sided, shots: 5 }));
      }
      return audio.play.mock.calls.map(c => c[0]);
    };
    const his = series(true);
    expect(his.filter(id => id === SOUND.LASER)).toHaveLength(5);
    expect(his).toContain(SOUND.PLASMA_TAIL);
    const marine = series(false);
    expect(marine).not.toContain(SOUND.LASER);
    expect(marine).not.toContain(SOUND.PLASMA_TAIL);
    expect(marine.filter(id => id >= SOUND.PISTOL_SHOT && id <= SOUND.PISTOL_SHOT_D)).toHaveLength(
      5,
    );
  });
});

describe('the reloads', () => {
  /** The sounds of a reload of `ticks`, the ticks each came at, the player as `o`, another's when `far`. */
  const heard = (
    o: Partial<PlayerState>,
    ticks: number,
    far = false,
    hunter = false,
    stop?: Partial<PlayerState>,
  ) => {
    const { frame, audio } = setup(() => hunter);
    const out: [number, number][] = [];
    for (let t = -2; t <= ticks + 30; t++) {
      const left = t < 0 ? 0 : Math.max(0, ticks - t);
      const now = stop && t > ticks / 2 ? { ...o, reload: 0, ...stop } : { ...o, reload: left };
      const before = audio.play.mock.calls.length;
      if (far) {
        frame(player(), [player({ id: 2, x: 5, z: -3, ...now })]);
      } else {
        frame(player(now));
      }
      for (const [id, at] of audio.play.mock.calls.slice(before)) {
        expect(!!at).toBe(far);
        out.push([id, t]);
      }
    }
    return out;
  };

  it.each([
    ['pistol', {}, GUN_RELOAD, PISTOL],
    ['rifle', RIFLED, RIFLE_RELOAD, RIFLE],
  ] as const)(
    'of the %s sound on the hand’s moments, his own and another’s',
    (gun, o, ticks, ids) => {
      for (const far of [false, true]) {
        const all = heard(o, ticks, far);
        expect(all.map(([id]) => id)).toEqual(ids);
        GUN_CUES[gun].forEach((c, i) =>
          expect(Math.abs(all[i][1] - c * ticks)).toBeLessThanOrEqual(1),
        );
        expect(all[3][1]).toBe(ticks);
      }
    },
  );

  it('stop as the weapon changes, which powers up, and as he dies', () => {
    const swap = heard({}, GUN_RELOAD, false, false, RIFLED).map(([id]) => id);
    expect(swap).toEqual([SOUND.PISTOL_OUT, SOUND.BOOT]);
    const dead = heard({}, GUN_RELOAD, true, false, { down: 100 }).map(([id]) => id);
    expect(dead).toContain(SOUND.PISTOL_OUT);
    for (const id of [SOUND.PISTOL_IN, SOUND.PISTOL_HOME, SOUND.PISTOL_READY]) {
      expect(dead).not.toContain(id);
    }
  });

  it('leave the Hunter’s pistol its own', () => {
    const his = heard({ sided: true }, GUN_RELOAD, false, true).map(([id]) => id);
    expect(his).toEqual([SOUND.EJECT, SOUND.CLICK, SOUND.BOOT]);
  });
});
