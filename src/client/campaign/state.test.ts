import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { CLASSES, LIVES, STAGES, SURVIVE_WAVES } from './data';
import { begin, done, over, record, rulesOf, stageOf, tally } from './state';

describe('campaign', () => {
  it('runs the maps in the order the user set, each in its own mode', () => {
    expect(STAGES.map(s => `${s.map}:${s.mode}`)).toEqual([
      'highline:deathmatch',
      'landfall:survival',
      'tranquility:ctf',
      'seraphfall:ctf',
    ]);
  });

  it('offers every class but the astronaut and the xenomorph', () => {
    expect([...CLASSES].sort()).toEqual([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER].sort());
    expect(() => begin(ROLE.ASTRONAUT, 4)).toThrow();
    expect(() => begin(ROLE.XENO, 4)).toThrow();
    expect(() => begin(ROLE.NINJA, 8)).toThrow();
  });

  it('goes on to the next map on a win and costs a life on a defeat', () => {
    let c = begin(ROLE.NINJA, 3);
    expect(stageOf(c)).toBe(STAGES[0]);
    c = record(c, false);
    expect(c.stage).toBe(0);
    expect(c.lives).toBe(LIVES - 1);
    c = record(c, true);
    expect(c.stage).toBe(1);
    expect(c.lives).toBe(LIVES - 1);
    expect(tally(c, 0)).toEqual({ won: 1, played: 2 });
    expect(tally(c, 1)).toEqual({ won: 0, played: 0 });
  });

  it('is over at the last life and ignores matches after', () => {
    let c = begin(ROLE.NINJA, 0);
    for (let i = 0; i < LIVES; i++) {
      c = record(c, false);
    }
    expect(over(c)).toBe(true);
    expect(stageOf(c)).toBeUndefined();
    expect(rulesOf(c)).toBeUndefined();
    expect(record(c, true)).toBe(c);
  });

  it('is done once every map is won', () => {
    let c = begin(ROLE.HUNTER, 7);
    STAGES.forEach(() => (c = record(c, true)));
    expect(done(c)).toBe(true);
    expect(over(c)).toBe(false);
    expect(stageOf(c)).toBeUndefined();
    expect(record(c, false)).toBe(c);
  });

  it('gives the room the stage map, held, its mode and bots and the campaign level', () => {
    const c = record(begin(ROLE.MARINE, 5), true);
    expect(rulesOf(c)).toEqual({
      map: 'landfall',
      lockMap: true,
      mode: 'survival',
      bots: 8,
      botSkill: 5,
      waves: SURVIVE_WAVES,
    });
    expect(rulesOf(begin(ROLE.MARINE, 5))).not.toHaveProperty('waves');
  });
});
