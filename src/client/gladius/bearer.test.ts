// The marine's sabre on the players of the game (the user, 2026-12-31: the katana is now exclusively a ninja weapon).
import { afterEach, describe, expect, it } from 'vitest';
import { man, watch } from '../../../test/body';
import { CUTS, GUARD_FULL } from '../../shared/constants/blade';
import { EXEC } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { CUT } from '../../shared/types';
import type { Choice, PlayerState } from '../../shared/types';
import { createBody } from '../body/create';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { setBoss } from '../survival/look';
import { BLADE } from './data';
import { seatAxes, seatOf } from './sword';

const DT = 1 / 60;
const armed = (o: Partial<PlayerState> = {}) => man({ blade: true, wield: true, ...o });
const reach = BLADE.base + BLADE.long;

afterEach(() => setBoss(undefined));

/** A runner who held `o` for 1.5 s: himself, and how far the farthest vertex drawn is along his hand's blade. */
const runner = (role: number, o: Partial<PlayerState> = {}) => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role } as Choice]]);
  const p = armed(o);
  for (let i = 0; i < 90; i++) {
    animate(book, [p], DT, undefined, undefined, undefined, undefined, looks);
  }
  const out: number[] = [];
  const s = soldier(out, book.get(1)!, [0.1, 0.8, 0.2])!;
  const at = seatOf(s.pos[J.HAND_R], s.rot[J.HAND_R]);
  const f = seatAxes(s.rot[J.HAND_R])[2];
  let tip = 0;
  for (let i = 0; i < out.length; i += STRIDE) {
    const v = [out[i] - at[0], out[i + 1] - at[1], out[i + 2] - at[2]] as Vec3;
    const along = v[0] * f[0] + v[1] * f[1] + v[2] * f[2];
    // On the blade's own line only.
    if (Math.hypot(...v) ** 2 - along ** 2 < 0.06 ** 2) {
      tip = Math.max(tip, along);
    }
  }
  return { r: book.get(1)!, tip };
};

describe('the blade in the hand of', () => {
  it.each([
    ['marine', ROLE.MARINE],
    ['astronaut', ROLE.ASTRONAUT],
  ])('a %s is the laser sabre', (_, role) => {
    const { r, tip } = runner(role);
    expect(r.bout?.hilt).toBe(true);
    expect(tip).toBeGreaterThan(reach - 0.06);
    expect(tip).toBeLessThan(reach + 0.06);
  });

  it('a ninja is his katana, and the guards keep their halberd and the Dictator his blade', () => {
    expect(runner(ROLE.NINJA).r.bout).toBeUndefined();
    expect(runner(ROLE.MARINE, { halberd: true }).r.bout).toBeUndefined();
    setBoss(1);
    expect(runner(ROLE.MARINE).r.bout).toBeUndefined();
  });

  it('a marine in his own view is the sabre, and a ninja’s his katana', () => {
    const drawn = (ninja: boolean, o: Partial<PlayerState>) => {
      const body = createBody();
      body.wear(0, [0.8, 0.6, 0.5], ninja);
      const p = armed(o);
      watch(p, 60, body);
      const out: number[] = [];
      body.draw(out, [0, 1.6, 0], 0, 0);
      return out.length / STRIDE;
    };
    // The bracelet stays on his arm with the blade put away.
    expect(drawn(false, { wield: false })).toBeGreaterThan(
      drawn(false, { blade: false, wield: false }) + 50,
    );
    expect(drawn(false, {})).not.toBe(drawn(true, {}));
  });
});

it('raises the shield with the guard and in a saber lock, not in a glory kill', () => {
  expect(runner(ROLE.MARINE, { guard: GUARD_FULL }).r.bout!.shield).toBeGreaterThan(0.95);
  expect(runner(ROLE.MARINE).r.bout!.shield).toBe(0);
  expect(runner(ROLE.MARINE, { lock: 40, foe: 2 }).r.bout!.shield).toBeGreaterThan(0.95);
  expect(runner(ROLE.MARINE, { lock: 40, foe: 2, exec: EXEC.KILLER }).r.bout!.shield).toBe(0);
});

it('puts it away before his gun is up, and is done with it after', () => {
  const book = new Map<number, Runner>();
  const step = (p: PlayerState, n: number) => {
    for (let i = 0; i < n; i++) {
      animate(book, [p], DT);
    }
    return book.get(1)!;
  };
  expect(step(armed(), 90).bout).toBeDefined();
  expect(step(armed({ cut: CUT.LEFT, swing: CUTS[CUT.LEFT].ticks - 5 }), 1).bout).toBeDefined();
  expect(step(armed({ wield: false, ammo: 20 }), 2).bout!.hilt).toBe(true);
  expect(step(armed({ wield: false, ammo: 20 }), 90).bout).toBeUndefined();
});

it('is still in hand in what his own body tells the others: his victim plays the same kill as he does', () => {
  const body = createBody();
  body.update(armed({ exec: EXEC.KILLER, lock: 40, foe: 2 }), DT);
  expect(body.me).toMatchObject({ wield: true, blade: true, exec: EXEC.KILLER });
});
