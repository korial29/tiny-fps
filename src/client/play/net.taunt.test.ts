import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import type { PlayerInfo } from '../../shared/types';
import { HUNTER_SPRITE } from '../voice/hunter-play';
import { createNet } from './net';
import type { NetDeps, NetState } from './net';

/** A match part that takes any call and reads as itself: the roster's handler drives many. */
const any = (): unknown => {
  const part: object = new Proxy(() => part, {
    get: (_, key): unknown => (key === Symbol.toPrimitive ? () => 0 : part),
    apply: () => part,
  });
  return part;
};

describe('the Hunter lines\u2019 sprite', () => {
  /** Sends rosters of these classes to a match, one after the other: what it had decoded. */
  const rosters = (...sent: number[][]) => {
    const load = vi.fn();
    const onmessage = createNet(
      { you: { id: 1, team: 0 }, loads: { wait: () => {} }, roster: [] } as unknown as NetState,
      new Proxy({} as NetDeps, {
        get: (_, key) =>
          key === 'world'
            ? { def: ROOFTOPS }
            : key === 'audio'
              ? { load }
              : key === 'tags'
                ? new Map()
                : key === 'ctl' || key === 'count'
                  ? {}
                  : any(),
      }),
    );
    for (const roles of sent) {
      const players: PlayerInfo[] = roles.map((role, i) => ({
        id: i + 1,
        name: `p${i + 1}`,
        team: i % 2,
        color: '#fff',
        role,
      }));
      onmessage({ data: JSON.stringify({ t: 'roster', you: 1, players, scoreLimit: 3 }) });
    }
    return load.mock.calls;
  };

  it('is not loaded in a room without a Hunter', () => {
    expect(rosters([ROLE.MARINE, ROLE.NINJA])).toEqual([]);
  });

  it('is loaded when a Hunter is in the roster', () => {
    expect(rosters([ROLE.MARINE, ROLE.HUNTER])).toEqual([[HUNTER_SPRITE]]);
  });

  it('is loaded when a Hunter joins the room', () => {
    expect(rosters([ROLE.MARINE], [ROLE.MARINE, ROLE.HUNTER])).toEqual([[HUNTER_SPRITE]]);
  });
});
