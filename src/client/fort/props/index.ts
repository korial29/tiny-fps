// The fort's cover as it is drawn, each piece within its box (shared/fort/data.ts PROPS).
import type { Kind } from '../../../shared/fort/data';
import { PROPS } from '../../../shared/fort/data';
import type { Stuff } from '../stuff';
import { block, bunk, machine, table } from './furniture';
import type { Piece } from './piece';
import { pieceOf } from './piece';
import { rock } from './rocks';
import { bags, container, crate, drums, tank } from './stores';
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
};

export const props = (out: number[], s: Stuff) =>
  PROPS.forEach(p => (s.dress.props?.[p.kind] ?? DRAW[p.kind])(out, s, pieceOf(p)));
