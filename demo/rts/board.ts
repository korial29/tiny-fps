// The tactics page's own score bar and end screen (2026-12-19), in place of capture the flag's
// (hidden by hud.ts): the points each side holds, the seconds counted toward WIN_HOLD and the
// fighters up. Plain DOM over
// the game, outside its shadow root; the pause menu stays the game's.

const COLOURS = ['#ff3d4f', '#2f80ff'];
const NEUTRAL = '#d9d4c7';

export interface Score {
  /** Each point's owner (-1 none). */
  owners: readonly number[];
  /** Each side's seconds held, and the goal. */
  held: readonly number[];
  goal: number;
  /** Each side's fighters up, and how many it had. */
  up: readonly number[];
  of: number;
}

/** The score bar: red's count and fighters, the points' pips, blue's. */
export const scoreBar = (el: HTMLElement, s: Score | undefined) => {
  el.hidden = !s;
  if (!s) {
    return;
  }
  const side = (t: number) =>
    `<span class="side" style="color:${COLOURS[t]}"><b>${Math.floor(s.held[t])}</b>/${s.goal} s` +
    `<small>${s.up[t]}/${s.of} up</small></span>`;
  const pips = s.owners
    .map(
      (o, k) =>
        `<i style="background:${o >= 0 ? COLOURS[o] : '#3a3d48'};color:${o >= 0 ? '#fff' : NEUTRAL}">${'ABC'[k]}</i>`,
    )
    .join('');
  el.innerHTML = `${side(0)}<span class="pips">${pips}</span>${side(1)}`;
};
