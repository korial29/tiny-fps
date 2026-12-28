// The Krigare's dress of the fort (the user, 2026-12-28), a chunk of its own: great logs on field stone, iron
// bands, turf roofs under carved prows, hides and skulls, fire baskets, red-leaved trees, a broken moon. The officer's
// building, the towers, the curtain wall, the lorries' and the crates' boxes are its own; the rest wears its colours.
import type { Dress } from '../types';
import { AIR, CLOTH, MOON } from './data';
import { hall } from './hall';
import { brazier, cage, cart, redleaf } from './props';
import { drum, stretch, tower } from './wall';

const KRIGARE: Dress = {
  name: 'krigare ',
  air: AIR,
  cloth: CLOTH,
  sky: MOON,
  house: (_, s, h) => h.name === 'hq' && hall(s, h),
  tower,
  stretch,
  drum,
  props: { truck: cart, crate: cage },
  lamp: brazier,
  tree: redleaf,
};
export default KRIGARE;
