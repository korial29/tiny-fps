// The Krigare's dress of the fort (the user, 2026-12-28), a chunk of its own: great logs held in the Hunter's
// forged alloy, engraved lines that glow, turf roofs under spines of blades, hides and skulls, sleds and machines. Everything is
// its own but the statue, the banners, the lamps' heads and the land's shape; the small pieces keep their shape in its inks.
import type { Dress } from '../types';
import { AIR, BANK, INKS, CLOTH, MOON } from './data';
import { antlers, arms, berth, board, painted, planks } from './home';
import { house } from './houses';
import { dish } from './dish';
import { machine } from './machines';
import { pod, pots } from './pods';
import { brazier, cage, redleaf } from './props';
import { sled } from './sled';
import { pile, rough, vat } from './stores';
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
    truck: sled,
    crate: cage,
    container: pod,
    bags: pile,
    drums: pots,
    tank: vat,
    machine,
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
  glow: { ceiling: [0.08, 0.055, 0.034], joist: [0.03, 0.03, 0.03], every: 1.9, deep: 0.2 },
  hung: { map: painted, notes: arms, shelf: antlers },
  weak: WEAK,
  more: (_, s) => dish(s),
};
export default KRIGARE;
