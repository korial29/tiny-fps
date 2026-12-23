// The sidebar's cards show each class's tile of the character screen (src/client/hud/cast-art.ts):
// loaded once the page is up, painted once each.
import { paint } from '../art';

const [W, H] = [64, 64];

/** The tile of class `role` as a data URL, undefined until the art is in (`ready` is told then). */
export const createPortraits = (ready?: () => void): ((role: number) => string | undefined) => {
  let urls: string[] = [];
  import('../../src/client/hud/cast-art')
    .then(({ ART, ART_KEYS }) => {
      urls = ART.map(picture => {
        const c = document.createElement('canvas');
        [c.width, c.height] = [W, H];
        paint(c.getContext('2d')!, picture, W, H, ART_KEYS);
        return c.toDataURL();
      });
      ready?.();
    })
    // The cards stay without a picture.
    .catch(() => {});
  return role => urls[role];
};
