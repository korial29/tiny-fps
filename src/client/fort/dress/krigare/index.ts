// The Krigare's dress of the fort (the user, 2026-12-28), a chunk of its own: great logs on field stone, iron
// bands, turf roofs under carved prows, hides and skulls, fire baskets, red-leaved trees, a broken moon. Everything is
// its own but the statue, the banners, the lamps' heads and the land's shape; the small pieces keep their shape in its inks.
import type { Dress } from '../types';
import { AIR, BANK, INKS, CLOTH, MOON } from './data';
import { antlers, arms, berth, board, painted, planks, trunk } from './home';
import { house } from './houses';
import { brazier, cage, cart, redleaf } from './props';
import { barrels, pile, rough, strong, vat } from './stores';
import { drum, stretch, tower } from './wall';
import { WEAK } from './weak';
import { bridge, gate, shed } from './works';

const KRIGARE: Dress = {
  name: 'krigare ',
  air: AIR,
  cloth: CLOTH,
  bank: BANK,
  sky: MOON,
  house,
  tower,
  stretch,
  drum,
  props: {
    truck: cart,
    crate: cage,
    container: strong,
    bags: pile,
    drums: barrels,
    tank: vat,
    machine: trunk,
    block: rough,
    bunk: berth,
    table: board,
  },
  lamp: brazier,
  tree: redleaf,
  inks: INKS,
  gate,
  shed,
  bridge,
  floor: planks,
  glow: { ceiling: [0.08, 0.055, 0.034], joist: [0.04, 0.028, 0.018], every: 1.9, deep: 0.2 },
  hung: { map: painted, notes: arms, shelf: antlers },
  weak: WEAK,
};
export default KRIGARE;
