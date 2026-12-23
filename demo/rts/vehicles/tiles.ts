// The vehicles on the consoles (the user, 2026-12-22, fitted to the squads' look 2026-12-23): a
// portrait for each of ours in the squads' strip, that selects it, and the jeep's build card under
// the squads' (sidebar.ts). The plane has a portrait only once it has come, and no card: it is
// never for sale.
import { VEHICLE } from '../../../src/shared/constants/core';
import { DROP_DELAY } from '../../../src/shared/tactics/data';
import type { Training } from '../../../src/shared/tactics/loading';
import { JEEP, MAX_VEHICLES, PLANE } from '../../../src/shared/tactics/vehicles/data';
import type { VehicleState } from '../../../src/shared/tactics/vehicles/types';
import { tip } from '../tip';
import { carFace } from './icons';
import type { CarArt } from './pictures';

export interface Ride {
  /** The key of its orders, its portrait's too. */
  slot: number;
  kind: number;
  state: VehicleState;
  hp: number;
  /** Seconds till it arrives. */
  left: number;
  /** Its order's word. */
  doing: string;
  selected: boolean;
}

export interface Motor {
  rides: readonly Ride[];
  /** What a jeep costs now, Infinity with two on the field or on their way. */
  price: number;
  /** Its price new, shown when no more can be had. */
  cost: number;
  /** The jeep being loaded. */
  loading?: Training;
}

const nameOf = (r: { kind: number; slot: number }) =>
  r.kind === PLANE ? 'Plane' : `Jeep ${r.slot + 1}`;

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** What a vehicle's portrait says on hover. */
const aboutOf = (r: Ride): string =>
  r.state === 'up'
    ? `${r.hp} of ${VEHICLE.HP} hp. ${capital(r.doing)}. Click: select and go there. Shift+click: add to the selection.`
    : r.state === 'due'
      ? `On its way: there in ${Math.ceil(r.left)} s. Click: go where it comes.`
      : r.kind === PLANE
        ? 'Shot down. It comes once a match.'
        : 'Destroyed. Load it again.';

/**
 * A vehicle's portrait in the squads' strip (strip.ts): its hp as pips while in the field, its
 * arrival's countdown, dim once destroyed. `first` stands a little apart from the squads.
 */
export const rideFace = (r: Ride, art: CarArt, first: boolean): string => {
  const up = r.state === 'up' ? Math.ceil(r.hp) : 0;
  const pips = Array.from(
    { length: VEHICLE.HP },
    (_, i) => `<u class="${i < up ? 'up' : ''}"></u>`,
  );
  const left = r.state === 'due' ? Math.ceil(r.left) : undefined;
  return (
    `<div class="ride${first ? ' first' : ''}"><div data-vehicle="${r.slot}" class="face${r.selected ? ' sel' : ''}${r.state === 'up' ? '' : ' down'}" data-tip="${tip(nameOf(r), '', aboutOf(r))}">` +
    carFace(r.kind, art) +
    (left === undefined
      ? ''
      : `<i class="clock" style="--load:${Math.max(0, 1 - r.left / DROP_DELAY).toFixed(2)}"></i><span class="drop">${left}</span>`) +
    `<span class="pips">${pips.join('')}</span></div>` +
    `<small>${r.state === 'lost' ? 'Lost' : nameOf(r)}</small></div>`
  );
};

/** What the jeep's card is called in its state, as a squad's (sidebar.ts). */
const stateOf = (m: Motor, bank: number) =>
  m.loading
    ? m.loading.paused
      ? 'load held'
      : 'load'
    : m.price === Infinity
      ? 'full'
      : m.price <= bank
        ? 'can'
        : '';

const ABOUT = {
  load: 'Loading. Click: hold. Right click: cancel, points back.',
  'load held': 'On hold. Click: go on. Right click: cancel, points back.',
  full: `${MAX_VEHICLES} jeeps at most.`,
  can: 'Click: load one. It arrives at your motor pool.',
  '': 'Not enough points yet.',
} as const;

/** The jeep's build card, a squad's card's twin. Its dial (--load) is set by the sidebar. */
const cardHtml = (m: Motor, bank: number, art: CarArt): string => {
  const state = stateOf(m, bank);
  // Full, or else what it costs now: the price always reads.
  const price = m.price === Infinity ? m.cost : m.price;
  const about = `Driver and gunner included, ${price} points. ${ABOUT[state]}`;
  return (
    `<div data-garage="${JEEP}" class="card${state && ` ${state}`}" data-tip="${tip('Jeep', '', about)}">` +
    `<div class="pic">${carFace(JEEP, art)}${m.loading ? '<i class="clock"></i>' : ''}` +
    `${m.loading?.paused ? '<span class="hold">On hold</span>' : ''}</div>` +
    `<small>Jeep</small><strong>${price}</strong><i class="bar"><i></i></i></div>`
  );
};

/** How far the jeep's card's dial and bar are. */
export const motorShare = (m: Motor, bank: number): number =>
  Math.min(1, m.loading ? m.loading.share : m.price === Infinity ? 0 : bank / m.price);

/** The sidebar's vehicles part, the jeep's card: nothing on a map without motor pools. */
export const motorHtml = (m: Motor | undefined, bank: number, art: CarArt): string => {
  if (!m) {
    return '';
  }
  const held = m.rides.filter(r => r.kind === JEEP && r.state !== 'lost').length;
  return (
    `<h2>Vehicles<span>${held + (m.loading ? 1 : 0)} / ${MAX_VEHICLES} jeeps</span></h2>` +
    `<div class="cards motor">${cardHtml(m, bank, art)}</div>`
  );
};
