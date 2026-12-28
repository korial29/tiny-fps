// The weak spots predicted (weak/): the player's page opens the window he strikes on the same step as
// the host and runs through it before the host's word, to the bit.
import { describe, expect, it } from 'vitest';
import { FORT_WORLD, WEAK_WORLD, infiltrate, put } from '../../../test/fort';
import { STEP } from '../../../test/predict';
import { roster } from '../../../test/room';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { setWeak } from '../../shared/weak';
import { build } from '../../shared/world';
import { createPredictor } from './predict';

const FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'mode', 'swing', 'cut'] as const;
const pick = (p: PlayerState) => JSON.stringify(FIELDS.map(f => p[f]));
const LAG = 6;

/** The wall struck again and again while he pushes on it, for `n` steps; `opened` on the host alone at step `at`, as a shot does. */
const play = (n: number, at = -1) => {
  const { room, conn, man, blue } = infiltrate({}, WEAK_WORLD);
  blue.slice(1).forEach(p => Object.assign(p.state, { down: 1, x: 48, z: -48, hp: 0 }));
  put(man, [21, 1, 22]);
  Object.assign(man.state, { blade: true, wield: true, ammo: -1 });
  // His page builds its own world: nothing of the host's reaches it but the snapshots.
  const pred = createPredictor(build(WEAK_WORLD));
  room.tick();
  pred.you(man.info.id, 0, undefined, new Map(roster(conn).players.map(p => [p.id, p.team])));
  const sent: ArrayBuffer[] = [];
  const [mine, blows]: [(string | undefined)[], number[]] = [[], []];
  const [differ, theirs, ahead]: [number[], number[], number[]] = [[], [], []];
  let seen = 0;
  for (let k = 0; k < n + LAG; k++) {
    const keys = KEY.BLADE | KEY.FORWARD | (at < 0 && k % 45 < 4 ? KEY.FIRE : 0);
    sent.push(encodeInput(pred.step({ keys, yaw: 0, pitch: 0 }, k * STEP)));
    const own = pred.me(1);
    mine.push(own && pick(own));
    blows.push(pred.weak()[0].blows);
    const j = k - LAG;
    if (j >= 0) {
      if (j === at) {
        setWeak(room.world, 0, 0, true);
      }
      room.receive(conn, sent[j]);
      if (mine[j] && pick(man.state) !== mine[j]) {
        differ.push(j);
      }
      theirs.push(room.world.weak![0].blows);
      ahead.push(blows[j]);
    }
    room.tick();
    for (; seen < conn.bins.length; seen++) {
      pred.snapshot(decodeSnapshot(conn.bins[seen])!, k * STEP);
    }
  }
  return { pred, man, differ, theirs, ahead, blows, me: pred.me(1)! };
};

describe('a weak spot predicted', () => {
  it('agrees with the host exactly before, during and after its break', () => {
    const { pred, man, differ, theirs, ahead, blows } = play(240);
    expect(differ).toEqual([]);
    // Each blow lands on the same step on both sides, LAG ticks before the host plays it.
    expect(new Set(theirs)).toEqual(new Set([0, 1, 2, 3]));
    expect(ahead).toEqual(theirs);
    expect(blows.indexOf(3)).toBe(theirs.indexOf(3));
    // He has walked through it.
    expect(man.state.z).toBeLessThan(18);
    expect(pred.weak()[0]).toMatchObject({ open: true, blows: 3 });
  });

  it('takes the host’s word for one opened by a shot, then agrees again', () => {
    const { man, differ, me } = play(240, 60);
    expect(man.state.z).toBeLessThan(18);
    // Only the steps the host's news had not reached.
    expect(differ.length).toBeGreaterThan(0);
    expect(differ.every(j => j >= 60 && j <= 60 + 2 * LAG + 4)).toBe(true);
    expect(me.z).toBeLessThan(18);
  });

  it('gives the same list at each call, and an empty one without a weak spot', () => {
    const pred = createPredictor(build(WEAK_WORLD));
    expect(pred.weak()).toBe(pred.weak());
    expect(pred.weak().map(s => s.weak.kind)).toEqual(['wall', 'window', 'grate']);
    expect(createPredictor(build(FORT_WORLD)).weak()).toEqual([]);
  });
});
