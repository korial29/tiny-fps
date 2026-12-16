import { describe, expect, it } from 'vitest';
import type { ServerText } from '../../shared/protocol/text';
import { createTally } from './tally';

describe('createTally', () => {
  it('follows the frags and keeps how the last match ended', () => {
    const t = createTally();
    expect(t.you()).toBeUndefined();
    expect(t.take({ t: 'roster', you: 0, players: [], frags: [[0, 2]] })).toBeUndefined();
    expect(t.you()).toBe(0);
    expect(t.take({ t: 'frag', by: 0, who: 1, how: 0, n: 3 })).toBe('frag');
    expect(t.frags.get(0)).toBe(3);
    expect(t.result()).toBeUndefined();
    const end: ServerText = { t: 'end', score: [0, 0], players: [], top: [0] };
    expect(t.take(end)).toBe('end');
    expect(t.result()).toEqual({ score: [0, 0], players: [], top: [0] });
    expect(t.take(null)).toBeUndefined();
  });
});
