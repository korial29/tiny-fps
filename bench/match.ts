// A room in play for the benchmarks: bots on both sides and one idle person, whose presence makes
// the bots come (Rules.bots). Built and warmed up outside the measured code.
import { Room } from '../src/shared/room';
import type { Conn, Rules } from '../src/shared/types';

/**
 * A benchmark's own timeout: under CodSpeed's CPU simulation, code runs tens of times slower than
 * natively, and a match frame's setup took over a minute there, past the config's testTimeout.
 */
export const TIMEOUT = 600_000;

export interface Match {
  room: Room;
  /** The last snapshot the room sent to the person. */
  last: () => ArrayBuffer;
}

export const match = (rules: Partial<Rules>, warmTicks = 300): Match => {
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
  for (let i = 0; i < warmTicks; i++) {
    room.tick();
  }
  return {
    room,
    last: () => {
      if (!last) {
        throw new Error('the room sent no snapshot');
      }
      return last;
    },
  };
};
