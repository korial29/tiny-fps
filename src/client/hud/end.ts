import { TEAM_NAME } from '../../shared/constants/core';
import { winnerOf } from '../../shared/protocol/text';
import { HUMANS } from '../../shared/survival';
import { teamColor } from '../survival/look';
import { table as ranked, verdict } from '../deathmatch/result';
import { insigniaImg } from '../profile/insignia';
import { set } from './dom';
import type { Hud, Summary } from './types';

/** The end screen of `screen` (its <section>): capture the flag's score or survival's wave, and each player's line. */
export const createEnd = (screen: HTMLElement): Hud['end'] => {
  const one = <T extends HTMLElement>(sel: string) => screen.querySelector<T>(sel)!;
  const end = one('section');
  const [title, score, next] = ['h6', 'strong', 'span'].map(t =>
    end.querySelector<HTMLElement>(t)!,
  );
  const table = end.querySelector('table')!;
  /** The own XP of the match under the table (profile/summary.ts). */
  let gained: HTMLElement | undefined;
  /** The summary whose XP was asked for. */
  let asked: Summary | undefined;
  /** A name cell: the player's insignia, then his name. */
  const named = (tr: HTMLTableRowElement, sum: Summary, p: { id: number; name: string }) =>
    tr
      .insertCell()
      .replaceChildren(
        ...(sum.ranks?.has(p.id) ? [insigniaImg(sum.ranks.get(p.id)!, 2, true)] : []),
        p.name,
      );
  /** The summary the end screen's table was built from. */
  let built: Summary | undefined;
  return (sum, left) => {
    end.toggleAttribute('hidden', !sum);
    if (!sum) {
      built = asked = undefined;
      gained?.remove();
      gained = undefined;
      return;
    }
    if (built !== sum && sum.top !== undefined) {
      // Deathmatch: the winner in his colour, or a draw, and everyone by frags in his own colour.
      built = sum;
      const v = verdict(sum.top, sum.players, teamColor);
      set(title, v.title);
      title.style.color = v.color;
      set(score, '');
      table.replaceChildren();
      table.insertAdjacentHTML('beforeend', '<tr><th>Player<th>Frags</tr>');
      for (const p of ranked(sum.players)) {
        const tr = table.insertRow();
        named(tr, sum, p);
        tr.insertCell().textContent = `${p.frags}`;
        tr.style.color = teamColor(p.team);
      }
    } else if (built !== sum && sum.lost !== undefined) {
      // Survival: held out or overrun, the wave they got to, and each one's kills; the caves (no wave): out of them.
      built = sum;
      set(title, sum.lost ? 'OVERRUN' : sum.wave === undefined ? 'OUT OF THE CAVES' : 'SURVIVED');
      title.style.color = sum.lost ? '#f44' : '#fff';
      set(score, sum.wave === undefined ? '' : `Wave ${sum.wave}`);
      const rows = sum.players
        .filter(p => p.team === HUMANS)
        .sort((x, y) => y.frags - x.frags || x.id - y.id);
      table.replaceChildren();
      table.insertAdjacentHTML('beforeend', '<tr><th>Player<th>Kills</tr>');
      for (const p of rows) {
        const tr = table.insertRow();
        named(tr, sum, p);
        tr.insertCell().textContent = `${p.frags}`;
      }
    } else if (built !== sum) {
      built = sum;
      const [r, b] = sum.score;
      const win = winnerOf(sum);
      set(title, win < 0 ? 'DRAW' : `${TEAM_NAME[win].toUpperCase()} WINS`);
      title.style.color = win < 0 ? '#fff' : teamColor(win);
      set(score, `${r} – ${b}`);
      // The most captures first, then frags, then returns.
      const rows = [...sum.players].sort(
        (x, y) => y.caps - x.caps || y.frags - x.frags || y.returns - x.returns || x.id - y.id,
      );
      table.replaceChildren();
      table.insertAdjacentHTML('beforeend', '<tr><th>Player<th>Captures<th>Frags<th>Returns</tr>');
      for (const p of rows) {
        const tr = table.insertRow();
        named(tr, sum, p);
        [p.caps, p.frags, p.returns].forEach(v => (tr.insertCell().textContent = `${v}`));
        tr.style.color = teamColor(p.team);
      }
    }
    if (sum.xp && asked !== sum) {
      // The own XP of the match, from its chunk (profile/summary.ts), which only this screen needs.
      asked = sum;
      const xp = sum.xp;
      void import('../profile/summary').then(({ xpSummaryEl }) => {
        if (built === sum) {
          gained?.remove();
          table.after((gained = xpSummaryEl(xp)));
        }
      });
    }
    set(next, `Next match in ${left}`);
  };
};
