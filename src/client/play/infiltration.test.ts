// The infiltration's signs in the match (mission.ts matchHud(), hudwire.ts rideHud()): the officer's
// mark once the player has seen him, the guard in doubt, the goal's line, the silent kill's prompt.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FORT_WORLD } from '../../../test/fort';
import { IDLE } from '../../../test/teams';
import { ALERT } from '../../shared/infiltration/types';
import type { SneakState } from '../../shared/infiltration/types';
import { spawn } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import type { Mark } from '../hud/marks';
import { GLORY_ACT } from '../hud/text';
import { KIND } from '../../shared/survival/crawler/data';
import { setKin } from '../survival/crawler/kin';
import { setLook, setOfficer } from '../survival/look';
import { rideHud } from './hudwire';
import { matchHud } from './mission';

const world = build(FORT_WORLD);
const SNEAK: SneakState = { alert: ALERT.CALM, lives: 3, seen: false, doubt: 0, by: -1, aware: 0 };
const [OFFICER, GUARD] = [1, 4];
const me = { ...spawn(0, world, 0, 0), x: -20, z: 1.5, yaw: 0 };
const foe = (id: number, z = 0): PlayerState => ({
  ...spawn(id, world, 0, 1),
  x: -20,
  z,
  yaw: 0,
  hp: 9,
});

beforeEach(() => {
  setLook('assassination');
  setOfficer(OFFICER);
});
afterEach(() => {
  setLook('ctf');
  setOfficer(undefined);
});

describe('the infiltration’s signs', () => {
  const show = (sneak?: SneakState, clock = 300) => {
    const hud = { match: vi.fn(), marks: vi.fn(), mission: vi.fn(), end: vi.fn() };
    const args = [
      hud,
      world,
      { ...IDLE, tick: 0, players: [], clock, ...(sneak ? { sneak } : {}) },
      me,
      { project: () => undefined },
      { id: 0, team: 0 },
      false,
      [0, 2, 0],
      0,
      [],
      (id: number) => foe(id),
      new Map(),
      undefined,
    ];
    matchHud(...(args as unknown as Parameters<typeof matchHud>));
    return {
      kinds: (hud.marks.mock.lastCall![0] as Mark[]).map(m => m.kind),
      line: hud.mission.mock.lastCall![0] as string | undefined,
    };
  };

  it('marks the officer once he was seen, and always outside an infiltration', () => {
    expect(show(SNEAK).kinds).toEqual([]);
    expect(show({ ...SNEAK, seen: true }).kinds).toEqual(['officer']);
    expect(show().kinds).toEqual(['officer']);
  });

  it('marks the guard in doubt, and tells the goal at the start', () => {
    expect(show({ ...SNEAK, doubt: 0.3, by: GUARD }).kinds).toEqual(['doubt']);
    expect(show(SNEAK, 479).line).toBe('Find a way in. Kill the officer.');
    expect(show(SNEAK).line).toBeUndefined();
  });

  it('offers the silent kill behind a guard who knows nothing, never the healthy officer', () => {
    const prompt = (id: number, sneak?: SneakState) => {
      const hud = { rover: vi.fn(), ship: vi.fn() };
      const args = [
        hud,
        {},
        world,
        me,
        [foe(id)],
        undefined,
        [],
        undefined,
        false,
        0,
        0,
        0,
        () => 1,
        '',
        sneak,
      ];
      rideHud(...(args as unknown as Parameters<typeof rideHud>));
      return hud.rover.mock.lastCall![0] as string;
    };
    expect(prompt(GUARD, SNEAK)).toBe(GLORY_ACT);
    expect(prompt(GUARD, { ...SNEAK, aware: 1 << GUARD })).not.toBe(GLORY_ACT);
    expect(prompt(OFFICER, SNEAK)).not.toBe(GLORY_ACT);
    expect(prompt(GUARD)).not.toBe(GLORY_ACT);
  });

  it('never offers the glory kill on the caves’ chief of the guards, and does on him in the palace once weak', () => {
    for (const beast of [false, true]) {
      // Only whether the world is the caves' matters to the prompt.
      const prompt = (at: object = { ...world, caves: {} }) => {
        const hud = { rover: vi.fn(), ship: vi.fn() };
        const weak = { ...foe(GUARD), hp: 1 };
        const args = [hud, { beast }, at, me, [weak], undefined, [], undefined, false];
        rideHud(...([...args, 0, 0, 0, () => 1] as unknown as Parameters<typeof rideHud>));
        return hud.rover.mock.lastCall![0] as string;
      };
      setKin([{ id: GUARD, kind: KIND.GUARD }]);
      expect(prompt()).toBe(GLORY_ACT);
      setKin([{ id: GUARD, kind: KIND.GUARD, chief: true }]);
      expect(prompt()).not.toBe(GLORY_ACT);
      expect(prompt(world)).toBe(GLORY_ACT);
      setKin([]);
    }
  });
});
