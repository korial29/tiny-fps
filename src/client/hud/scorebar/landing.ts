// The landing's score bar (assault/; the user, 2026-12-24: the bare "RED LANDS 4:46 SUMMIT LOCKED"
// read poorly): a panel per team with its part, attack or defend, round the clock and its caption,
// and under them the way to the hill, a chip per bunker then the summit's, each filled in the
// attackers' colour by its hold done. The chips wear the signs of the badges in the field
// (assault/objective/).
import { TEAM_NAME, TICK_HZ } from '../../../shared/constants/core';
import { HOLD, ROUNDS, TAKE } from '../../../shared/assault/data';
import type { AssaultState } from '../../../shared/types';
import { SUMMIT_SIGN } from '../../assault/objective/data';
import { teamColor } from '../../survival/look';
import { set } from '../dom';

/** A chip: its sign, its words, the share of its hold done (0 to 1), and how it stands. */
export type Step = { sign: string; text: string; share: number; state: '' | 'done' | 'shut' };

const step = (sign: string, name: string, ticks: number, whole: number): Step => {
  const share = Math.min(ticks / (whole * TICK_HZ), 1);
  return { sign, text: `${name} ${Math.floor(share * 100)}%`, share, state: '' };
};

/** The way to the hill: each bunker's share taken, then the summit, locked or the share of its hold. */
export const stepsOf = (a: AssaultState): Step[] => [
  ...a.bunkers.map(({ held, fallen }, k): Step => {
    const sign = `${k + 1}`;
    return fallen
      ? { sign, text: 'BUNKER TAKEN', share: 1, state: 'done' }
      : step(sign, 'BUNKER', held, TAKE);
  }),
  a.locked
    ? { sign: SUMMIT_SIGN, text: 'SUMMIT LOCKED', share: 0, state: 'shut' }
    : step(SUMMIT_SIGN, 'SUMMIT', a.summit, HOLD),
];

/** The clock's caption: the round of the match, or what the only one's time is for. */
export const captionOf = (a: AssaultState): string =>
  a.only ? 'TO TAKE THE HILL' : `ROUND ${a.round}/${ROUNDS}`;

/** The landing's panels in the bar's two spans, `time` between them, and its row of chips. */
export const createLanding = (bar: HTMLElement, teams: HTMLElement[], time: HTMLElement) => {
  const row = document.createElement('div');
  let parts: HTMLElement[] | undefined;
  return {
    /** Another mode writes the bar: the panels are built again on the next landing. */
    leave() {
      if (parts) {
        parts = undefined;
        row.remove();
      }
    },
    show(a: AssaultState) {
      if (!parts) {
        parts = teams.map((el, k) => {
          const [name, part] = [document.createElement('b'), document.createElement('data')];
          name.textContent = TEAM_NAME[k].toUpperCase();
          el.replaceChildren(name, part);
          el.className = '';
          return part;
        });
        bar.append(row);
      }
      parts.forEach((el, k) => set(el, k === a.attack ? 'ATTACK' : 'DEFEND'));
      time.dataset.cap = captionOf(a);
      row.style.setProperty('--a', teamColor(a.attack));
      row.style.setProperty('--d', teamColor(1 - a.attack));
      const steps = stepsOf(a);
      while (row.children.length > steps.length) {
        row.lastChild!.remove();
      }
      steps.forEach(({ sign, text, share, state }, k) => {
        let chip = row.children[k] as HTMLElement | undefined;
        if (!chip) {
          chip = document.createElement('div');
          chip.append(document.createElement('b'), document.createElement('span'));
          row.append(chip);
        }
        const [badge, words] = chip.children as unknown as HTMLElement[];
        set(badge, sign);
        set(words, text);
        chip.className = state;
        chip.style.setProperty('--p', `${Math.round(share * 100)}%`);
      });
    },
  };
};
