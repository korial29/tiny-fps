// King of the hill on the wire (zone/): the holder in the high nibble of the red flag's state byte,
// each team's whole seconds held in the score bytes. No byte more than capture the flag's frame.
import { describe, expect, it } from 'vitest';
import { FLAG } from '../types';
import type { Snapshot } from '../types';
import { HOLD } from '../zone/data';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';

const frame = (over: Partial<Snapshot> = {}): Snapshot => ({
  tick: 7,
  players: [player(0)],
  ...IDLE,
  ...over,
});

describe('snapshot: king of the hill', () => {
  it('round-trips each holder and the seconds held', () => {
    for (const zone of Object.values(HOLD)) {
      const s = frame({ zone, score: [87, 142], clock: 211 });
      const back = decodeSnapshot(encodeSnapshot(s))!;
      expect(back.zone).toBe(zone);
      expect(back.score).toEqual([87, 142]);
      expect(back.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
    }
  });

  it('costs no byte: the same length as capture the flag’s frame', () => {
    expect(encodeSnapshot(frame({ zone: HOLD.CONTESTED })).byteLength).toBe(
      encodeSnapshot(frame()).byteLength,
    );
  });

  it('leaves a frame without a zone as it was, and decodes it with none', () => {
    const plain = encodeSnapshot(frame());
    expect(bytes(plain)[SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH]).toBe(FLAG.HOME);
    expect(decodeSnapshot(plain)!).not.toHaveProperty('zone');
  });

  it('keeps a carried red flag beside a holder', () => {
    const s = frame({
      zone: HOLD.BLUE,
      flags: [{ ...IDLE.flags[0], state: FLAG.CARRIED, by: 3 }, IDLE.flags[1]],
    });
    const back = decodeSnapshot(encodeSnapshot(s))!;
    expect(back.zone).toBe(HOLD.BLUE);
    expect(back.flags[0]).toMatchObject({ state: FLAG.CARRIED, by: 3 });
  });

  it('caps the seconds at a byte', () => {
    expect(
      decodeSnapshot(encodeSnapshot(frame({ zone: HOLD.RED, score: [300, 0] })))!.score,
    ).toEqual([255, 0]);
  });

  it('refuses a holder past HOLD.EMPTY', () => {
    const buf = new Uint8Array(encodeSnapshot(frame()));
    buf[SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH] = (HOLD.EMPTY + 2) << 4;
    expect(decodeSnapshot(buf.buffer)).toBeNull();
  });
});
