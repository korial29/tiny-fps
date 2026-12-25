// Our squads' strip (the user, 2026-12-23: the squads out of the right side's panel, just over the
// command bar): a portrait each over its name, its fighters up and its drop's countdown.
// Nothing is bought here: the right side's cards alone add troops (the user, 2026-12-24, as in Dune
// 2000). A click selects the squad and brings the camera over it (control.ts).
import { DROP_DELAY } from '../../src/shared/tactics/data';
import { badge } from './insignia';
import type { Art } from './portraits';
import type { Sidebar } from './sidebar';
import { tip } from './tip';
import type { CarArt } from './vehicles/pictures';
import { rideFace } from './vehicles/tiles';

export const face = (src: string | undefined) => `<img src="${src ?? ''}" alt="">`;

/** A squad's portrait: its number, its fighters up as pips, its drop's countdown over it. */
const portrait = (q: Sidebar['squads'][number], art: Art): string => {
  const pips = Array.from({ length: q.of }, (_, i) => `<u class="${i < q.up ? 'up' : ''}"></u>`);
  const about =
    `${q.up} of ${q.of} fighters up. ${q.doing}, ${q.aggressive ? 'auto attack' : 'defend'}, ${q.formation}.` +
    `${q.high ? ' On high ground.' : ''} Click: select and go there. Shift+click: add to the selection.`;
  const left = q.coming === undefined ? undefined : Math.max(0, Math.ceil(q.coming));
  return (
    `<div data-squad="${q.n}" class="face${q.selected ? ' sel' : ''}${q.up ? '' : ' down'}" data-tip="${tip(q.name, String(q.n + 1), about)}">` +
    `${face(art(q.role, q.type))}` +
    `${left === undefined ? '' : `<i class="clock" style="--load:${Math.max(0, 1 - left / DROP_DELAY).toFixed(2)}"></i><span class="drop">${left}</span>`}` +
    `<em>${q.n + 1}</em>${badge(q.type)}${q.high ? '<i class="high">▲</i>' : ''}` +
    `<span class="pips">${pips.join('')}</span></div>`
  );
};

/** Our squads' portraits, each over its name, our vehicles' after. */
export const stripHtml = (s: Sidebar, art: Art, cars: CarArt = () => undefined): string =>
  s.squads.map(q => `<div>${portrait(q, art)}<small>${q.name}</small></div>`).join('') +
  (s.motor?.rides ?? []).map((r, k) => rideFace(r, cars, !k)).join('');
