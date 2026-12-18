// The snapshot on the wire: the host encodes one for its peers every SNAP_EVERY ticks, and every
// client decodes each one it receives.
import { describe, test } from 'vitest';
import { decodeSnapshot } from '../src/shared/protocol/decode';
import { encodeSnapshot } from '../src/shared/protocol/encode';
import { TIMEOUT, match } from './match';

/** Snapshots a measured call handles: about 3 seconds of the stream a client receives. */
const SNAPS = 100;

describe('snapshot', () => {
  /** A snapshot of a match of 9 players on Highline, as the host sent it. */
  const snapshot = () => {
    const buf = match({ map: 'highline' }).last();
    const snap = decodeSnapshot(buf);
    if (!snap) {
      throw new Error('the snapshot does not decode');
    }
    return { buf, snap };
  };

  test('decode, 9 players', { timeout: TIMEOUT }, async ({ bench }) => {
    const { buf } = snapshot();
    await bench(`decode ${SNAPS} snapshots`, () => {
      for (let i = 0; i < SNAPS; i++) {
        decodeSnapshot(buf);
      }
    }).run();
  });

  test('encode, 9 players', { timeout: TIMEOUT }, async ({ bench }) => {
    const { snap } = snapshot();
    await bench(`encode ${SNAPS} snapshots`, () => {
      for (let i = 0; i < SNAPS; i++) {
        encodeSnapshot(snap);
      }
    }).run();
  });
});
