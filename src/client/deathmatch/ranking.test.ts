import { describe, expect, it } from 'vitest';
import { TOP, board, createFrags, rank } from './ranking';

const players = Array.from({ length: 8 }, (_, id) => ({
  id,
  name: `P${id}`,
  color: `#00000${id}`,
}));

describe('rank', () => {
  it('orders by frags, the lowest id first among equals, and numbers the places', () => {
    const rows = rank(
      players,
      new Map([
        [3, 5],
        [6, 5],
        [1, 2],
      ]),
    );
    expect(rows.slice(0, 4).map(r => [r.id, r.frags, r.place])).toEqual([
      [3, 5, 1],
      [6, 5, 2],
      [1, 2, 3],
      [0, 0, 4],
    ]);
    expect(rows[0].color).toBe('#000003');
  });
});

describe('board', () => {
  const rows = rank(players, new Map(players.map(p => [p.id, 10 - p.id])));
  it('shows the top five, and the own line under them when he is further down', () => {
    expect(board(rows, 2).map(r => r.id)).toEqual([0, 1, 2, 3, 4]);
    expect(board(rows, 7).map(r => r.id)).toEqual([0, 1, 2, 3, 4, 7]);
    expect(board(rows, 99)).toHaveLength(TOP);
  });
});

describe('createFrags', () => {
  it('is replaced by a roster, raised by a frag message, and kept by a roster without counts', () => {
    const f = createFrags();
    f.set([[1, 3]]);
    f.add(2, 1);
    f.set(undefined);
    expect([...f.map]).toEqual([
      [1, 3],
      [2, 1],
    ]);
    f.set([[2, 0]]);
    expect([...f.map]).toEqual([[2, 0]]);
  });
});
