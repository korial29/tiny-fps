// The infiltration's searchlights as the page draws them (Predictor.lamps()) against the host's rules:
// the pool drawn is the one the player is judged by.
import { describe, expect, it } from 'vitest';
import { LAMPS_WORLD, infiltrate, put } from '../../../test/fort';
import { STEP } from '../../../test/predict';
import { roster } from '../../../test/room';
import { inBeam } from '../../shared/infiltration/pools';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { createPredictor } from './predict';

describe('the searchlights drawn', () => {
  it('are where the host judges them, to a few centimetres, lit or out', () => {
    const { room, conn, man } = infiltrate({}, LAMPS_WORLD);
    const pred = createPredictor(room.world);
    expect(pred.lamps(0)).toEqual([]);
    room.tick();
    pred.you(
      man.info.id,
      man.info.team,
      undefined,
      new Map(roster(conn).players.map(p => [p.id, p.team])),
    );
    const sneak = room.ctf.sneak!;
    let [seen, moved, last] = [0, 0, 0];
    for (let k = 0; k < 400; k++) {
      put(man, [0, 1, 45]);
      if (k === 300) {
        sneak.shot([15, 9, -10], [15, 9, -30]);
      }
      room.tick();
      for (; seen < conn.bins.length; seen++) {
        pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
      }
      const drawn = pred.lamps(k * STEP);
      expect(drawn).toHaveLength(3);
      if (k < 30) {
        continue;
      }
      const [{ head, middle, r, lit }] = drawn;
      expect(head).toEqual([15, 9, -20]);
      moved += Math.abs(middle[0] - last);
      last = middle[0];
      if (k < 300) {
        // Just inside and just outside the pool drawn, the host's judgement is the same.
        const s = { world: room.world, clouds: [] };
        for (const [off, on] of [
          [r - 0.12, true],
          [r + 0.12, false],
        ] as const) {
          for (const side of [-1, 1]) {
            const x = middle[0] + side * off;
            expect(inBeam(head, middle, r, [x, 1, 5])).toBe(on);
            expect(sneak.lamps[0].lights(s, [x, 1, 5], [x, 2.4, 5])).toBe(on);
          }
        }
        expect(lit).toBe(true);
      } else if (k > 310) {
        expect(lit).toBe(false);
      }
    }
    expect(moved).toBeGreaterThan(10);
  });
});
