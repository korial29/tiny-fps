// The Tab button (the user, 2026-12-20: "un bouton clignotant pour dire au joueur qu'il peut changer
// de mode"): bottom centre, it names what Tab does, the tactics view's "FPS — <squad>" or the hero's
// "Tactics". It pulses (a CSS animation, page.ts) until the player has switched once, and again
// TAKEOVER_BLINK seconds after each takeover (takeover.ts); greyed with no fighter of his army up;
// hidden under the requisition screen. A click on it switches as Tab does (control.ts tabAt()); in
// the hero's eyes the lock keeps the mouse, so it is a hint there. tabState() is pure (tab.test.ts).
import { TAKEOVER_BLINK } from './data';

export interface TabState {
  hidden: boolean;
  label: string;
  blink: boolean;
  /** Greyed: Tab does nothing now. */
  off: boolean;
  /** In the hero's eyes: beside the game's face, which sits bottom centre (page.ts #rts-tab.aside). */
  aside: boolean;
}

export const tabState = (o: {
  /** The match is mounted and the requisition screen closed. */
  shown: boolean;
  /** The tactics view is on (else the hero's eyes). */
  tactics: boolean;
  /** The player has switched views once. */
  switched: boolean;
  status: 'up' | 'dying' | 'down' | 'none';
  /** Seconds since the last takeover, undefined for none. */
  sinceTakeover: number | undefined;
  /** The hero's squad's name. */
  squad: string;
}): TabState => {
  if (!o.shown) {
    return { hidden: true, label: '', blink: false, off: true, aside: false };
  }
  const aside = !o.tactics;
  if (o.status === 'none') {
    const label = 'No fighter left — reinforce (R)';
    return { hidden: false, label, blink: false, off: true, aside };
  }
  if (o.status !== 'up') {
    return { hidden: false, label: 'Hero down', blink: false, off: true, aside };
  }
  const fresh = o.sinceTakeover !== undefined && o.sinceTakeover < TAKEOVER_BLINK;
  const label = !o.tactics
    ? '[Tab] Tactics'
    : fresh
      ? `Hero down — [Tab] takes over ${o.squad}`
      : `[Tab] FPS — ${o.squad}`;
  return { hidden: false, label, blink: !o.switched || fresh, off: false, aside };
};

/** Draws `s` on the button, touching only what changed (a class put back restarts the pulse). */
export const drawTab = (el: HTMLElement, s: TabState): void => {
  el.hidden = s.hidden;
  if (el.textContent !== s.label) {
    el.textContent = s.label;
  }
  if (el.classList.contains('blink') !== s.blink) {
    el.classList.toggle('blink', s.blink);
  }
  for (const k of ['off', 'aside'] as const) {
    if (el.classList.contains(k) !== s[k]) {
      el.classList.toggle(k, s[k]);
    }
  }
};
