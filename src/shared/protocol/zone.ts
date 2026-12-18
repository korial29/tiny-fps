// King of the hill's byte in a snapshot (zone/): who holds the zone, sent after the flags in every
// frame, its own field. 0 is a room with no zone (every other mode), else the holder plus one (HOLD).
import { HOLD } from '../zone/data';

/** The zone's bytes in a snapshot frame, after the flags. */
export const SNAP_ZONE = 1;

/** Writes Snapshot.zone at `o`. */
export const writeZone = (v: DataView, o: number, zone: number | undefined): void =>
  v.setUint8(o, zone === undefined ? 0 : zone + 1);

/** Snapshot.zone read at `o`: undefined for no zone, null for a byte that is no holder. */
export const readZone = (v: DataView, o: number): number | undefined | null => {
  const b = v.getUint8(o);
  return b === 0 ? undefined : b <= HOLD.EMPTY + 1 ? b - 1 : null;
};
