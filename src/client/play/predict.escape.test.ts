// The escape predicted (escape/): the player's page gives itself the weapons he walks onto on the same
// step as the host, loses them at a death and has them back with him, to the bit.
import { describe, expect, it } from 'vitest';
import { ESCAPE_WORLD, escape } from '../../../test/escape';
import { put } from '../../../test/fort';
import { STEP as MS } from '../../../test/predict';
import { roster } from '../../../test/room';
import { ROLE } from '../../shared/kit';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { STEP } from '../../shared/escape/types';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { createPredictor } from './predict';

const ARMS = [
  'ammo',
  'mag',
  'side',
  'sideMag',
  'rifle',
  'clip',
  'nades',
  'flak',
  'shells',
  'rail',
  'rockets',
] as const;
const LAG = 6;
const pick = (p: PlayerState) =>
  JSON.stringify([
    p.x,
    p.y,
    p.z,
    p.vx,
    p.vz,
    p.hp,
    !!p.blade,
    !!p.wield,
    // -1 and absent both say he has not got it.
    ...ARMS.map(a => Math.max(0, p[a] ?? 0)),
  ]);

/** He runs north from the sewer over both finds, dies at step `at` of the host's, comes back and runs again. */
const play = (role: number, at: number, n: number) => {
  const { room, conn, man, blue } = escape(role, { escapeStep: STEP.SEWER });
  blue.forEach(p => Object.assign(p.state, { down: 1, x: 48, z: 48, hp: 0 }));
  put(man, [0, 1, 27]);
  const pred = createPredictor(build({ ...ESCAPE_WORLD }));
  pred.you(man.info.id, 0, role, new Map(roster(conn).players.map(p => [p.id, p.team])), 9);
  room.tick();
  const sent: ArrayBuffer[] = [];
  const mine: (string | undefined)[] = [];
  const differ: number[] = [];
  let [seen, back] = [0, -1];
  for (let k = 0; k < n + LAG; k++) {
    sent.push(encodeInput(pred.step({ keys: KEY.FORWARD | KEY.BLADE, yaw: 0, pitch: 0 }, k * MS)));
    const own = pred.me(1);
    mine.push(own && pick(own));
    const j = k - LAG;
    if (j >= 0) {
      if (j === at) {
        room.harm(man, Infinity);
      }
      const lay = man.state.down;
      room.receive(conn, sent[j]);
      room.tick();
      if (lay && !man.state.down) {
        back = j;
      }
      if (mine[j] && pick(man.state) !== mine[j]) {
        differ.push(j);
      }
    } else {
      room.tick();
    }
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * MS);
    }
  }
  return { room, man, pred, differ, back };
};

describe('the escape predicted', () => {
  it.each([ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER])(
    'class %i carries the same as on the host through a find, a death and a return',
    role => {
      const at = 150;
      const { room, man, differ, back } = play(role, at, 1000);
      expect(room.world.escape!.found).toBe(3);
      expect(back).toBeGreaterThan(at);
      expect(man.state.down).toBe(0);
      // Only the steps the news of his death had not reached.
      expect(differ.filter(j => j < at || j > at + 2 * LAG + 4)).toEqual([]);
    },
  );
});
