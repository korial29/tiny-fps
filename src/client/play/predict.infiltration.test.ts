// The infiltration's player predicted as the host plays him: he starts and comes back at the fort's
// start (FortDef.start) on both sides, to the bit.
import { describe, expect, it } from 'vitest';
import { FORT, infiltrate } from '../../../test/fort';
import { STEP } from '../../../test/predict';
import { roster } from '../../../test/room';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { createPredictor } from './predict';

const FIELDS = ['hp', 'down', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'mode'] as const;
const pick = (p: PlayerState) => JSON.stringify(FIELDS.map(f => p[f]));

describe('the infiltration’s player predicted', () => {
  it('agrees with the host exactly, through a death and his return to the start', () => {
    const { room, conn, man } = infiltrate();
    const pred = createPredictor(room.world);
    room.tick();
    const teams = new Map(roster(conn).players.map(p => [p.id, p.team]));
    pred.you(man.info.id, man.info.team, undefined, teams);
    const [lag, downAt, n] = [4, 60, 60 + DOWN_TICKS + 80];
    const sent: ArrayBuffer[] = [];
    const mine: (string | undefined)[] = [];
    const differ: number[] = [];
    let seen = 0;
    let back: PlayerState | undefined;
    for (let k = 0; k < n + lag; k++) {
      const keys = (k % 50 < 30 ? KEY.FORWARD | KEY.SPRINT : KEY.LEFT) | (k % 37 ? 0 : KEY.JUMP);
      sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
      const own = pred.me(1);
      mine.push(own && pick(own));
      const j = k - lag;
      if (j >= 0) {
        const lying = man.state.down > 0;
        room.receive(conn, sent[j]);
        if (lying && !man.state.down) {
          back = { ...man.state };
        }
        // The steps between the host's blow and its news are the player's to be told.
        if (mine[j] && (j < downAt || j > downAt + lag + 2) && pick(man.state) !== mine[j]) {
          differ.push(j);
        }
        if (j === downAt) {
          room.harm(man, Infinity);
        }
      }
      room.tick();
      for (; seen < conn.bins.length; seen++) {
        pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
      }
    }
    expect(back).toMatchObject({ x: FORT.start[0], z: FORT.start[2], down: 0 });
    expect(differ).toEqual([]);
  });
});
