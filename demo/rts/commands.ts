// The command bar (the user, 2026-12-21: formations, cover and stances hid behind keys, there was no
// retreat, and every RTS has them at the bottom): a menu of its own that shows while squads are
// selected, their orders, stance and formations as plain icons, the ones in
// force lit; what each does and its key come on hover (tip.ts). control.ts takes the clicks
// (hits.ts) and sends the same messages as the keys.
import { FORMATIONS, offsetOf } from '../../src/shared/tactics/formation';
import type { Formation } from '../../src/shared/tactics/formation';
import type { SeatOrder } from '../../src/shared/tactics/seats';
import type { Squad } from '../../src/shared/tactics/squads';
import { tip } from './tip';
import type { Ride } from './vehicles/tiles';
import { PLANE } from '../../src/shared/tactics/vehicles/data';

/**
 * A button's order: the seat order it gives each selected squad, hold, stop and retreat the
 * selected vehicles' too; patrol the plane's alone, its spot clicked next (control/orders.ts).
 */
export type MenuOrder =
  | Extract<SeatOrder, { kind: 'hold' | 'stop' | 'cover' | 'retreat' | 'formation' | 'stance' }>
  | { kind: 'patrol' };

const svg = (body: string) =>
  `<svg viewBox="-8 -8 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">${body}</svg>`;

/** The formation's places as dots, seen from above, its front up. */
const dots = (f: Formation): string => {
  const at = Array.from({ length: 4 }, (_, k) => offsetOf(f, k, 4));
  const mid = (i: 0 | 1) => (Math.min(...at.map(p => p[i])) + Math.max(...at.map(p => p[i]))) / 2;
  const span = Math.max(...([0, 1] as const).flatMap(i => at.map(p => Math.abs(p[i] - mid(i)))));
  // The block is the spread order closed up: its dots keep close too.
  const k = (f === 'block' ? 2.6 : 5.6) / span;
  return svg(
    at
      .map(
        ([r, b]) =>
          `<circle cx="${((r - mid(0)) * k).toFixed(1)}" cy="${((b - mid(1)) * k).toFixed(1)}" r="1.6" fill="currentColor" stroke="none"/>`,
      )
      .join(''),
  );
};

/** What each formation is for. */
const FOR: Readonly<Record<Formation, string>> = {
  wedge: 'Leader ahead, the others behind on both sides: good to advance.',
  line: 'Side by side: every gun faces the enemy.',
  column: 'One behind the other: for bridges and narrow ways.',
  spread: 'Far apart: one grenade, one fighter.',
  circle: 'Round the spot: guards every side.',
  block: 'Two abreast, close together: holds a small spot.',
};

/** The buttons, by their `data-cmd`: label, key, what it does, icon and order. */
export const COMMANDS: Readonly<
  Record<string, { label: string; key: string; about: string; icon: string; order: MenuOrder }>
