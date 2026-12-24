// The score bar at the top of the match: in capture the flag a panel per team (its name, a pip per
// capture up to the limit, the score) round the clock, and under each the state of that team's flag;
// in survival the wave and the clock; in deathmatch the clock, the chips being deathmatch/board.ts's;
// in king of the hill the same panels, each with a bar filling toward ZONE_SCORE seconds held, and
// under them who holds the zone; in assassination the officer's downs toward the limit on red's
// side, and the clock that blue holds out against; in escort the VIP's progress on red's side and
// his downs on blue's; against the Dictator the clock alone, his own bar under it (hud/boss/); in the
// landing its round and the team landing, the summit's lock or hold, and each bunker's state, in text.
import { TEAM_NAME, TICK_HZ } from '../../../shared/constants/core';
import { HOLD as SUMMIT_HOLD, TAKE } from '../../../shared/assault/data';
import { FLAG } from '../../../shared/types';
import type { AssaultState } from '../../../shared/types';
import { HOLD } from '../../../shared/zone/data';
import { downsLine, vipLine } from '../../vip/state';
import {
  isAssassinationLook,
  isBossLook,
  isEscortLook,
  isFfa,
  isNeutral,
  scoreLimitOf,
  teamColor,
  waveOf,
} from '../../survival/look';
import { set } from '../dom';
import { clock } from '../format';
import type { Hud } from '../types';
import { LATE } from './data';

type Match = Parameters<Hud['match']>[0];

/** A team panel's pieces: the name, the pips (--n of the limit lit) and the score. */
const panel = (el: HTMLElement, team: number) => {
  const name = document.createElement('b');
  name.textContent = TEAM_NAME[team].toUpperCase();
  const [pips, score] = [document.createElement('code'), document.createElement('data')];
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

/** Assassination's downs of the officer of the limit, "1/2". */
const downsOf = (downs: number, limit: number): string => `${Math.min(downs, limit)}/${limit}`;

/** Assassination's line on red's side: the officer's downs of the limit. */
export const officerLine = (downs: number, limit: number): string =>
  `OFFICER ${downsOf(downs, limit)}`;

/** The kill feed's and the banner's line when the officer goes down. */
export const officerDown = (downs: number, limit: number): string =>
  `Officer down (${downsOf(downs, limit)})`;

/** A share of `whole` ticks as whole percents, 100 at most. */
const percent = (ticks: number, whole: number): number =>
  Math.min(100, Math.floor((ticks * 100) / whole));

/**
 * The landing's lines (assault/): the round (none told when it is the only one) and the team landing, the summit locked or the share of
 * its hold, and each bunker's share taken or FALLEN.
 */
export const assaultLines = (
  a: AssaultState,
): { round: string; summit: string; bunkers: string[] } => ({
  round: `${a.only ? '' : `ROUND ${a.round} · `}${TEAM_NAME[a.attack].toUpperCase()} LANDS`,
  summit: a.locked ? 'SUMMIT LOCKED' : `SUMMIT ${percent(a.summit, SUMMIT_HOLD * TICK_HZ)}%`,
  bunkers: a.bunkers.map((b, k) =>
    b.fallen ? `BUNKER ${k + 1} FALLEN` : `BUNKER ${k + 1} ${percent(b.held, TAKE * TICK_HZ)}%`,
  ),
});

/** The score bar in `bar` (the HUD's nav: two spans round a time, then two smalls). */
export const createScorebar = (bar: HTMLElement) => {
  const [red, time, blue] = [...bar.querySelectorAll<HTMLElement>('span, time')];
  const smalls = [...bar.querySelectorAll<HTMLElement>('small')];
  const teams = [red, blue];
  let panels: ReturnType<typeof panel>[] | undefined;
  let shown = 0;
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
      const hunt = isAssassinationLook();
      const escort = isEscortLook();
      const boss = isBossLook();
      const landing = m.assault;
      const ctf = !isFfa() && !isNeutral() && !hunt && !escort && !boss && !landing;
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
      if (hunt) {
        // Assassination: red's downs of the officer; blue has no score, only the clock.
        set(red, officerLine(m.score[0], scoreLimitOf()));
        set(blue, '');
        smalls.forEach(el => set(el, ''));
        return;
      }
      if (boss) {
        // The Dictator's fight: the clock alone; his bar under it tells the rest (hud/boss/).
        set(red, '');
        set(blue, '');
        smalls.forEach(el => set(el, ''));
        return;
      }
      if (landing) {
        // The landing: the round and the summit round the round's clock, a bunker under each side.
        const lines = assaultLines(landing);
        set(red, lines.round);
        set(blue, lines.summit);
        smalls.forEach((el, k) => {
          set(el, k ? lines.bunkers.slice(1).join(' · ') : (lines.bunkers[0] ?? ''));
          el.className = landing.bunkers[k]?.fallen ? 'tk' : '';
        });
        return;
      }
      if (escort) {
        // Escort: red's VIP progress along his route, blue's downs of him, round the clock.
        set(red, vipLine(m.score[0]));
        set(blue, downsLine(m.score[1], scoreLimitOf()));
        smalls.forEach(el => set(el, ''));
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
      const limit = scoreLimitOf();
      if (limit !== shown) {
        // The room's limit (the roster's): the pips' count and the clock's caption.
        shown = limit;
        bar.style.setProperty('--l', `${limit}`);
        time.dataset.to = `${limit}`;
      }
      const lead = Math.sign(m.score[0] - m.score[1]);
      panels.forEach(({ pips, score }, k) => {
        set(score, `${m.score[k]}`);
        pips.style.setProperty('--n', `${Math.min(m.score[k], limit)}`);
        teams[k].classList.toggle('lead', lead === (k ? -1 : 1));
      });
      if (m.zone !== undefined) {
        const zone = m.zone;
        panels.forEach(({ pips }, k) =>
          pips.style.setProperty('--f', `${Math.min(m.score[k] / limit, 1)}`),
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
