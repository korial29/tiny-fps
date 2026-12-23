// The bunkers' gun's muzzles reddening with its heat (the user, 2026-12-23): the crowns' vertices as
// placed, coloured from the metal through a dull red to a bright one, the mouth ahead of the back.
import { STRIDE } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { CROWN, METAL, MUZZLE, REDDEN } from './data';

const LONG = CROWN[CROWN.length - 1][1];

/** The crowns' colour at `heat` (0 cold to 1 overheated). */
export const redOf = (heat: number): number[] =>
  METAL.map((c, i) =>
    heat < 0.5
      ? c + (REDDEN.dull[i] - c) * 2 * heat
      : REDDEN.dull[i] + (REDDEN.full[i] - REDDEN.dull[i]) * (2 * heat - 1),
  );

/** Colours the crowns `src` (GunModel.muzzles) placed in `o` from `from` on, at `heat` (0 to 1). */
export const redden = (o: Out, from: number, src: readonly number[], heat: number): void => {
  if (heat <= 0) {
    return;
  }
  const a = room(o, 0);
  const [mouth, back] = [redOf(heat), redOf(heat * REDDEN.back)];
  for (let i = 0; i < src.length; i += STRIDE) {
    const w = Math.min(1, Math.max(0, (-src[i + 2] - (MUZZLE - LONG)) / LONG));
    [6, 7, 9].forEach((at, c) => (a[from + i + at] = back[c] + (mouth[c] - back[c]) * w));
  }
};
