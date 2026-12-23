// The vehicles in the sidebar (the user, 2026-12-22): a tile for each of ours,
// that selects it, and one that loads a jeep from the bank as a squad's card does (sidebar.ts). The plane has a tile only once it has
// come, and no price: it is never for sale.
import { VEHICLE } from '../../../src/shared/constants/core';
import type { Training } from '../../../src/shared/tactics/loading';
import { JEEP, MAX_VEHICLES, PLANE } from '../../../src/shared/tactics/vehicles/data';
import type { VehicleState } from '../../../src/shared/tactics/vehicles/types';
import { tip } from '../tip';
import { iconOf } from './icons';

export interface Ride {
  /** The key of its orders, its tile's too. */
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
  /** The jeep being loaded. */
  loading?: Training;
}

const nameOf = (r: { kind: number; slot: number }) =>
  r.kind === PLANE ? 'Plane' : `Jeep ${r.slot + 1}`;

const hpBar = (hp: number): string =>
  `<i class="bar hp"><i style="width:${Math.round((100 * Math.max(0, hp)) / VEHICLE.HP)}%"></i></i>`;

/** A tile: the icon, its hp while in the field, its countdown while it comes. */
const rideHtml = (r: Ride): string => {
  const about =
    r.state === 'up'
      ? `${r.hp} of ${VEHICLE.HP} hp. ${r.doing.charAt(0).toUpperCase() + r.doing.slice(1)}. Shift+click: add to the selection.`
      : r.state === 'due'
        ? `On its way: there in ${Math.ceil(r.left)} s.`
        : r.kind === PLANE
          ? 'Shot down. It comes once a match.'
          : 'Destroyed. Buy it again.';
  return (
    `<div data-vehicle="${r.slot}" class="ride ${r.state}${r.selected ? ' sel' : ''}" data-tip="${tip(nameOf(r), '', about)}">` +
    `${iconOf(r.kind)}${hpBar(r.state === 'up' ? r.hp : 0)}` +
    `<span>${r.state === 'due' ? `${Math.ceil(r.left)} s` : r.state === 'lost' ? 'lost' : nameOf(r)}</span></div>`
  );
};

/** The buy tile: the jeep's price now, dim with the reason on hover while it cannot be bought. */
const buyHtml = (price: number, bank: number): string => {
  const can = price <= bank;
  const why =
    price === Infinity
      ? `${MAX_VEHICLES} jeeps at most.`
      : can
        ? 'Driver and gunner included. It arrives at your motor pool.'
        : `${Math.ceil(price - bank)} points short.`;
  return (
    `<div data-garage="${JEEP}" class="ride buy${can ? ' can' : ' off'}" data-tip="${tip('Buy a jeep', '', why)}">` +
    `${iconOf(JEEP)}<strong>${price === Infinity ? '—' : price}</strong><span>+ Jeep</span></div>`
  );
};

/** The buy tile while a jeep loads: the dial's share, --load, is set by the sidebar. */
const loadHtml = ({ paused }: Training): string => {
  const about = `${paused ? 'On hold. Click: go on.' : 'Loading. Click: hold.'} Right click: cancel, points back.`;
  return (
    `<div data-garage="${JEEP}" class="ride buy load${paused ? ' held' : ''}" data-tip="${tip('Buy a jeep', '', about)}">` +
    `${iconOf(JEEP)}<i class="clock"></i><span>${paused ? 'On hold' : 'Loading'}</span></div>`
  );
};

/** The sidebar's vehicles part, nothing on a map without motor pools. */
export const motorHtml = (m: Motor | undefined, bank: number): string =>
  m
    ? `<h2>Vehicles</h2><div class="motor">${m.rides.map(rideHtml).join('')}${m.loading ? loadHtml(m.loading) : buyHtml(m.price, bank)}</div>`
    : '';
