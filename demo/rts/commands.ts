// The orders' menu (the user, 2026-12-21: formations, cover and stances hid behind keys, and no
// retreat): the selected squads' orders, stance and formations as buttons at the bottom right,
// each with its key, the ones in force lit. The page lets the mouse through; control.ts takes the
// clicks (commandAt()) and sends the same messages as the keys.
import { FORMATIONS, offsetOf } from '../../src/shared/tactics/formation';
import type { Formation } from '../../src/shared/tactics/formation';
import type { SeatOrder } from '../../src/shared/tactics/seats';
import type { Squad } from '../../src/shared/tactics/squads';

/** A button's order: the seat order it gives each selected squad. */
export type MenuOrder = Extract<
  SeatOrder,
  { kind: 'hold' | 'stop' | 'cover' | 'retreat' | 'formation' | 'stance' }
>;

/** The buttons, by their `data-cmd`. */
export const COMMANDS: Readonly<Record<string, { label: string; order: MenuOrder }>> = {
  hold: { label: 'Hold <u>H</u>', order: { kind: 'hold' } },
  stop: { label: 'Stop <u>S</u>', order: { kind: 'stop' } },
  cover: { label: 'Cover <u>C</u>', order: { kind: 'cover' } },
  retreat: { label: 'Retreat <u>X</u>', order: { kind: 'retreat' } },
  attack: { label: 'Auto attack', order: { kind: 'stance', aggressive: true } },
  defend: { label: 'Defend', order: { kind: 'stance', aggressive: false } },
  ...Object.fromEntries(
    FORMATIONS.map(f => [f, { label: f, order: { kind: 'formation' as const, to: f } }]),
  ),
};

/** The formation's places as dots, seen from above, its front up. */
const icon = (f: Formation): string => {
  const at = Array.from({ length: 4 }, (_, k) => offsetOf(f, k, 4));
  const mid = (i: 0 | 1) => (Math.min(...at.map(p => p[i])) + Math.max(...at.map(p => p[i]))) / 2;
  const [x, y] = [mid(0), mid(1)];
  const dots = at
    .map(([r, b]) => `<circle cx="${(r - x).toFixed(1)}" cy="${(b - y).toFixed(1)}" r="0.9"/>`)
    .join('');
  return `<svg viewBox="-5 -5 10 10" width="26" height="26" fill="currentColor">${dots}</svg>`;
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

/** The menu for the selected `squads`: a word on how to select with none. */
export const menuHtml = (squads: readonly Squad[]): string => {
  if (!squads.length) {
    return '<small>Select a squad for its orders: 1-4, click, drag · 0 all</small>';
  }
  const button = (cmd: string, text: string) =>
    `<b data-cmd="${cmd}" class="${squads.every(s => lit(cmd, s)) ? 'on' : ''}">${text}</b>`;
  const row = (title: string, cmds: readonly string[]) =>
    `<div><small>${title}</small>${cmds.map(c => button(c, COMMANDS[c].label)).join('')}</div>`;
  return (
    row('Orders', ['hold', 'stop', 'cover', 'retreat']) +
    row('Stance <u>V</u>', ['attack', 'defend']) +
    `<div class="forms"><small>Formation <u>F</u></small>` +
    FORMATIONS.map(f => button(f, `${icon(f)}<span>${f}</span>`)).join('') +
    '</div>'
  );
};

/** Draws the menu, hidden while `squads` is undefined; touches the page only on a change. */
export const drawMenu = (el: HTMLElement, squads: readonly Squad[] | undefined): void => {
  el.hidden = !squads;
  const html = squads ? menuHtml(squads) : '';
  if (el.dataset.drawn !== html) {
    el.dataset.drawn = html;
    el.innerHTML = html;
  }
};
