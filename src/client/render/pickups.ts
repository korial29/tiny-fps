// The racks and the pick-ups of a frame, from the scene's lists (play/ctf.ts): none given (a view
// that leaves them out, play/frame/overview.ts `bare`), none written, neither vertices nor pieces.
import { fury, plate } from '../boons';
import type { CtfScene } from '../flag/flag';
import type { Verts } from '../verts';
import { battery, cell, kit, racks, vest } from './props';
import type { Pieces } from './store';

export const pickups = (v: Verts, ctf: CtfScene | undefined, now: number, pieces: Pieces): void => {
  racks(
    v,
    ctf?.racks,
    ctf?.blades,
    now,
    ctf?.rails,
    ctf?.rifles,
    pieces,
    ctf?.rackSet,
    ctf?.flaks,
    ctf?.rockets,
  );
  ctf?.packs?.forEach(at => kit(v, at, now));
  ctf?.ammo?.forEach(at => cell(v, at, now, ctf.rackSet));
  ctf?.cells?.forEach(at => battery(v, at, now, ctf.rackSet));
  ctf?.vests?.forEach(at => vest(v, at, now, pieces));
  ctf?.furies?.forEach(at => fury(v, at, now));
  ctf?.plates?.forEach(at => plate(v, at, now, pieces));
};
