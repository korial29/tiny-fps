// The fort's cover as it is drawn, each piece within its box (shared/fort/data.ts PROPS).
import type { Kind, Prop } from '../../../shared/fort/data';
import { PROPS, ROOFS } from '../../../shared/fort/data';
import type { Stuff } from '../stuff';
import { block, bunk, machine, table } from './furniture';
import type { Piece } from './piece';
import { pieceOf } from './piece';
import { rock } from './rocks';
import { bags, container, crate, drums, rubble, tank } from './stores';
import { truck } from './lorry/lorry';

const DRAW: Record<Kind, (out: number[], s: Stuff, p: Piece) => void> = {
  rock,
  truck,
  container,
  crate,
  bags,
  drums,
  tank,
  machine,
  block,
  bunk,
  table,
  rubble,
};

/** The pump house's crate, a brush of its own in the layout. */
const STEP: Prop = {
  kind: 'crate',
  box: [ROOFS.x - 1.8, ROOFS.x, 0, ROOFS.crate, 9.4, 11.2],
};

export const props = (out: number[], s: Stuff) =>
  [...PROPS, STEP].forEach(p => DRAW[p.kind](out, s, pieceOf(p)));
