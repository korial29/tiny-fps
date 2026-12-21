// @vitest-environment jsdom
// The tactics page lives inside the game's own page (conquest's offensive): its ids must not
// collide with demo/index.html's (#game, #bar…), whose styles it would otherwise take over
// (the user, 2026-12-21).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPage } from './page';

describe('the tactics page ids', () => {
  it('prefixes every id with rts- and shares none with the game page', () => {
    document.body.innerHTML = '<div id="bar"></div><div id="game"></div>';
    const host = document.createElement('div');
    document.body.append(host);
    const page = createPage(host);
    const ids = [...page.root.querySelectorAll('[id]')].map(e => e.id);
    expect(ids.length).toBeGreaterThan(8);
    for (const id of ids) {
      expect(id.startsWith('rts-')).toBe(true);
    }
    const html = readFileSync('demo/index.html', 'utf8');
    for (const id of ids) {
      expect(html).not.toContain(`id="${id}"`);
    }
    expect(html).toContain('id="bar"');
  });

  it('styles no bare id of the game page', () => {
    document.body.innerHTML = '';
    const page = createPage(document.body);
    const css = document.head.querySelector('style[data-rts-page]')!.textContent!;
    for (const id of ['bar', 'game', 'side', 'tip', 'score', 'tab', 'req', 'radar']) {
      expect(css).not.toMatch(new RegExp(`#${id}(?![\\w-])`));
    }
    page.remove();
  });
});
