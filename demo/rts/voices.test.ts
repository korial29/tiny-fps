import { describe, expect, it } from 'vitest';
import { ORDERS, FACTION, KIND } from '../../src/client/voice/orders';
import {
  ATTACK,
  FACTION_OF_ROLE,
  HYOKO,
  KRIGARE,
  MOVE,
  SELECT,
  TERRAN,
  createPicker,
  lineCount,
} from './voice-lines';

describe('the orders sprite index', () => {
  it('has three factions of three kinds, each with clips inside the sprite', () => {
    expect(ORDERS.length).toBe(3);
    for (const kinds of ORDERS) {
      expect(kinds.length).toBe(3);
      for (const clips of kinds) {
        expect(clips.length).toBeGreaterThanOrEqual(2);
        for (const [at, len] of clips) {
          expect(at).toBeGreaterThan(0);
          expect(len).toBeGreaterThan(0.3);
        }
      }
    }
  });
  it('matches the numbers the demo reads', () => {
    expect([FACTION.TERRAN, FACTION.HYOKO, FACTION.KRIGARE]).toEqual([TERRAN, HYOKO, KRIGARE]);
    expect([KIND.SELECT, KIND.MOVE, KIND.ATTACK]).toEqual([SELECT, MOVE, ATTACK]);
  });
});

describe('the line picker', () => {
  it('never says the same line twice in a row, for any draw', () => {
    for (const draw of [0, 0.34, 0.5, 0.99]) {
      const picker = createPicker(() => draw);
      let last = -1;
      for (let n = 0; n < 6; n++) {
        const i = picker.pick(TERRAN, MOVE, 3);
        expect(i).not.toBe(last);
        last = i;
      }
    }
  });
  it('picks a line of the faction and kind asked', () => {
    const picker = createPicker(Math.random);
    for (const f of [TERRAN, HYOKO, KRIGARE] as const) {
      for (const k of [SELECT, MOVE, ATTACK] as const) {
        for (let n = 0; n < 20; n++) {
          const i = picker.pick(f, k, lineCount(ORDERS, f, k));
          expect(i).toBeGreaterThanOrEqual(0);
          expect(i).toBeLessThan(ORDERS[f][k].length);
        }
      }
    }
  });
  it('maps the squads classes to their factions', () => {
    expect(FACTION_OF_ROLE.get(0)).toBe(TERRAN);
    expect(FACTION_OF_ROLE.get(1)).toBe(HYOKO);
    expect(FACTION_OF_ROLE.get(4)).toBe(KRIGARE);
  });
});
