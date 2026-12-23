// The own player predicted on the tactics' open maps (gen/open/; the user, 2026-12-23), as in a
// server's room: the room on the map it drew, the predictor on the one the page drew from the same
// seed in modules of its own. The same inputs must agree exactly (float32), up the ramps and along
// the walls too.
import { describe, expect, it, vi } from 'vitest';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { TACTICS_MAPS } from '../../shared/tactics/maps';
import { tacticsDef } from '../../shared/tactics/match';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { peer } from '../../../test/room';
import { STEP } from '../../../test/predict';
import { createPredictor } from './predict';

const FIELDS = ['down', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'ground', 'mode', 'edge'] as const;
const pick = (p: PlayerState) => FIELDS.map(f => p[f]);
const N = 900;

/** The map of `key` from `seed`, drawn by modules of its own. */
const afresh = async (key: string, seed: number) => {
  vi.resetModules();
  await (await import('../../shared/gen/load')).loadGenerators();
  return (await import('../../shared/tactics/match')).tacticsDef(key, undefined, undefined, seed)
    .def;
};

/** Toward the middle of the map, weaving, with hops, dashes, slides and shoves along what stands there. */
const steer = (k: number, yaw: number) => ({
  keys:
    KEY.FORWARD |
    KEY.SPRINT |
    (k % 53 === 0 ? KEY.JUMP : 0) |
    (k % 97 === 0 ? KEY.DASH : 0) |
    (k % 120 > 100 ? KEY.CROUCH : 0) |
    (k % 200 > 150 ? KEY.LEFT : 0),
  yaw: yaw + 0.9 * Math.sin(k / 70),
  pitch: 0,
});

describe('the own player predicted on an open map', () => {
  it.each(TACTICS_MAPS.flatMap(map => [1, 12].map((seed): [string, number] => [map, seed])))(
    'agrees with the room exactly on %s, seed %i',
    async (map, seed) => {
      const { def } = tacticsDef(map, undefined, undefined, seed);
      const ours = await afresh(map, seed);
      expect(ours).not.toBe(def);
      for (const lag of [0, 5]) {
        const room = new Room({ mode: 'ctf', bots: 0 }, def);
        const conn = peer();
        room.connect(conn);
        room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
        const me = room.players()[0];
        const start = { ...me.state };
        const pred = createPredictor(build(ours));
        pred.you(me.info.id, me.info.team);
        room.tick();
        const sent: ArrayBuffer[] = [];
        const predicted: (string | undefined)[] = [];
        const differ: number[] = [];
        let [seen, compared, far] = [0, 0, 0];
        for (let k = 0; k < N + lag; k++) {
          if (k < N) {
            sent.push(encodeInput(pred.step(steer(k, me.info.team ? Math.PI : 0), k * STEP)));
            const own = pred.me(1);
            predicted.push(own && JSON.stringify(pick(own)));
          }
          const j = k - lag;
          if (j >= 0) {
            room.receive(conn, sent[j]);
          }
          room.tick();
          if (j >= 0 && predicted[j]) {
            compared++;
            if (predicted[j] !== JSON.stringify(pick(me.state))) {
              differ.push(j);
            }
            far = Math.max(far, Math.hypot(me.state.x - start.x, me.state.z - start.z));
          }
          for (; seen < conn.bins.length; seen++) {
            pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
          }
        }
        expect(differ, `lag ${lag}`).toEqual([]);
        expect(compared).toBeGreaterThan(N - 20);
        expect(far).toBeGreaterThan(40);
      }
    },
  );
});
