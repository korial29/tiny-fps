// A cinematic scene of the conquest (the user, 2026-12-16): full screen, no menu. The frame on
// top holds the picture (or the map, or the choices), the band at the bottom the words, typed
// letter by letter with a blip (typewriter.ts, blip.ts), and the buttons in its corner. Click,
// Enter or Space shows the whole text at once; once it is out, they go on (`next`).
import { esc } from '../frame';
import { reducedMotion } from './picture';
import type { SceneId } from './scene';
import { createTypewriter } from './typewriter';
import type { Typewriter } from './typewriter';

export interface StageOptions {
  /** The scene's title, over the words. */
  caption: string;
  scene: SceneId;
  /** True while the pause menu is open: the text waits, the keys are the menu's. */
  held(): boolean;
  /** Plays the typewriter's blip. */
  blip(): void;
}

/** Where a voice reading the words asks the text to be. */
export interface Pace {
  /** At least this many characters are out. */
  to: number;
  /** Who brings the rest: the voice as it goes, or the typewriter at its own speed. */
  by: 'voice' | 'typist';
  /** The typewriter makes no sound. */
  silent?: boolean;
}

export interface Stage {
  readonly root: HTMLElement;
  /** True while the pause menu is open: the keys are the menu's. */
  held(): boolean;
  /** The upper part: the picture, the map or the choices. */
  readonly frame: HTMLElement;
  /** Over the words, under the caption: a scene's own lines (the briefing's facts, the map's counts). */
  readonly head: HTMLElement;
  /** The band's corner: the scene's buttons. */
  readonly actions: HTMLElement;
  /** Types these paragraphs in the band, in place of the last, at the `pace` of a voice if one reads them. */
  say(paragraphs: readonly string[], pace?: () => Pace): void;
  /** Hears the pause menu open (true) and close (false): a scene with a voice. */
  onHold?: (on: boolean) => void;
  /** Whether the words are all out. */
  readonly typed: boolean;
  /** What a press does once the words are out: the scene's way on, if it has one. */
  next?: () => void;
  /** Click, Enter or Space: the whole text first, then the way on. */
  press(): void;
  /** Runs `stop` when the scene goes. */
  own(stop: () => void): void;
  destroy(): void;
}

/** What a click or a key on it does itself: no press of the scene then. */
const ACTIVE = 'button, a, input, select, textarea, [role=radio], .cq-map';

export const createStage = (host: HTMLElement, o: StageOptions): Stage => {
  const root = document.createElement('div');
  root.className = 'cine';
  root.dataset.scene = o.scene;
  root.innerHTML =
    `<div class="cine-frame"></div><div class="cine-band"><div class="cine-text">` +
    `<h2 class="cine-caption">${esc(o.caption)}</h2><div class="cine-head"></div>` +
    `<div class="cine-lines" aria-hidden="true"></div><div class="cine-said" aria-live="polite"></div></div>` +
    `<div class="cine-actions"></div></div>`;
  host.append(root);
  const lines = root.querySelector<HTMLElement>('.cine-lines')!;
  const said = root.querySelector<HTMLElement>('.cine-said')!;
  const stops: (() => void)[] = [];
  let typing: Typewriter | undefined;
  let pace: (() => Pace) | undefined;
  let spans: { on: HTMLElement; off: HTMLElement; from: number; text: string }[] = [];
  let raf = 0;
  let last = 0;

  const draw = () => {
    const shown = typing?.shown ?? 0;
    for (const s of spans) {
      const n = Math.max(0, Math.min(s.text.length, shown - s.from));
      s.on.textContent = s.text.slice(0, n);
      s.off.textContent = s.text.slice(n);
    }
    root.classList.toggle('typed', stage.typed);
  };
  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (typing && !typing.done && !o.held()) {
      const p = pace?.();
      typing.to(p?.to ?? 0);
      if (p?.by != 'voice' && typing.tick(dt) > 0 && !p?.silent) {
        o.blip();
      }
      draw();
    }
    raf = typing && !typing.done ? requestAnimationFrame(loop) : 0;
  };

  const stage: Stage = {
    root,
    held: o.held,
    frame: root.querySelector<HTMLElement>('.cine-frame')!,
    head: root.querySelector<HTMLElement>('.cine-head')!,
    actions: root.querySelector<HTMLElement>('.cine-actions')!,
    get typed() {
      return !typing || typing.done;
    },
    say(paragraphs, voice) {
      pace = voice;
      // The words in full for a screen reader at once; the typed ones are only for the eyes.
      said.textContent = paragraphs.join(' ');
      let from = 0;
      spans = paragraphs.map(text => {
        const p = document.createElement('p');
        const on = document.createElement('span');
        const off = document.createElement('span');
        off.className = 'off';
        p.append(on, off);
        const s = { on, off, from, text };
        from += text.length + 1;
        return s;
      });
      lines.replaceChildren(...spans.map(s => s.on.parentElement!));
      typing = createTypewriter(paragraphs.join('\n'));
      if (reducedMotion()) {
        typing.skip();
      }
      draw();
      cancelAnimationFrame(raf);
      last = performance.now();
      raf = typing.done ? 0 : requestAnimationFrame(loop);
    },
    press() {
      if (typing && !typing.done) {
        typing.skip();
        draw();
      } else {
        stage.next?.();
      }
    },
    own: stop => void stops.push(stop),
    destroy() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey);
      stops.forEach(s => s());
      root.remove();
    },
  };

  root.addEventListener('click', e => {
    if (!o.held() && !(e.target as Element).closest(ACTIVE)) {
      stage.press();
    }
  });
  const onKey = (e: KeyboardEvent) => {
    if ((e.code != 'Enter' && e.code != 'Space' && e.code != 'NumpadEnter') || o.held()) {
      return;
    }
    const on = (e.target as Element | null)?.closest?.(ACTIVE);
    if (!stage.typed) {
      // The first press shows the text, whatever has the focus.
      e.preventDefault();
      stage.press();
    } else if (!on && stage.next) {
      e.preventDefault();
      stage.next();
    }
  };
  addEventListener('keydown', onKey);
  return stage;
};
