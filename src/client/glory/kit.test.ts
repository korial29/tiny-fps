import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EXEC, GLORY_TICKS } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { stance } from '../soldier/stance';
import type { Runner } from '../soldier/types';
import type { Kills } from './kills';
import { fillGlory, glory, gloryReady, loadGlory, withGlory } from './kit';
import { MOVES, pick } from './moves';

/** The moves as the setup filled them, taken out: the page before their chunk is in. */
let code: Partial<Kills>;
beforeEach(() => {
  code = { ...glory };
  Object.keys(glory).forEach(k => delete glory[k as keyof Kills]);
});
afterEach(() => fillGlory(code));

/** A kill of a marine by `role`, a blade in hand or not, drawn through: whether a move of glory/ was ever its. */
const kill = (role: number, wield: boolean) => {
  const ticks = role === ROLE.XENO ? GLORY_TICKS : EXEC.TICKS;
  const book = new Map<number, Runner>();
  const looks = new Map([
    [1, { role }],
    [2, { role: ROLE.MARINE }],
  ]);
  let moved = false;
  for (let e = -2; e < ticks + 60; e += 4) {
    const lock = e >= 0 ? Math.max(ticks - e, 0) : 0;
    const up = { ...STILL, ground: true, hp: 50, ammo: 30, pitch: 0, x: 0, y: 0, vy: 0 };
    const exec = (who: number) => (lock && role !== ROLE.XENO ? who : 0);
    const two = [
      { ...up, id: 1, z: 1, yaw: 0, lock, foe: 2, exec: exec(EXEC.KILLER), wield },
      { ...up, id: 2, z: 0, yaw: Math.PI, lock, foe: 1, exec: exec(EXEC.VICTIM) },
    ] as PlayerState[];
    if (e >= ticks) {
      Object.assign(two[1], { hp: 0, down: 300, lost: LIMB.HEAD });
    }
    animate(book, two, 1 / 15, undefined, undefined, [], undefined, looks);
    for (const r of book.values()) {
      const v: number[] = [];
      soldier(v, r, [0.1, 0.8, 0.2], 1);
      expect(v.every(Number.isFinite)).toBe(true);
      expect(stance(r).s.pos.flat().every(Number.isFinite)).toBe(true);
      moved ||= !!r.glory;
    }
  }
  return moved;
};

const KILLS: [name: string, role: number, wield: boolean][] = [
  ['the fists', ROLE.MARINE, false],
  ['the katana', ROLE.NINJA, true],
  ["the Hunter's blades", ROLE.HUNTER, true],
];

describe('the glory kills’ chunk', () => {
  it.each([...KILLS, ['the xeno', ROLE.XENO, false] as const])(
    'draws a kill of %s as before the moves until it is in',
    (_, role, wield) => {
      expect(gloryReady()).toBe(false);
      expect(kill(role, wield)).toBe(false);
    },
  );

  it.each(KILLS)('and as its move once it is: %s', async (_, role, wield) => {
    await loadGlory();
    fillGlory(code);
    expect(kill(role, wield)).toBe(true);
  });

  it('lets the match start at once with it in, and all the same when it does not load', async () => {
    const then = vi.fn();
    withGlory(then, () => Promise.reject(new Error('offline')));
    expect(then).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(then).toHaveBeenCalledTimes(1));
    fillGlory(code);
    withGlory(then);
    expect(then).toHaveBeenCalledTimes(2);
  });

  it('runs every move through at load, and leaves the next kill its own', () => {
    fillGlory(code);
    const steps = glory.warmKills!();
    expect(steps).toHaveLength(MOVES.length + 1);
    steps.forEach(step => step());
    expect(pick(0)).toBe(MOVES[0]);
  });
});
