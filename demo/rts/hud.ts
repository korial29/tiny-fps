// The tactics view's HUD: the game's own (hud/create.ts) shows only its score bar and clock while
// the overview is on. What follows the hero's eyes is hidden: the crosshair, the face, the pips and
// the ammo, the kill feed, the banners, the radio's screen, the visor's frame, the markers toward
// the flags (their distances are the hero's) and the name tags (a pile from up there); the pause
// menu (aside) stays. A rule in the HUD's shadow root, switched by a class on its screen, so the
// game's code stays as it is. The game's score bar (nav: flags at base, captures, the clock) and its
// end screen (section: captures, frags, returns) are capture the flag's: hidden in both views, the
// page draws its own (board.ts).
const RULE =
  `.rts-tactics > :not(nav, canvas, aside, section) { display: none !important; }` +
  ` nav, section { display: none !important; }`;

/** The game's screen: the first element of the shadow root tinyFps() mounts in `box`. */
const screenOf = (box: HTMLElement) => {
  for (const el of [box, ...box.querySelectorAll('*')]) {
    if (el.shadowRoot?.querySelector('canvas')) {
      return el.shadowRoot.querySelector('canvas')!.parentElement ?? undefined;
    }
  }
  return undefined;
};

/** Hides the hero's HUD while `on`; a no-op until the game's screen exists. */
export const tacticalHud = (box: HTMLElement, on: boolean) => {
  const screen = screenOf(box);
  const root = screen?.getRootNode() as ShadowRoot | undefined;
  if (!screen || !root) {
    return;
  }
  if (!root.querySelector('style[data-rts]')) {
    const style = document.createElement('style');
    style.dataset.rts = '';
    style.textContent = RULE;
    root.append(style);
  }
  screen.classList.toggle('rts-tactics', on);
};
