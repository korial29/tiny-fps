// The Hyoko's dress of the fort (the user, 2026-12-28), a chunk of its own: white plaster on dark stone in timber
// frames, swept roofs under snow, paper screens lit from inside, lanterns, sleds, an aurora. Everything is its own but
// the statue, the banners, the lamps' heads and the land's shape; the small pieces keep their shape in its inks.
import type { Dress } from '../types';
import { AIR, BANK, INKS, AURORA, CLOTH } from './data';
import { berth, chests, desk, mats, rack, scroll } from './home';
import { house } from './houses';
import { chest, lantern, sled } from './props';
import { frosted } from './snow';
import { bales, cistern, garden, shedOn, tubs } from './stores';
import { drift, drum, stretch, yagura } from './wall';
import { WEAK } from './weak';
import { bridge, gate, shed } from './works';

const HYOKO: Dress = {
  name: 'hyoko ',
  air: AIR,
  cloth: CLOTH,
  bank: BANK,
  sky: AURORA,
  house,
  tower: yagura,
  stretch,
  drum,
  props: {
    truck: sled,
    crate: chest,
    container: shedOn,
    bags: bales,
    drums: tubs,
    tank: cistern,
    machine: chests,
    block: garden,
    bunk: berth,
    table: desk,
  },
  lamp: lantern,
  tree: frosted,
  inks: INKS,
  gate,
  shed,
  bridge,
  floor: mats,
  glow: { ceiling: [0.078, 0.058, 0.036], joist: [0.03, 0.022, 0.016], every: 1.2, deep: 0.16 },
  hung: { map: scroll, notes: rack },
  weak: WEAK,
  more: drift,
};
export default HYOKO;
