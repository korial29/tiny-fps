// The cinematics' pause menu (the user, 2026-12-16): Escape opens it over the scene, Resume or
// Escape again closes it, Quit to title leaves the conquest as saved (store.ts saves each change
// as it happens, so leaving the scenes loses nothing and is no defeat).

export interface Pause {
  readonly el: HTMLElement;
  readonly open: boolean;
  show(): void;
  hide(): void;
  /** Escape: opens it, or closes it when open. */
  toggle(): void;
  /** Whether it has Start over: in the opening film, which has no button of its own. */
  offer(again: boolean): void;
}

/** `toggled` hears the menu open and close (the music goes lower under it). */
export const createPause = (on: {
  quit(): void;
  /** Start over: the conquest from its first choice. */
  again?(): void;
  toggled?(open: boolean): void;
}): Pause => {
  const el = document.createElement('div');
  el.className = 'cine-pause';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Paused');
  el.innerHTML =
    `<div class="cine-pause-box"><h2>Paused</h2><p>Your conquest is saved as it stands.</p>` +
    `<button type="button" class="primary" data-resume>Resume</button>` +
    `<button type="button" data-again hidden>Start over</button>` +
    `<button type="button" data-quit>Quit to title</button></div>`;
  /** The element that had the focus before the menu: it gets it back. */
  let before: Element | null = null;
  const pause: Pause = {
    el,
    get open() {
      return !el.hidden;
    },
    show() {
      if (!el.hidden) {
        return;
      }
      before = document.activeElement;
      el.hidden = false;
      on.toggled?.(true);
      el.querySelector<HTMLButtonElement>('[data-resume]')!.focus();
    },
    hide() {
      if (el.hidden) {
        return;
      }
      el.hidden = true;
      on.toggled?.(false);
      if (before instanceof HTMLElement && before.isConnected) {
        before.focus();
      }
      before = null;
    },
    toggle: () => (pause.open ? pause.hide() : pause.show()),
    offer: again => void (el.querySelector<HTMLElement>('[data-again]')!.hidden = !again),
  };
  el.querySelector('[data-resume]')!.addEventListener('click', () => pause.hide());
  el.querySelector('[data-again]')!.addEventListener('click', () => {
    before = null;
    pause.hide();
    on.again?.();
  });
  el.querySelector('[data-quit]')!.addEventListener('click', () => {
    el.hidden = true;
    before = null;
    on.toggled?.(false);
    on.quit();
  });
  // A click on the dimmed scene around the box resumes too.
  el.addEventListener('click', e => e.target == el && pause.hide());
  return pause;
};
