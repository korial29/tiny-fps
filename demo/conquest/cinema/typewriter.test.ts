import { describe, expect, it } from 'vitest';
import { CPS, PAUSE, createTypewriter } from './typewriter';

describe('the typewriter', () => {
  it('shows CPS letters a second', () => {
    const t = createTypewriter('abcdefghij'.repeat(10));
    t.tick(0.5);
    expect(t.shown).toBe(Math.floor(CPS / 2));
    expect(t.done).toBe(false);
  });

  it('waits after punctuation', () => {
    const t = createTypewriter('Hi. There');
    t.tick(3 / CPS + 1e-6);
    expect(t.shown).toBe(3);
    // The pause after the full stop holds the space back.
    t.tick(PAUSE['.'] * 0.9);
    expect(t.shown).toBe(3);
    t.tick(PAUSE['.'] * 0.1 + 1 / CPS + 1e-6);
    expect(t.shown).toBe(4);
  });

  it('blips every other letter, never on spaces or punctuation', () => {
    const t = createTypewriter('ab, cd! ... éf');
    let blips = 0;
    for (let i = 0; i < 1000 && !t.done; i++) {
      blips += t.tick(1 / 60);
    }
    // Six letters (é counts): a blip on the 1st, 3rd and 5th.
    expect(blips).toBe(3);
    expect(createTypewriter(' ,.!?—').tick(10)).toBe(0);
  });

  it('shows the whole text on skip, at once and silently', () => {
    const t = createTypewriter('A long line of text.');
    t.tick(0.05);
    t.skip();
    expect(t.done).toBe(true);
    expect(t.shown).toBe(t.text.length);
    expect(t.tick(1)).toBe(0);
  });
});
