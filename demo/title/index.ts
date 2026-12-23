// The opening screen (the user, 2026-12-21): the key art, the logo and "press any key", over the title
// page's first step. Its markup is in index.html, so that the menu never flashes before it.
import { paint } from '../art';
import type { ModePicture } from '../mode-art';
import { embers } from './embers';

/** The pictures' size (scripts/art/title.py). */
const [W, H] = [480, 270];

/** Draws a picture of the title on its canvas, which then fades in (title.css). */
const draw = (canvas: HTMLCanvasElement, picture: ModePicture) => {
  canvas.width = W;
  canvas.height = H;
  paint(canvas.getContext('2d')!, picture, W, H);
  canvas.classList.add('drawn');
};

/** The links that open past the first step or start a game: no opening screen in their way. */
const SKIP = ['name', 'game', 'mode', 'conquest'];
/** Keys that are no answer to "press any key": held with another one, or moving the focus. */
const QUIET = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'Tab'];
/** The fade out (ms), title.css's. */
const FADE = 350;

export const skips = (q: URLSearchParams): boolean => SKIP.some(k => q.has(k));

/** Whether a key press opens the menu: not a modifier, nor a browser shortcut (Cmd+R). */
export const opens = (e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): boolean =>
  !e.ctrlKey && !e.metaKey && !e.altKey && !QUIET.includes(e.key) && !/^F\d+$/.test(e.key);

/** The key art's scenery alone, dimmed behind every menu (the user, 2026-12-21): title.css sets how much. */
export const backdrop = (el: HTMLElement) => {
  const [picture, rain] = el.querySelectorAll('canvas');
  void import('./backdrop').then(({ BACKDROP }) => draw(picture, BACKDROP));
  const fire = embers(rain);
  fire.on(true);
  return {
    /** Shows it (true), or hides it and stops its embers (false) while a game plays. */
    on(show: boolean) {
      el.hidden = !show;
      fire.on(show);
    },
  };
};

/** Shows the screen until a key or a click, then gives the focus to `next`; removes it at once on a link that skips it. */
export const opening = (el: HTMLElement, q: URLSearchParams, next: HTMLElement) => {
  if (skips(q)) {
    el.remove();
    return;
  }
  // The menu under it takes no focus nor click meanwhile.
  const under = [...el.parentElement!.children].filter(c => c != el) as HTMLElement[];
  under.forEach(c => (c.inert = true));
  document.body.style.overflow = 'hidden';
  el.focus();
  // The picture is a chunk of its own: the logo shows before it.
  void import('./art').then(({ TITLE }) => draw(el.querySelector('canvas')!, TITLE));
  const fire = embers(el.querySelector<HTMLCanvasElement>('.embers')!);
  fire.on(true);
  const close = () => {
    removeEventListener('keydown', key);
    el.removeEventListener('click', close);
    under.forEach(c => (c.inert = false));
    document.body.style.overflow = '';
    el.classList.add('gone');
    next.focus({ preventScroll: true });
    setTimeout(() => {
      fire.on(false);
      el.remove();
    }, FADE);
  };
  const key = (e: KeyboardEvent) => {
    if (opens(e)) {
      // The press is the screen's: it neither scrolls the menu nor clicks what takes the focus.
      e.preventDefault();
      close();
    }
  };
  addEventListener('keydown', key);
  el.addEventListener('click', close);
};
