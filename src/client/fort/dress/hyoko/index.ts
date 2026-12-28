// The Hyoko's dress of the fort (the user, 2026-12-28), a chunk of its own: white plaster on dark stone in timber
// frames, swept roofs under snow, paper screens lit from inside, lanterns, sleds, an aurora. The officer's
// building, the towers, the curtain wall, the lorries' and the crates' boxes are its own; the rest wears its colours.
import type { Dress } from '../types';
import { AIR, AURORA, CLOTH } from './data';
import { palace } from './palace';
import { chest, lantern, sled } from './props';
import { drift, drum, stretch, yagura } from './wall';
import { frosted } from './snow';

const HYOKO: Dress = {
  name: 'hyoko ',
  air: AIR,
  cloth: CLOTH,
  sky: AURORA,
  house: (_, s, h) => h.name === 'hq' && palace(s, h),
  tower: yagura,
  stretch,
  drum,
  props: { truck: sled, crate: chest },
  lamp: lantern,
  tree: frosted,
  more: drift,
};
export default HYOKO;
