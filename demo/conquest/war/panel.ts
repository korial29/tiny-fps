// The map's panel over the sea at the screen's foot: last turn's report, this turn's targets as
// cards (a press attacks, a hover lights the land on the map) and the enemy's next move.
import { FACTION_COLOURS, FACTION_NAMES, NEUTRAL } from '../../../src/client/conquest/data';
import type { Conquest } from '../../../src/client/conquest/types';
import { drawCrest } from '../crest';
import { esc } from '../frame';
import { drawIcon, ICON_SIDE } from '../map/draw';
import { CAUSE_COLOURS } from '../map/icons';
import type { Sign } from '../map/icons';
import { dangerOf, reportOf, targetsOf } from './orders';
import type { Danger, Target } from './orders';
import './war.css';

const upper = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);

/** A sign as a canvas to fill (fill()). */
const sign = (cause: Sign) => `<canvas class="war-sign" data-sign="${cause}"></canvas>`;

const reportHtml = (c: Conquest): string => {
  const lines = reportOf(c);
  const begun = c.turn > 0 || lines.length > 0;
  return (
    `<section class="war-report"><h3>${begun ? 'Last turn' : 'The war begins'}</h3><ul>` +
    (lines.length
      ? lines
          .map(
            l =>
              `<li class="${l.lost ? 'lost' : ''}">${sign(l.cause)}<span>${esc(l.text)}</span></li>`,
          )
          .join('')
      : `<li><span>${begun ? 'No land changed hands.' : 'Hold your capital. Take all 12 lands.'}</span></li>`) +
    `</ul></section>`
  );
};

const targetHtml = (t: Target): string => {
  const neutral = t.owner == NEUTRAL;
  const colour = neutral ? '#aeb6c0' : FACTION_COLOURS[t.owner].main;
  return (
    `<button type="button" class="war-target" data-id="${t.id}" style="--faction:${colour}">` +
    `<span class="war-name">${neutral ? '<i></i>' : `<canvas data-crest="${t.owner}"></canvas>`}<b>${esc(t.name)}</b>` +
    `<em>${neutral ? 'Neutral' : FACTION_NAMES[t.owner]}</em></span>` +
    `<span>${esc(upper(t.match))}</span><span>${esc(t.odds)}${t.cuts ? ' · <b class="cuts">stops the attack</b>' : ''}</span>` +
    `</button>`
  );
};

const dangerHtml = (d: Danger | undefined): string =>
  d
    ? `<section class="war-danger${d.now ? ' now' : ''}" style="--danger:${CAUSE_COLOURS[d.sign]}">` +
      `<h3>${d.now ? 'Under attack' : 'Enemy’s next move'}</h3><div>` +
      `<p class="war-name">${sign(d.sign)}<b>${esc(d.title)}</b><em>${esc(d.place)}</em></p>` +
      `<p>${esc(d.match)}</p>` +
      `<p><span>If lost: ${esc(d.cost)}</span>${d.stop ? ` · <b class="cuts">To stop it: ${esc(d.stop)}</b>` : ''}</p></div></section>`
    : `<section class="war-danger"><h3>Enemy’s next move</h3><div><p>No attack expected on your lands.</p></div></section>`;

/** Draws the crests and signs the markup left blank. */
const fill = (el: HTMLElement) => {
  el.querySelectorAll<HTMLCanvasElement>('[data-crest]').forEach(c =>
    drawCrest(c, Number(c.dataset.crest)),
  );
  el.querySelectorAll<HTMLCanvasElement>('[data-sign]').forEach(c => {
    c.width = c.height = ICON_SIDE;
    const g = c.getContext('2d');
    if (g) {
      drawIcon(g, c.dataset.sign as Sign, { x: 5, y: 5 }, 1);
    }
  });
};

/** Fills `host` with the panel of conquest `c`; `point` hears the target hovered or focused, or none. */
export const showPanel = (
  host: HTMLElement,
  c: Conquest,
  rank: number,
  on: { pick(id: string): void; point(id?: string): void },
) => {
  const ts = targetsOf(c, rank);
  const el = document.createElement('div');
  el.className = 'war';
  el.innerHTML =
    reportHtml(c) +
    (ts.length
      ? `<section class="war-targets"><h3>Your move: pick a land to attack</h3><div>${ts.map(targetHtml).join('')}</div></section>`
      : '') +
    dangerHtml(dangerOf(c));
  fill(el);
  el.querySelectorAll<HTMLButtonElement>('.war-target').forEach(b => {
    const id = b.dataset.id!;
    b.addEventListener('click', () => on.pick(id));
    for (const e of ['pointerenter', 'focus']) {
      b.addEventListener(e, () => on.point(id));
    }
    for (const e of ['pointerleave', 'blur']) {
      b.addEventListener(e, () => on.point());
    }
  });
  host.append(el);
  return {
    /** Lights the card of the land hovered on the map. */
    light: (id?: string) =>
      el
        .querySelectorAll<HTMLElement>('.war-target')
        .forEach(b => b.classList.toggle('lit', b.dataset.id == id)),
  };
};
