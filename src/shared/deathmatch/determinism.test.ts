// Two rooms built the same way and fed the same way stay byte-identical: the benchmark's measured
// window (bench/match.ts) must show the same scene on every run.
import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import type { Conn, Rules } from '../types';

const snapshot = (rules: Partial<Rules>): number[] => {
  const room = new Room({ bots: 8, botSkill: 4, lockMap: true, ...rules });
  let last: ArrayBuffer | undefined;
  const c: Conn = {
    send: d => {
      if (typeof d !== 'string') {
        last = d;
      }
    },
  };
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name: 'bench' }));
  for (let i = 0; i < 300; i++) {
    room.tick();
  }
  return [...new Uint8Array(last!)];
};

describe('room determinism', () => {
  for (const mode of ['deathmatch', 'ctf'] as const) {
    it(`two ${mode} rooms agree after 300 ticks`, () => {
      const rules = { mode, map: 'highline' } as Partial<Rules>;
      expect(snapshot(rules)).toEqual(snapshot(rules));
    });
  }
});
