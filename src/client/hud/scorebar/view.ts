// The score bar at the top of the match: in capture the flag a panel per team (its name, a pip per
// capture up to the limit, the score) round the clock, and under each the state of that team's flag;
// in survival the wave and the clock; in deathmatch the clock, the chips being deathmatch/board.ts's;
// in king of the hill the same panels, each with a bar filling toward ZONE_SCORE seconds held, and
// under them who holds the zone.
import { RULES, TEAM_NAME } from '../../../shared/constants/core';
import { FLAG } from '../../../shared/types';
import { HOLD, ZONE_SCORE } from '../../../shared/zone/data';
import { isFfa, isNeutral, teamColor, waveOf } from '../../survival/look';
import { set } from '../dom';
import { clock } from '../format';
import type { Hud } from '../types';
import { LATE } from './data';

type Match = Parameters<Hud['match']>[0];

/** A team panel's pieces: the name, the pips (--n of RULES.scoreLimit lit) and the score. */
const panel = (el: HTMLElement, team: number) => {
  const name = document.createElement('b');
  name.textContent = TEAM_NAME[team].toUpperCase();
  const [pips, score] = [document.createElement('code'), document.createElement('data')];
  pips.style.setProperty('--l', `${RULES.scoreLimit}`);
  el.replaceChildren(name, pips, score);
  el.className = '';
  return { pips, score };
};

/** What a flag line says: at base, taken by its carrier, or dropped with the seconds before it goes home. */
export const flagLine = (f: Match['flags'][number], who: (id: number) => string): string =>
  f.state === FLAG.CARRIED
    ? `TAKEN · ${who(f.by).toUpperCase()}`
    : f.state === FLAG.DROPPED
      ? `DROPPED · ${f.left}s`
      : 'AT BASE';

/** What the line under a team's panel says in king of the hill, and its class: holding, contested or nothing. */
export const zoneLine = (holder: number, team: number): [text: string, cls: string] =>
  holder === team ? ['HOLDING', 'tk'] : holder === HOLD.CONTESTED ? ['CONTESTED', 'dr'] : ['', ''];

/** The score bar in `bar` (the HUD's nav: two spans round a time, then two smalls). */
export const createScorebar = (bar: HTMLElement) => {
  const [red, time, blue] = [...bar.querySelectorAll<HTMLElement>('span, time')];
  const smalls = [...bar.querySelectorAll<HTMLElement>('small')];
  const teams = [red, blue];
  let panels: ReturnType<typeof panel>[] | undefined;
  // The panels' names and pips take the colour; the flag lines only their pennant and, taken, their fill.
  teams.forEach((el, k) => (el.style.color = teamColor(k)));
  [...teams, ...smalls].forEach((el, i) => el.style.setProperty('--c', teamColor(i % 2)));
  const clockOf = (m: Match) => {
    set(time, m.over ? 'END' : clock(m.clock));
    time.classList.toggle('late', !m.over && m.clock <= LATE);
  };
  return {
    red,
    blue,
    match(m: Match, who: (id: number) => string) {
      bar.toggleAttribute('hidden', false);
      // Deathmatch's score is two players' chips (deathmatch/board.ts), styled under nav.dm.
      bar.classList.toggle('dm', isFfa());
      const ctf = !isFfa() && !isNeutral();
      bar.classList.toggle('ct', ctf);
      bar.classList.toggle('zn', m.zone !== undefined);
      clockOf(m);
      if (!ctf) {
        // The other modes write the spans as text: the panels are built again on the next capture match.
        panels = undefined;
      }
      if (isFfa()) {
        // Deathmatch: ranking() writes the frags in place of the score; there is no flag.
        return;
      }
      if (isNeutral()) {
        // Survival: no team score and no flag, only the clock to hold out against.
        set(red, waveOf() ? `WAVE ${waveOf()}` : 'HOLD OUT');
        set(blue, '');
        smalls.forEach(el => set(el, ''));
        return;
      }
      panels ??= teams.map(panel);
      const lead = Math.sign(m.score[0] - m.score[1]);
      panels.forEach(({ pips, score }, k) => {
        set(score, `${m.score[k]}`);
        pips.style.setProperty('--n', `${Math.min(m.score[k], RULES.scoreLimit)}`);
        teams[k].classList.toggle('lead', lead === (k ? -1 : 1));
      });
      if (m.zone !== undefined) {
        const zone = m.zone;
        panels.forEach(({ pips }, k) =>
          pips.style.setProperty('--f', `${Math.min(m.score[k] / ZONE_SCORE, 1)}`),
        );
        smalls.forEach((el, k) => {
          const [text, cls] = zoneLine(zone, k);
          set(el, text);
          el.className = cls;
        });
        return;
      }
      m.flags.forEach((f, k) => {
        const el = smalls[k];
        set(el, flagLine(f, who));
        el.className = f.state === FLAG.CARRIED ? 'tk' : f.state === FLAG.DROPPED ? 'dr' : '';
      });
    },
  };
};
