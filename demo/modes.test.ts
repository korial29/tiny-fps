// Every game mode resolves to a name, the conquest's zone matches included: the title page's
// sync() and the conquest briefing crashed on a mode with no card ('zone').
import { describe, expect, it } from 'vitest';
import { MODES as ALL } from '../src/shared/mode';
import { modeName } from './modes';

describe('mode names', () => {
  it('names every game mode, and shows an unknown key as it is', () => {
    for (const m of ALL) {
      expect(modeName(m)).toMatch(/^[A-Z]/);
    }
    expect(modeName('zone')).toBe('King of the hill');
    expect(modeName('assassination')).toBe('Assassination');
    expect(modeName('escort')).toBe('Escort');
    expect(modeName('boss')).toBe('The Dictator');
    expect(modeName('assault')).toBe('The landing');
    expect(modeName('plain')).toBe('plain');
  });
});
