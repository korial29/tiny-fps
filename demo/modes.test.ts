// Every game mode resolves to a name, the conquest's zone matches included: the title page's
// sync() and the conquest briefing crashed on a mode with no card ('zone').
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MODES as ALL } from '../src/shared/mode';
import * as shared from '../src/shared/mode';
import { MAPS } from '../src/shared/maps';
import { REVOLT_ARENA } from '../src/shared/revolt/arena';
import { REVOLT_CTF } from '../src/shared/revolt/ctf';
import { MAP_KEYS } from '../src/client/catalog';
import { BEACHHEAD } from '../src/shared/beachhead/level';
import { TACTICS_MAPS } from '../src/shared/tactics/maps';
import { MODES, askedMode, cardDef, landingOn, mapName, modeName, offersMap } from './modes';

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
    expect(modeName('tactics')).toBe('Tactics');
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

describe('the map step', () => {
  it('offers Landfall alone for the landing, every map for the other modes', () => {
    const maps = ['highline', 'tranquility', 'landfall', 'seraphfall'];
    for (const m of MODES) {
      expect(maps.filter(map => offersMap(m.key, map))).toEqual(
        m.key == 'assault' ? ['landfall'] : maps,
      );
    }
    expect([...TACTICS_MAPS]).toEqual(maps);
  });

  it('offers the insurgent city for deathmatch, survival and capture the flag alone, and plays one of them there', () => {
    const offered = ALL.filter(mode => offersMap(mode, 'revolt'));
    expect([...offered].sort()).toEqual(['ctf', 'deathmatch', 'survival']);
    for (const mode of ALL) {
      expect(landingOn(mode, 'revolt')).toBe(offered.includes(mode) ? mode : 'deathmatch');
      expect(cardDef(mode, 'revolt').name).toBe(mapName('revolt'));
    }
    expect(askedMode(undefined, 'revolt')).toBe('deathmatch');
    // The card's words are the map's own, which the menus do without (revolt/card.ts).
    for (const [mode, { name, tag, lore }] of [
      ['survival', REVOLT_ARENA],
      ['deathmatch', REVOLT_ARENA],
      ['ctf', REVOLT_CTF],
    ] as const) {
      expect(cardDef(mode, 'revolt')).toMatchObject({ name, tag, lore });
    }
  });

  it('has a card for every map of the menus', () => {
    const html = readFileSync('demo/index.html', 'utf8');
    const cards = [...html.matchAll(/name="map" value="(\w+)"/g)].map(m => m[1]);
    expect(cards).toEqual(MAP_KEYS);
  });
});

describe('the map cards', () => {
  it('tells the beachhead on Landfall for the landing alone, back to Landfall after it', () => {
    for (const mode of ['ctf', 'assault', 'ctf', 'survival', 'deathmatch', 'assault', 'tactics']) {
      expect(cardDef(mode, 'landfall')).toBe(mode == 'assault' ? BEACHHEAD : MAPS.landfall);
    }
    expect(cardDef('survival', 'tranquility')).toBe(MAPS.tranquility);
  });
});

describe('tactics on the title page', () => {
  it('has a card of its own', () => {
    const card = MODES.find(m => m.key == 'tactics')!;
    expect(card.name).toBe('Tactics');
    expect(card.rules.join(' ')).toMatch(
      /two flanks that land your drops and show the enemy near them, and a generator/,
    );
  });

  it('is offered in Battle and Multiplayer, as every mode: no mode is kept offline', () => {
    expect(Object.keys(shared)).not.toContain('OFFLINE_MODES');
    expect(readFileSync('demo/main.ts', 'utf8')).not.toMatch(/\boffered\(/);
    const card = MODES.find(m => m.key == 'tactics')!;
    expect(card.facts).not.toContain('Offline');
    expect(card.rules.join(' ')).toMatch(/another player’s commander/);
  });

  it('plays tactics on each map it is offered on', () => {
    for (const map of TACTICS_MAPS) {
      expect(landingOn('tactics', map)).toBe('tactics');
      expect(askedMode('tactics', map)).toBe('tactics');
    }
  });
});

describe('the cards', () => {
  it("have a picture each, none shared (the landing borrowed the flag's)", () => {
    const pictures = MODES.map(m => m.picture);
    expect(pictures).not.toContain(undefined);
    expect(new Set(pictures).size).toBe(MODES.length);
  });
});

describe('the settings form', () => {
  // The form's game field is a set of radios (main.ts fields.game): a value with no radio of its own
  // is not taken, and the landing's card played capture the flag (2026-12-21).
  it('has a radio for the mode of every card', () => {
    const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
    for (const m of MODES) {
      expect(page).toContain(`<input type="radio" name="game" value="${m.key}" />`);
    }
  });
});
