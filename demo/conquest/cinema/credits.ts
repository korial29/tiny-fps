// The end credits (the user, 2026-12-19): after the Dictator's fall, a slow scroll of text over a
// dark sky where stars twinkle and embers drift up, to the palace's theme. The scroll stops with its
// last line, the thanks, in the middle of the frame, holds it HOLD seconds, then goes on by itself
// (`end`: back to the title page). A click, Skip or a key skips them.
import { esc } from '../frame';
import type { CreditLine } from '../story';
import { reducedMotion } from './picture';
import type { Stage } from './stage';

/** Seconds a line of the roll takes to cross, about: the scroll's length follows the text's. */
export const ROLL = { perLine: 2.2, min: 30 } as const;
/** Seconds the last line holds in the middle of the frame before the title page. */
export const HOLD = 4;
/** The sky's stars, still but twinkling, and the embers drifting up (a share of the height a second). */
export const SKY = { stars: 90, embers: 36, rise: 0.05, fps: 24 } as const;

/** The scroll's length in seconds for `lines`. */
export const rollTime = (lines: readonly CreditLine[]): number =>
  Math.max(ROLL.min, Math.round(lines.length * ROLL.perLine));

/** The roll's markup: the game's name and the thanks in large type, the headings, the lines. */
export const rollHtml = (lines: readonly CreditLine[]): string =>
  lines
    .map(([kind, text]) =>
      kind == 'title'
        ? `<h1>${esc(text)}</h1>`
        : kind == 'head'
          ? `<h4>${esc(text)}</h4>`
          : `<p>${esc(text)}</p>`,
    )
    .join('');

/** A small seeded generator: the same sky at each showing. */
const lcg = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

/** Draws the sky into `canvas` until the returned stop: stars twinkling, embers rising. */
const sky = (canvas: HTMLCanvasElement): (() => void) => {
  const g = canvas.getContext('2d');
  if (!g) {
    return () => {};
  }
  const r = lcg(7);
  const stars = Array.from({ length: SKY.stars }, () => ({ x: r(), y: r(), s: r(), p: r() * 6.3 }));
  const embers = Array.from({ length: SKY.embers }, () => ({
    x: r(),
    y: r(),
    s: r(),
    p: r() * 6.3,
  }));
  let raf = 0;
  let last = 0;
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    if (now - last < 1000 / SKY.fps) {
      return;
    }
    last = now;
    // Resized only when the frame is: a new size reallocates the canvas.
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (canvas.width != w || canvas.height != h) {
      canvas.width = w;
      canvas.height = h;
    }
    const t = now / 1000;
    g.clearRect(0, 0, w, h);
    for (const s of stars) {
      g.fillStyle = `rgba(220, 225, 255, ${0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * (0.6 + s.s) + s.p))})`;
      const size = s.s > 0.85 ? 2 : 1;
      g.fillRect(Math.round(s.x * w), Math.round(s.y * h), size, size);
    }
    for (const e of embers) {
      const y = (((e.y - t * SKY.rise * (0.5 + e.s)) % 1) + 1) % 1;
      const x = e.x + 0.01 * Math.sin(t * 0.8 + e.p);
      g.fillStyle = `rgba(255, ${140 + Math.round(80 * e.s)}, 60, ${0.15 + 0.5 * y})`;
      g.fillRect(Math.round(x * w), Math.round(y * h), 2, 2);
    }
  };
  raf = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(raf);
};

/** The credits in the stage's frame, `lines` scrolling up once; `end` when they are over or skipped. */
export const creditsScreen = (
  stage: Stage,
  lines: readonly CreditLine[],
  end: () => void,
  held: () => boolean = () => false,
) => {
  let gone = false;
  const done = () => {
    if (!gone) {
      gone = true;
      end();
    }
  };
  const still = reducedMotion();
  stage.frame.innerHTML =
    `<div class="credits${still ? ' still' : ''}" style="--roll:${rollTime(lines)}s">` +
    `<canvas class="sky" aria-hidden="true"></canvas>` +
    `<div class="roll">${rollHtml(lines)}</div></div>`;
  if (!still) {
    stage.own(sky(stage.frame.querySelector<HTMLCanvasElement>('.sky')!));
  }
  let hold: ReturnType<typeof setTimeout> | undefined;
  stage.frame
    .querySelector('.roll')!
    .addEventListener('animationend', () => (hold = setTimeout(done, HOLD * 1000)));
  stage.own(() => clearTimeout(hold));
  stage.actions.innerHTML = `<button type="button" class="primary" data-go>Skip</button>`;
  stage.actions.querySelector('[data-go]')!.addEventListener('click', done);
  // A click anywhere (the stage's own press), Enter or Space, and any other key but Escape (the pause menu's).
  stage.next = done;
  const onKey = (e: KeyboardEvent) => {
    if (e.code != 'Escape' && e.code != 'Enter' && e.code != 'Space' && !held()) {
      done();
    }
  };
  addEventListener('keydown', onKey);
  stage.own(() => removeEventListener('keydown', onKey));
};
