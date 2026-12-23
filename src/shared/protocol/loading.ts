// A loading on the wire (tactics/loading.ts), a squad's or a vehicle's: [kind u8][state u8], bit 7
// held, the others how far it is, 0 to 127.
import type { Training } from '../tactics/loading';

export const LOADING_BYTES = 2;
const [SHARE, HELD] = [127, 128];

export const putLoading = (v: DataView, o: number, t: Training): void => {
  v.setUint8(o, t.kind & 0xff);
  v.setUint8(
    o + 1,
    Math.max(0, Math.min(SHARE, Math.round(t.share * SHARE))) | (t.paused ? HELD : 0),
  );
};

export const getLoading = (v: DataView, o: number): Training => {
  const state = v.getUint8(o + 1);
  return { kind: v.getUint8(o), share: (state & SHARE) / SHARE, paused: state >= HELD };
};
