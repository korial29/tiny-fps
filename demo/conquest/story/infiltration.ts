// The infiltration's night (the user, 2026-12-28), one scenery for the three factions: the plate, with no
// one behind the rock, and what moves on it are stored once; each faction's fighter has a chunk of his
// own, his pixels alone, laid over the plate here. Drawn by scripts/art/conquest/night_moves.py.
import type { ModePicture } from '../../mode-art';
import type { ActorCels, Cel } from '../cinema/actors';

const FIGHTERS = {
  terran: () => import('./briefing-infiltration-terran'),
  krigare: () => import('./briefing-infiltration-krigare'),
  hyoko: () => import('./briefing-infiltration-hyoko'),
};

type Fighters = keyof typeof FIGHTERS;

/** The cel `[x, y, w, h, over]` laid on `pixels`, a picture `width` wide. */
export const laid = (pixels: string, width: number, [x, y, w, h, over]: Cel): string => {
  const out = [pixels.slice(0, y * width)];
  for (let j = 0; j < h; j++) {
    const row = pixels.slice((y + j) * width, (y + j + 1) * width);
    let mine = '';
    for (let i = 0; i < w; i++) {
      const c = over[j * w + i];
      mine += c == ' ' ? row[x + i] : c;
    }
    out.push(row.slice(0, x), mine, row.slice(x + w));
  }
  out.push(pixels.slice((y + h) * width));
  return out.join('');
};

/** The whole picture with the faction's fighter behind the rock. */
export const infiltration = (faction: Fighters) => async () => {
  const [{ PICTURE, SIZE }, { STILL }] = await Promise.all([
    import('./briefing-infiltration-plate'),
    FIGHTERS[faction](),
  ]);
  const [palette, pixels] = PICTURE;
  return { SIZE, PICTURE: [palette, laid(pixels, SIZE[0], STILL)] satisfies ModePicture };
};

const NONE: Cel = [0, 0, 0, 0, ''];

/** What moves on it: the light, the lamp and the guard, the same for all, and that fighter's breath. */
export const infiltrationMoves = (faction: Fighters) => async (): Promise<ActorCels> => {
  const [{ ACTORS }, { BREATH }] = await Promise.all([
    import('./briefing-infiltration-moves'),
    FIGHTERS[faction](),
  ]);
  const fighter = { poses: [NONE, BREATH], tracer: NONE, shots: [] };
  return { quiet: ACTORS.quiet, figures: { ...ACTORS.figures, fighter } };
};
