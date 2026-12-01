import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../../demo/index.html', import.meta.url), 'utf8');

describe('demo settings step', () => {
  it('names the settings under the mode and the map, right before the panel', () => {
    expect(html).toMatch(
      /<h3 class="sub setup-sub">Game settings<\/h3>\s*<section class="panel" aria-label="Game settings">/,
    );
  });

  it('has no side column for the settings step', () => {
    const rules = html.match(/form\[data-step='2'\][^{]*\{[^}]*\}/g) ?? [];
    expect(rules.some((rule) => rule.includes('grid-template-columns'))).toBe(false);
  });
});
