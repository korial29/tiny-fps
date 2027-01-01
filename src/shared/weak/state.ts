// The weak spots of a world (WorldDef.fort.weak, infiltration/types.ts; the caves' eggs, WorldDef.caves.wall; an uprising's relays and gate, WorldDef.revolt): each closed one is a brush of
// the map like any other, so bodies, shots, sight and the hooks meet it as a wall; open, its brush is off the
// world's grid and nothing meets it. The host opens them, the client copies the snapshot's and plays its own
// blows ahead (client/play/predict.ts). Read by world.ts build(): no import of world.ts at run time here.
import type { Weak } from '../infiltration/types';
import type { RevoltDef } from '../uprising/types';
import type { Brush, WorldDef } from '../world';
import { STUFF } from './data';

/** A weak spot's state: its place, the melee blows it took and whether it is open. */
export interface WeakState {
  readonly weak: Weak;
  blows: number;
  open: boolean;
}

/** What a snapshot carries of one (SneakState.weak, RevoltState.weak). */
export type WeakWire = Pick<WeakState, 'blows' | 'open'>;

/** An uprising's (RevoltDef): its relays, then its leader's gate, whatever kind the map gives their boxes. */
const insurgent = ({ relays, gate }: RevoltDef): Weak[] => [
  ...relays.map(({ box }): Weak => ({ ...box, kind: 'relay' })),
  { ...gate, kind: 'gate' },
];

/** The weak spots of a map: a fort's, the eggs across the caves' nest, or an uprising's relays and gate. */
const spotsOf = ({ fort, caves, revolt }: WorldDef): Weak[] =>
  revolt ? insurgent(revolt) : (fort?.weak ?? caves?.wall?.eggs ?? []);

const brushOf = ({ kind, min, max }: Weak): Brush => ({
  min,
  max,
  top: STUFF[kind],
  side: STUFF[kind],
  // Drawn by the fort's own scenery, which knows when it is open; no chain holds on it and nobody vaults it.
  ghost: true,
  slick: true,
  fixture: true,
  ...(kind === 'window' ? { pane: true } : {}),
});

/** The definitions with their weak spots' brushes, by the one without and by themselves: one each, however often built. */
const closed = new WeakMap<WorldDef, WorldDef>();

/** `def` with its weak spots' brushes after its own; itself with none. */
export const withWeak = (def: WorldDef): WorldDef => {
  const weak = spotsOf(def);
  if (!weak.length) {
    return def;
  }
  let out = closed.get(def);
  if (!out) {
    out = { ...def, brushes: [...def.brushes, ...weak.map(brushOf)] };
    closed.set(def, out);
    closed.set(out, out);
  }
  return out;
};

/** A new world's, all closed; undefined with none. */
export const weakOf = (def: WorldDef): WeakState[] | undefined => {
  const weak = spotsOf(def);
  return weak.length ? weak.map(w => ({ weak: w, blows: 0, open: false })) : undefined;
};
