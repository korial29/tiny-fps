// The map's dev preview, ?conquest=map[&state=start|mid|replay|won] (dev server only): sample
// conquests played out from fixed seeds, the faction legend, and the map picking and replaying.
import {
  FACTION_COLOURS,
  FACTION_CRESTS,
  FACTION_NAMES,
  FACTIONS,
} from '../../../src/client/conquest/data';
import { attack, begin, done, lastLog, record, targets } from '../../../src/client/conquest/state';
import type { Conquest } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { createConquestMap } from './index';
import './preview.css';

/** Plays a conquest from a seed: the first target each turn, then each match won (1) or lost (0). */
const play = (seed: number, results: string): Conquest => {
  let c = begin(ROLE.MARINE, 3, seed);
  for (const r of results) {
    if (c.phase == 'pick') {
      c = attack(c, targets(c)[0]);
    }
    if (c.phase == 'fight') {
      c = record(c, r == '1');
    }
  }
  return c;
};

/** Plays every match won till every territory is held. */
const won = (seed: number): Conquest => {
  let c = begin(ROLE.MARINE, 3, seed);
  while (!done(c) && c.phase != 'over') {
    if (c.phase == 'pick') {
      c = attack(c, targets(c)[0]);
    }
    c = record(c, true);
  }
  return c;
};

/**
 * The samples: the first turn; four turns in with four owners (a raid lost); a turn with a
 * clash, another and a raid to replay; the conquest won.
 */
const SAMPLES: Record<string, () => Conquest> = {
  start: () => begin(ROLE.MARINE, 3, 29),
  mid: () => play(7, '11111110'),
  replay: () => play(29, '11111110'),
  won: () => won(5),
};

const legend = (): HTMLElement => {
  const ul = document.createElement('ul');
  ul.className = 'cq-legend';
  for (const f of FACTIONS) {
    const li = document.createElement('li');
    const c = document.createElement('canvas');
    const rows = FACTION_CRESTS[f];
    c.width = rows[0].length;
    c.height = rows.length;
    const g = c.getContext('2d')!;
    const col = FACTION_COLOURS[f];
    const colours: Record<string, string> = {
      k: '#0b0a0d',
      M: col.main,
      L: col.light,
      D: col.dark,
    };
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (colours[ch]) {
          g.fillStyle = colours[ch];
          g.fillRect(x, y, 1, 1);
        }
      }),
    );
    li.append(c, FACTION_NAMES[f]);
    li.style.color = col.light;
    ul.append(li);
  }
  return ul;
};

export const preview = (q: URLSearchParams) => {
  const state = q.get('state') ?? 'start';
  const page = document.createElement('section');
  page.className = 'cq-preview';
  page.innerHTML = `<h2>Conquest map</h2><nav>${Object.keys(SAMPLES)
    .map(
      s => `<a href="?conquest=map&state=${s}"${s == state ? ' aria-current="page"' : ''}>${s}</a>`,
    )
    .join('')}</nav><p class="cq-said" aria-live="polite"></p>`;
  page.append(legend());
  document.body.append(page);
  const said = page.querySelector('.cq-said')!;
  let c = (SAMPLES[state] ?? SAMPLES.start)();
  const map = createConquestMap(page, c, {
    onPick: id => {
      said.textContent = `Picked ${id}`;
      c = attack(c, id);
      map.update(c);
    },
  });
  if (state == 'replay') {
    const go = () => void map.replay(lastLog(c));
    go();
    page
      .querySelector('nav')!
      .insertAdjacentHTML('beforeend', '<button type="button">Replay again</button>');
    page.querySelector('nav button')!.addEventListener('click', go);
  }
};
