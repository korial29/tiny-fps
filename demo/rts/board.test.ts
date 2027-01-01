// @vitest-environment jsdom
// The tactics' end screen (the user, 2027-01-01): one line a side, never one a squad, so a long
// match's recap stays on the screen.
import { describe, expect, it } from 'vitest';
import { endScreen } from './board';
import { WIN_HOLD } from '../../src/shared/tactics/data';
import type { Result } from '../../src/shared/tactics/result';

const result = (vehicles?: Result['vehicles']): Result => ({
  winner: 0,
  reason: 'points',
  seconds: 754,
  bought: [22, 22],
  squads: Array.from({ length: 44 }, (_, i) => ({
    team: i % 2,
    n: Math.floor(i / 2),
    type: 0,
    name: 'Scouts',
    up: 0,
    of: 4,
    kills: i % 2 ? 2 : 3,
  })),
  vehicles,
});

const shown = (r: Result, team: number) => {
  const el = document.createElement('div');
  endScreen(el, r, team, performance.now(), [120.7, 45.2]);
  const rows = [...el.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent));
  return { el, rows };
};

describe('the tactics end screen', () => {
  it("shows each side's points and kills in all, vehicle crews included, the player's first", () => {
    const { el, rows } = shown(
      result([
        { bought: 2, lost: 1, kills: 5 },
        { bought: 1, lost: 0, kills: 7 },
      ]),
      1,
    );
    expect(rows).toHaveLength(3);
    expect(rows[1].slice(1)).toEqual([`45/${WIN_HOLD}`, `${22 * 2 + 7}`]);
    expect(rows[2].slice(1)).toEqual([`120/${WIN_HOLD}`, `${22 * 3 + 5}`]);
    expect(el.textContent).not.toContain('Scouts');
  });

  it('counts the squads alone when no vehicle was bought', () => {
    const { rows } = shown(result(), 0);
    expect(rows).toHaveLength(3);
    expect(rows[1].slice(1)).toEqual([`120/${WIN_HOLD}`, '66']);
    expect(rows[2].slice(1)).toEqual([`45/${WIN_HOLD}`, '44']);
  });
});
