// Escort on the client (vip/state.ts): the roster's VIP and extraction, and the beats that tell a
// down of the VIP, not his progress.
import { afterEach, describe, expect, it } from 'vitest';
import { ESCORTS, STOPPERS } from '../../shared/vip/data';
import type { Beat } from '../play/beats';
import { escortBeats, extractAt, setVip, vipId, vipLine } from './state';

describe('escort on the client', () => {
  afterEach(() => setVip(undefined, undefined));

  it('keeps the roster’s VIP and extraction until the next roster', () => {
    setVip(3, [32, 26, 16]);
    expect([vipId(), extractAt()]).toEqual([3, [32, 26, 16]]);
    setVip(undefined, undefined);
    expect([vipId(), extractAt()]).toEqual([undefined, undefined]);
  });

  it('drops red’s progress beats and keeps blue’s downs and the rest', () => {
    const told: Beat[] = [
      { kind: 'capture', team: ESCORTS },
      { kind: 'capture', team: STOPPERS },
      { kind: 'start' },
    ];
    expect(escortBeats(told)).toEqual([{ kind: 'capture', team: STOPPERS }, { kind: 'start' }]);
  });

  it('words the progress as a percent', () => {
    expect(vipLine(47)).toBe('VIP 47 %');
  });
});
