// The packs of the guards' arena (CavesDef.supplies; docs/CAVES.md "The chief"): the ones by the lost squad's men (dead/),
// with no body beside them, there again a while after each was taken. Asked each frame by caves.ts (Decor.laid).
import type { CavesWire } from '../../shared/caves/state';
import type { Supply } from '../../shared/caves/types';
import type { Vec3 } from '../mesh';
import { cell, kit } from '../render/props';
import type { RackSet } from '../render/props';
import type { Out } from '../verts';
import { ITEM } from './dead/data';

export const drawSupplies = (
  out: Out,
  supplies: readonly Supply[] | undefined,
  eye: Vec3,
  t: number,
  now: CavesWire | undefined,
  set: RackSet | undefined,
): void => {
  supplies?.forEach(({ kind, at }, i) => {
    if (now?.gone[i] || Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) > ITEM.far) {
      return;
    }
    if (kind === 'health') {
      kit(out, at, t);
    } else {
      cell(out, at, t, set, true);
    }
  });
};
