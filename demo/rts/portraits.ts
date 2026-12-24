// The pictures of the squads' cards, strip and requisition: a tile for each squad type of each class
// (src/client/hud/squad-art.ts; the user, 2026-12-24: the class's tile alone showed the same picture
// for the three types of a faction's army). Loaded once the page is up, painted once each.
import { paint } from '../art';

const [W, H] = [64, 64];

/** The tile of a squad of `type` (its index in its side's kinds) of class `role`, as a data URL. */
export type Art = (role: number, type: number) => string | undefined;

/** The tiles, undefined until the art is in (`ready` is told then). */
export const createPortraits = (ready?: () => void): Art => {
  let urls: string[][] = [];
  import('../../src/client/hud/squad-art')
    .then(({ SQUAD_ART, SQUAD_ART_KEYS }) => {
      urls = SQUAD_ART.map(types =>
        types.map(picture => {
          const c = document.createElement('canvas');
          [c.width, c.height] = [W, H];
          paint(c.getContext('2d')!, picture, W, H, SQUAD_ART_KEYS);
          return c.toDataURL();
        }),
      );
      ready?.();
    })
    // The cards stay without a picture.
    .catch(() => {});
  return (role, type) => urls[role]?.[type];
};
