// The bots, the survival's zombies among them, do not use the claws' charge (the user, 2026-12-22):
// their swipes keep the ticks they struck at before it.
import { expect, it } from 'vitest';
import { Bot } from '../bot';
import type { Seen } from '../bot';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import type { Kit } from '../kit';
import { spawn } from '../physics';
import { FLAG } from '../types';
import type { FlagState } from '../types';
import { zombieKit } from '../survival/crawler/kits';
import { pit } from '../../../test/xeno';

const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

/** The ticks a bot's swipes strike at over `n`, a foe who does not move a metre ahead of it. */
const strikes = (kit: Kit, n: number) => {
  const at = { x: -20, y: 0, z: 50, yaw: 0 };
  const me: Seen = { id: 0, team: 0, state: { ...spawn(0, pit, 0, 0), ...at } };
  const foe: Seen = { id: 9, team: 1, state: { ...spawn(1, pit, 0, 1), ...at, z: 49 } };
  const bot = new Bot(0, 7);
  const out: number[] = [];
  let [charge, heavy] = [0, false];
  for (let seq = 0; seq < n; seq++) {
    const i = bot.think({ me, others: [foe], flags: [home, home], world: pit, kit });
    if (step(me.state, { ...i, seq }, pit, 0, true, [], kit) === STRIKE.CUT) {
      out.push(seq);
    }
    // Where it stood: it is about the trigger.
    Object.assign(me.state, at);
    charge = Math.max(charge, me.state.charge ?? 0);
    heavy ||= !!me.state.heavy;
  }
  return { out, charge, heavy };
};

it('keeps the cadence of a bot xeno and of a zombie, tick for tick, and never charges past a tap', () => {
  // `charge` 1 is a tap's own, gone at the next step (gun/swing.ts). Read on the commit before the charge (a9646a54): a strike every 6 ticks from the 25th.
  const before = Array.from({ length: 34 }, (_, k) => 25 + 6 * k);
  for (const kit of [KITS[ROLE.XENO], zombieKit(KITS[ROLE.XENO])]) {
    expect(strikes(kit, 240)).toEqual({ out: before, charge: 1, heavy: false });
  }
});
