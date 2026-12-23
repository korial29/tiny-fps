// Our squads' strip (the user, 2026-12-23: the squads out of the right side's panel, just over the
// command bar): a portrait each, its fighters up, its drop's countdown and its reinforcement's
// price. A click selects the squad and brings the camera over it (control.ts).
import { DROP_DELAY } from '../../src/shared/tactics/data';
import type { Sidebar } from './sidebar';
import { tip } from './tip';
import type { CarArt } from './vehicles/pictures';
import { rideFace } from './vehicles/tiles';

type Art = (role: number) => string | undefined;

export const face = (src: string | undefined) => `<img src="${src ?? ''}" alt="">`;

/** Squad `k`'s portrait: its number, its fighters up as pips, its drop's countdown over it. */
const portrait = (q: Sidebar['squads'][number], k: number, art: Art): string => {
  const pips = Array.from({ length: q.of }, (_, i) => `<u class="${i < q.up ? 'up' : ''}"></u>`);
  const about =
    `${q.up} of ${q.of} fighters up. ${q.doing}, ${q.aggressive ? 'auto attack' : 'defend'}, ${q.formation}.` +
    `${q.high ? ' On high ground.' : ''} Click: select and go there. Shift+click: add to the selection.`;
  const left = q.coming === undefined ? undefined : Math.max(0, Math.ceil(q.coming));
  return (
    `<div data-squad="${k}" class="face${q.selected ? ' sel' : ''}${q.up ? '' : ' down'}" data-tip="${tip(q.name, String(k + 1), about)}">` +
    `${face(art(q.role))}` +
    `${left === undefined ? '' : `<i class="clock" style="--load:${(1 - left / DROP_DELAY).toFixed(2)}"></i><span class="drop">${left}</span>`}` +
    `<em>${k + 1}</em>${q.high ? '<i class="high">▲</i>' : ''}` +
    `<span class="pips">${pips.join('')}</span></div>`
  );
};

/** Our squads' portraits, each over its name and its reinforcement's price, our vehicles' after. */
export const stripHtml = (s: Sidebar, art: Art, cars: CarArt = () => undefined): string =>
  s.squads
    .map((q, k) => {
      const what = q.up ? 'Reinforce' : 'Buy back';
      const call =
        q.cost < Infinity
          ? `<b data-buy="${k}" class="${q.cost <= s.bank ? 'can' : ''}" data-tip="${tip(`${what} ${q.name}`, 'R', `Its fallen fighters come back for ${q.cost} points. Shift+click: land on a flank you hold.`)}">+${q.of - q.up} · ${q.cost}</b>`
          : `<small>${q.name}</small>`;
      return `<div>${portrait(q, k, art)}${call}</div>`;
    })
    .join('') + (s.motor?.rides ?? []).map((r, k) => rideFace(r, cars, !k)).join('');
