// The demo's bar ("Playing locally", Leave) beside the game's HUD: on the Dictator's first
// screenshot (2026-12-19) it was drawn over FRAGS 0, top left, and in play over "Players: n".
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { HUD_CSS } from '../src/client/hud/css';
import { SHELL } from '../src/client/play/shell';

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'index.html'), 'utf8');
/** The pixels of `prop` in the first rule of `css` whose selector is exactly `sel`. */
const px = (css: string, sel: string, prop: string): number => {
  const at = css.search(new RegExp(`(^|[}\\s])${sel.replace(/[.#]/g, '\\$&')}\\s*\\{`));
  expect(at, sel).toBeGreaterThanOrEqual(0);
  const body = css.slice(at, css.indexOf('}', at + 1));
  const m = body.match(new RegExp(`(^|[{;\\s])${prop}\\s*:\\s*(\\d+)px`));
  expect(m, `${sel} ${prop}`).not.toBeNull();
  return +m![2];
};
/** Room for the frags (FRAGS and up to three digits at 24px) and for one line of the count. */
const [FRAGS_W, COUNT_H] = [118, 17];

describe("the demo's bar beside the HUD", () => {
  it('stands right of the frags over the paused match', () => {
    expect(px(HUD_CSS, 'h1', 'top')).toBe(px(html, '#bar', 'top'));
    expect(px(html, '#bar', 'left')).toBeGreaterThanOrEqual(px(HUD_CSS, 'h1', 'left') + FRAGS_W);
  });
  it('stands over the player count in play', () => {
    expect(px(html, '#bar.play', 'bottom')).toBeGreaterThanOrEqual(
      px(SHELL, 'p', 'bottom') + COUNT_H,
    );
  });
});
