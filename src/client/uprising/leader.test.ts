// The leader of an uprising on the page: his bar and his mark, only once his gate is open.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REVOLT_WORLD } from '../../../test/revolt';
import { IDLE } from '../../../test/teams';
import { spawn } from '../../shared/physics';
import type { SnapPlayer } from '../../shared/types';
import { build } from '../../shared/world';
import type { Mark } from '../hud/marks';
import { OFFICER_MARK } from '../hud/marks';
import { matchHud } from '../play/mission';
import { setLook, setOfficer } from '../survival/look';
import { LEADER_BAR, leaderBar } from './leader';

const LEADER = 1;
const world = build(REVOLT_WORLD);
const leader: SnapPlayer = { ...spawn(LEADER, world, 0, 1), hp: 9, ack: 0, by: -1 };
/** The `n` first of the three relays and the gate open. */
const revolt = (n: number) => ({
  lives: 3,
  weak: [0, 1, 2, 3].map(k => ({ blows: 0, open: k < n })),
});

beforeEach(() => {
  setLook('assassination');
  setOfficer(LEADER);
});
afterEach(() => {
  setLook('ctf');
  setOfficer(undefined);
});

describe('the leader', () => {
  it('has his bar from the gate’s opening on', () => {
    const bars = new Map([[LEADER, 18]]);
    const bar = (n: number, p = leader) =>
      leaderBar({ revolt: revolt(n), players: [p] }, LEADER, bars);
    expect([bar(0), bar(3)]).toEqual([undefined, undefined]);
    expect(bar(4)).toEqual({ ...LEADER_BAR, hp: 9, of: 18 });
    expect(bar(4, { ...leader, down: 1 })?.hp).toBe(0);
    expect(leaderBar({ players: [leader] }, LEADER, bars)).toBeUndefined();
  });

  it('has his gold mark from then on', () => {
    const marked = (n: number) => {
      const hud = { match: vi.fn(), marks: vi.fn(), mission: vi.fn(), end: vi.fn() };
      const me = spawn(0, world, 0, 0);
      const args = [
        hud,
        world,
        { ...IDLE, tick: 0, players: [], revolt: revolt(n) },
        me,
        { project: () => undefined },
        { id: 0, team: 0 },
        false,
        [0, 2, 40],
        0,
        [],
        () => leader,
        new Map(),
        undefined,
      ];
      matchHud(...(args as unknown as Parameters<typeof matchHud>));
      return (hud.marks.mock.lastCall![0] as Mark[]).map(m => [m.kind, m.team]);
    };
    expect([marked(0), marked(3)]).toEqual([[], []]);
    expect(marked(4)).toEqual([['officer', OFFICER_MARK]]);
  });
});
