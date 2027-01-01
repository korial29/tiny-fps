// An uprising's relays predicted (uprising/): the player's page breaks the relay he strikes on the same step as
// the host, and with the last one opens the leader's gate, to the bit.
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/fort';
import { STEP } from '../../../test/predict';
import { REVOLT, REVOLT_WORLD, revolt } from '../../../test/revolt';
import { roster } from '../../../test/room';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { RELAYS } from '../../shared/uprising/data';
import { setWeak } from '../../shared/weak';
import { build } from '../../shared/world';
import { createPredictor } from './predict';

const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'mode', 'swing', 'cut'] as const;
const pick = (p: PlayerState) => JSON.stringify(FIELDS.map(f => p[f]));
const LAG = 6;

describe('a relay predicted', () => {
  it('breaks on the same step as the host’s, and opens the gate with it', () => {
    const { room, conn, man, blue } = revolt();
    blue.forEach(p => {
      Object.assign(p.state, { down: 1, x: 48, z: -48, hp: 0 });
      p.felled = Infinity;
    });
    // The two others fell before.
    [0, 1].forEach(k => setWeak(room.world, k, 3, true));
    const { min, max } = REVOLT.relays[2].box;
    put(man, [(min[0] + max[0]) / 2, 1, max[2] + 2]);
    Object.assign(man.state, { blade: true, wield: true, ammo: -1 });
    // His page builds its own world: nothing of the host's reaches it but the snapshots.
    const pred = createPredictor(build(REVOLT_WORLD));
    room.tick();
    pred.you(man.info.id, 0, undefined, new Map(roster(conn).players.map(p => [p.id, p.team])));
    const sent: ArrayBuffer[] = [];
    const mine: (string | undefined)[] = [];
    const [ahead, theirs]: [string[], string[]] = [[], []];
    const differ: number[] = [];
    const spots = (w: readonly { blows: number; open: boolean }[]) =>
      [2, RELAYS].map(k => `${w[k].blows}${w[k].open}`).join();
    let seen = 0;
    for (let k = 0; k < 240 + LAG; k++) {
      const keys = KEY.BLADE | KEY.FORWARD | (k % 45 < 4 ? KEY.FIRE : 0);
      sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
      const own = pred.me(1);
      mine.push(own && pick(own));
      ahead.push(spots(pred.weak()));
      const j = k - LAG;
      if (j >= 0) {
        room.receive(conn, sent[j]);
        if (mine[j] && pick(man.state) !== mine[j]) {
          differ.push(j);
        }
        theirs.push(spots(room.world.weak!));
      }
      room.tick();
      for (; seen < conn.bins.length; seen++) {
        pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
      }
    }
    expect(differ).toEqual([]);
    expect(new Set(theirs)).toEqual(
      new Set(['0false,0false', '1false,0false', '2false,0false', '3true,0true']),
    );
    expect(ahead.slice(0, theirs.length)).toEqual(theirs);
    // He has walked through where it stood.
    expect(man.state.z).toBeLessThan(min[2]);
  });
});
