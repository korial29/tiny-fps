// Every game mode resolves to a name, the conquest's zone matches included: the title page's
// sync() and the conquest briefing crashed on a mode with no card ('zone').
import { describe, expect, it } from 'vitest';
import { MODES as ALL } from '../src/shared/mode';
import { askedMode, landingOn, modeName } from './modes';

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

  it('plays the landing on Landfall alone, every other mode wherever it is picked', () => {
    expect(landingOn('assault', 'landfall')).toBe('assault');
    expect(landingOn('assault', 'highline')).toBe('ctf');
    expect(landingOn('ctf', 'landfall')).toBe('ctf');
    expect(landingOn('zone', 'highline')).toBe('zone');
    expect(landingOn('bogus', 'landfall')).toBe('ctf');
  });

  it('plays the landing when Landfall is asked with no mode, the mode asked otherwise', () => {
    expect(askedMode(undefined, 'landfall')).toBe('assault');
    expect(askedMode(null, 'landfall')).toBe('assault');
    expect(askedMode('bogus', 'landfall')).toBe('assault');
    expect(askedMode('ctf', 'landfall')).toBe('ctf');
    expect(askedMode('assault', 'landfall')).toBe('assault');
    expect(askedMode('assault', 'highline')).toBe('ctf');
    expect(askedMode(undefined, 'highline')).toBe('ctf');
    expect(askedMode('survival', 'highline')).toBe('survival');
  });
});
