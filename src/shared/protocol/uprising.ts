// The uprising's bytes in a snapshot (uprising/), the frame's last ones, in a room that plays it alone: every
// other mode's frame has none and keeps its bytes. The lives left, a byte a weak spot (the relays in the order of
// RevoltDef.relays, then the gate): the blows it took, and 128 once open; then REVOLT, which no infiltration's
// count (its lamps and weak spots, 8 of each at most) nor the caves' mark is.
import { RELAYS } from '../uprising/data';
import type { RevoltState } from '../uprising/types';

const REVOLT = 0xfe;
const SPOTS = RELAYS + 1;
export const SNAP_REVOLT = 1 + SPOTS + 1;

/** The bytes of Snapshot.revolt: 0 in every other mode. */
export const revoltBytes = (s: RevoltState | undefined): number => (s ? SNAP_REVOLT : 0);

/** The bytes of the uprising that end the frame `v`, of the `n` left there; 0 when they are none. */
export const revoltAt = (v: DataView, n: number): number =>
  n >= SNAP_REVOLT && v.getUint8(v.byteLength - 1) === REVOLT ? SNAP_REVOLT : 0;

/** Writes Snapshot.revolt at the frame's end. */
export const writeRevolt = (v: DataView, s: RevoltState): void => {
  const o = v.byteLength - SNAP_REVOLT;
  v.setUint8(o, s.lives);
  for (let k = 0; k < SPOTS; k++) {
    const { blows, open } = s.weak[k] ?? { blows: 0, open: false };
    v.setUint8(o + 1 + k, blows | (+open << 7));
  }
  v.setUint8(o + 1 + SPOTS, REVOLT);
};

/** Snapshot.revolt read from the frame's end. */
export const readRevolt = (v: DataView): RevoltState => {
  const o = v.byteLength - SNAP_REVOLT;
  return {
    lives: v.getUint8(o),
    weak: Array.from({ length: SPOTS }, (_, k) => {
      const b = v.getUint8(o + 1 + k);
      return { blows: b & 127, open: b > 127 };
    }),
  };
};
