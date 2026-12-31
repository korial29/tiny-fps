// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ARM, ARMS } from '../../../shared/protocol/arm';
import { MARKUP } from '../markup';
import { GLYPHS } from './data';
import { glyph, glyphName } from './svg';

describe('the weapons’ glyphs', () => {
  it('gives every weapon its own name and its own silhouette', () => {
    expect(GLYPHS).toHaveLength(ARMS);
    expect(GLYPHS.every(Boolean)).toBe(true);
    expect(new Set(GLYPHS.map(g => g[0])).size).toBe(ARMS);
    expect(new Set(GLYPHS.map(g => g[1])).size).toBe(ARMS);
  });

  it('draws the weapon counter with the same paths', () => {
    const box = document.createElement('div');
    box.innerHTML = MARKUP;
    const paths = [...box.querySelectorAll('dl svg path')].map(p => p.getAttribute('d'));
    const counter = [ARM.PISTOL, ARM.KATANA, ARM.BLADES, ARM.HARPOON, ARM.CANNON, ARM.DISC];
    expect(paths).toEqual(
      [...counter, ARM.WRIST, ARM.FLAK, ARM.ROCKET, ARM.CROSSBOW].map(a => GLYPHS[a][1]),
    );
    expect(box.querySelector('dl svg.s')).not.toBeNull();
    expect(box.querySelector('dl svg.l')).not.toBeNull();
  });

  it('gives the sabre a shape of its own, which the counter can put in the katana’s svg (the user, 2026-12-31)', () => {
    const [, sabre, holes] = GLYPHS[ARM.SABRE];
    const blade = GLYPHS[ARM.KATANA][1].split('z')[0];
    expect(sabre).not.toContain(blade);
    // vitals.ts swaps the path alone: no evenodd goes with it.
    expect(holes).toBeUndefined();
  });

  it('cuts the holes of the shapes that have some', () => {
    expect(glyph(ARM.GLORY)).toContain('fill-rule="evenodd"');
    expect(glyph(ARM.FLAK, 's')).toMatch(/^<svg class=s viewBox="0 0 38 22"><path d=/);
    expect(glyphName(ARM.SHURIKEN)).toBe('shuriken');
    expect(glyphName(99)).toBe('');
  });
});
