import { describe, expect, it } from 'vitest';
import { won } from './outcome';

describe('a conquest match won', () => {
  it('in deathmatch, alone at the top', () => {
    expect(won({ score: [0, 0], players: [], top: [3] }, 3, 5)).toBe(true);
    expect(won({ score: [0, 0], players: [], top: [3, 4] }, 3, 5)).toBe(false);
    expect(won({ score: [0, 0], players: [], top: [4] }, 3, 5)).toBe(false);
  });

  it('in survival, by holding out', () => {
    expect(won({ score: [0, 0], players: [], wave: 5, lost: false }, 0, 0)).toBe(true);
    expect(won({ score: [0, 0], players: [], wave: 3, lost: true }, 0, 0)).toBe(false);
  });

  it('in capture the flag, by more captures than the other team', () => {
    expect(won({ score: [2, 1], players: [] }, 0, 0)).toBe(true);
    expect(won({ score: [2, 1], players: [] }, 0, 1)).toBe(false);
    expect(won({ score: [1, 1], players: [] }, 0, 0)).toBe(false);
  });

  it('in assassination, by the host’s winner, whatever the score', () => {
    expect(won({ score: [1, 0], players: [], win: 1 }, 0, 1)).toBe(true);
    expect(won({ score: [1, 0], players: [], win: 1 }, 0, 0)).toBe(false);
    expect(won({ score: [2, 0], players: [], win: 0 }, 0, 0)).toBe(true);
  });
});