> = {
  hold: {
    label: 'Hold',
    key: 'H',
    about: 'Stay here and keep the formation.',
    // A flag planted.
    icon: svg('<path d="M-4 7V-7M-4-6.500H5L2.500-3 5 .5H-4M-7 7H0"/>'),
    order: { kind: 'hold' },
  },
  stop: {
    label: 'Stop',
    key: 'S',
    about: 'Drop the order and stay on the spot.',
    icon: svg(
      '<path d="M-2.700-6.500H2.700L6.500-2.700V2.700L2.700 6.500H-2.700L-6.500 2.700V-2.700ZM-3 0H3"/>',
    ),
    order: { kind: 'stop' },
  },
  cover: {
    label: 'Cover',
    key: 'C',
    about: 'Take cover from the enemy nearby.',
    // A man behind a wall.
    icon: svg(
      '<circle cx="0" cy="-4.500" r="2"/><path d="M-7 0H7V6.500H-7ZM-7 3.200H7M-2.500 0V3.200M2.500 3.200V6.500"/>',
    ),
    order: { kind: 'cover' },
  },
  retreat: {
    label: 'Retreat',
    key: 'X',
    about: 'Fall back to the landing zone or a point you hold, chasing nobody.',
    icon: svg('<path d="M-2-6.500-6.500-2.500-2 1.500M-6.500-2.500H2.500A4 4 0 0 1 2.500 6H-3"/>'),
    order: { kind: 'retreat' },
  },
  patrol: {
    label: 'Patrol',
    key: 'G',
    about: 'The plane circles the spot you right click next.',
    // A loop with its arrow head.
    icon: svg('<path d="M5.500-2.500A6 6 0 1 0 6 1.500M7-5.500 5.500-2 2-3.500"/>'),
    order: { kind: 'patrol' },
  },
  attack: {
    label: 'Attack',
    key: 'V',
    about: 'Auto attack: chase the enemies in sight.',
    icon: svg('<circle r="4.500"/><path d="M0-7.500V-2M0 7.500V2M-7.500 0H-2M7.500 0H2"/>'),
    order: { kind: 'stance', aggressive: true },
  },
  defend: {
    label: 'Defend',
    key: 'V',
    about: 'Keep the position, shoot without chasing.',
    icon: svg('<path d="M0-7 6-4.500V0C6 3.500 3.500 6 0 7.200-3.500 6-6 3.500-6 0V-4.500Z"/>'),
    order: { kind: 'stance', aggressive: false },
  },
  ...Object.fromEntries(
    FORMATIONS.map(f => [
      f,
      {
        label: f,
        key: 'F: next',
        about: FOR[f],
        icon: dots(f),
        order: { kind: 'formation' as const, to: f },
      },
    ]),
  ),
};

/** Whether button `cmd` is in force for `sq`. */
const lit = (cmd: string, sq: Squad): boolean => {
  const c = sq.command;
  switch (cmd) {
    case 'hold':
      return c.kind === 'hold' && (c.why ?? 'hold') === 'hold';
    case 'stop':
    case 'cover':
      return c.kind === 'hold' && c.why === cmd;
    case 'retreat':
      return c.kind === 'move' && c.why === 'retreat';
    case 'attack':
      return sq.aggressive;
    case 'defend':
      return !sq.aggressive;
    default:
      return sq.formation === cmd;
  }
};

/** What retreat does for vehicles alone. */
const HOME = 'Back to where it parked; a plane lands there.';

/**
 * The bar for the selected `squads`, those outlined in the strip over it (strip.ts), and `rides`,
 * showing only what they can do. `patrolling`: the plane's patrol awaits its spot.
 */
export const barHtml = (
  squads: readonly Squad[],
  rides: readonly Ride[] = [],
  patrolling = false,
): string => {
  const plane = rides.some(r => r.kind === PLANE);
  const button = (cmd: string) => {
    const { label, key, about, icon } = COMMANDS[cmd];
    // Vehicles take hold, stop, retreat and patrol; the rest is the squads'.
    const on =
      cmd === 'patrol'
        ? patrolling || rides.every(r => r.kind !== PLANE || r.doing === 'patrol')
        : squads.every(s => lit(cmd, s)) &&
          (['hold', 'stop', 'retreat'].includes(cmd) ? rides.every(r => r.doing === cmd) : true);
    const what = cmd === 'retreat' && !squads.length ? HOME : about;
    return `<b data-cmd="${cmd}" class="${on ? 'on' : ''}" data-tip="${tip(label, key, what)}">${icon}</b>`;
  };
  const orders = [
    'hold',
    'stop',
    ...(squads.length ? ['cover'] : []),
    'retreat',
    ...(plane ? ['patrol'] : []),
  ];
  return [orders, ...(squads.length ? [['attack', 'defend'], FORMATIONS] : [])]
    .map(group => `<div>${group.map(button).join('')}</div>`)
    .join('');
};
