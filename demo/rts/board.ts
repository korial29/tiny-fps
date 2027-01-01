// The tactics page's own score bar and end screen (2026-12-19), in place of capture the flag's
// (hidden by hud.ts): the points each side holds, the seconds counted toward WIN_HOLD and the
// fighters up; at the end, the verdict, why, and each side's totals. Plain DOM over
// the game, outside its shadow root; the pause menu stays the game's.
import { END_SCREEN } from '../../src/shared/constants/core';
import { FORWARD_DELAY, GENERATOR_CUT, RADAR_R, WIN_HOLD } from '../../src/shared/tactics/data';
import type { Result } from '../../src/shared/tactics/result';

const COLOURS = ['#ff3d4f', '#2f80ff'];
const NEUTRAL = '#d9d4c7';
const SIDE = ['Red', 'Blue'];
/**
 * Each point's building and the bonus it lends its holder (reinforce.ts ROLES), A to C: the two
 * flanks the same (the user's identical flanks, 2026-12-21, data.ts RADAR_R).
 */
const FLANK = `new squads land here with Shift+click, ${FORWARD_DELAY} s later than at home; radar shows enemies within ${RADAR_R} m`;
const CUT = Math.round(100 * GENERATOR_CUT);
const BONUS_TAGS = [
  ['drop', `radio relay: ${FLANK}`],
  [`-${CUT}%`, `generator: new squads ${CUT} % cheaper`],
  ['drop', `landing pad: ${FLANK}`],
];
const WHY = {
  points: 'held the majority of the points',
  wipe: 'wiped out the enemy',
  time: 'had held the longer when the clock ran out',
};

export interface Score {
  /** Each point's owner (-1 none). */
  owners: readonly number[];
  /** Each side's seconds held, and the goal. */
  held: readonly number[];
  goal: number;
  /** Each side's fighters up, and how many it had. */
  up: readonly number[];
  of: readonly number[];
  /** Each side's reinforcement points (NaN: not known, the enemy's over a server), and what it earns a second (reinforce.ts). */
  bank: readonly number[];
  income: readonly number[];
}

/** The score bar: red's count and fighters, the points' pips, blue's. */
export const scoreBar = (el: HTMLElement, s: Score | undefined) => {
  el.hidden = !s;
  if (!s) {
    return;
  }
  const side = (t: number) =>
    `<span class="side" style="color:${COLOURS[t]}"><b>${Math.floor(s.held[t])}</b>/${s.goal} s` +
    `<small>${s.up[t]}/${s.of[t]} up</small>` +
    `<small class="pts">${Number.isFinite(s.bank[t]) ? `${Math.floor(s.bank[t])} pts ` : ''}+${s.income[t]}/s</small></span>`;
  // Each point's pip in its holder's colour, its building's bonus under it, lit for the holder.
  const pips = s.owners
    .map(
      (o, k) =>
        `<span class="pip" title="${BONUS_TAGS[k]?.[1] ?? ''}">` +
        `<i style="background:${o >= 0 ? COLOURS[o] : '#3a3d48'};color:${o >= 0 ? '#fff' : NEUTRAL}">${'ABC'[k]}</i>` +
        `<em style="color:${o >= 0 ? COLOURS[o] : '#6b6e78'}">${BONUS_TAGS[k]?.[0] ?? ''}</em></span>`,
    )
    .join('');
  el.innerHTML = `${side(0)}<span class="pips">${pips}</span>${side(1)}`;
};

/**
 * The end screen while `r` is given: shown at `since` (ms, performance.now()), for END_SCREEN
 * seconds. One line a side, its points (`held`, the score bar's seconds) and its kills in all, never
 * one a squad: a long match's list ran off the screen (the user, 2027-01-01). `next` says what
 * follows (a page that mounts the tactics, the conquest's map).
 */
export const endScreen = (
  el: HTMLElement,
  r: Result | undefined,
  team: number,
  since: number,
  held: readonly number[],
  next = 'Next match in',
) => {
  el.hidden = !r;
  if (!r) {
    return;
  }
  const verdict = r.winner < 0 ? 'DRAW' : r.winner === team ? 'VICTORY' : 'DEFEAT';
  const why =
    r.winner >= 0
      ? `${SIDE[r.winner]} ${WHY[r.reason]}.`
      : r.reason === 'wipe'
        ? 'Both sides were wiped out.'
        : 'Nobody held the points longer.';
  const m = Math.floor(r.seconds / 60);
  const sec = `${Math.floor(r.seconds % 60)}`.padStart(2, '0');
  const rows = [team, 1 - team].map(t => {
    const kills = r.squads
      .filter(q => q.team === t)
      .reduce((sum, q) => sum + q.kills, r.vehicles?.[t].kills ?? 0);
    return (
      `<tr style="color:${COLOURS[t]}"><td>${SIDE[t]}</td>` +
      `<td>${Math.floor(held[t])}/${WIN_HOLD}</td><td>${kills}</td></tr>`
    );
  });
  const left = Math.max(0, Math.ceil(END_SCREEN - (performance.now() - since) / 1000));
  el.innerHTML =
    `<h1 style="color:${r.winner < 0 ? NEUTRAL : COLOURS[r.winner]}">${verdict}</h1>` +
    `<p>${why} Match ${m}:${sec}.</p>` +
    `<table><tr><th></th><th>Points</th><th>Kills</th></tr>${rows.join('')}</table>` +
    `<p class="next">${next} ${left}</p>`;
};
