import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../../demo/index.html', import.meta.url), 'utf8');

describe('demo steps', () => {
  it('shows one section a step: the maps, then the settings', () => {
    const hidden = html.match(/(form\[data-step='\w+'\] [^{]*)\{\s*display: none/)?.[1];
    expect(hidden).toContain("form[data-step='map'] .panel");
    expect(hidden).toContain("form[data-step='setup'] #maps");
    expect(html).not.toContain('class="chosen"');
  });

  it('has no side column for the settings step', () => {
    const rules = html.match(/form\[data-step='setup'\][^{]*\{[^}]*\}/g) ?? [];
    expect(rules.some(rule => rule.includes('grid-template-columns'))).toBe(false);
  });
});
