import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { LAYOUT, MOON, MOON_SURVIVAL } from '../../shared/moon';
import { MARK } from './data';
import { MARK_GLSL, marked } from './mark';

/** The vectors of the define `name` in `src`. */
const read = (src: string, name: string) => {
  const line = src.split('\n').find(l => l.startsWith(`#define ${name} `))!;
  return [...line.matchAll(/vec4\(([-\d.,]+)\)/g)].map(m => m[1].split(',').map(Number));
};

describe("the base's mark on the globe", () => {
  it("stands where the map's domes and pads do", () => {
    const discs = read(marked(MOON), 'DISCS');
    const domes = discs.filter(d => d[3] === MARK.dome);
    expect(domes.map(d => d.slice(0, 2))).toEqual(LAYOUT.domes);
    const pads = discs.filter(d => d[3] === MARK.pad);
    expect(pads.map(d => d.slice(0, 3))).toEqual(LAYOUT.pads);
    expect(MARK_GLSL).toContain(`D[${discs.length}]=DISCS`);
    expect(MARK_GLSL).toContain(`N1[${read(marked(MOON), 'LINES').length}]=LINES`);
  });

  it('lays the rille over its hole and the rift from dome to dome, short of both', () => {
    const [rille, rift] = read(marked(MOON), 'LINES');
    const [x0, z0, x1, z1] = MOON.relief!.hole;
    expect([rille[0] - rille[2], rille[1] - rille[3]]).toEqual([x0, z0]);
    expect([rille[0] + rille[2], rille[1] + rille[3]]).toEqual([x1, z1]);
    const [blue, red] = LAYOUT.domes.map(d => d[1]).sort((a, b) => a - b);
    expect(rift[1] - rift[3]).toBeGreaterThan(blue);
    expect(rift[1] + rift[3]).toBeLessThan(red);
  });

  it('is on the moons that keep the bases, none where there is no edge of space', () => {
    expect(marked(MOON_SURVIVAL)).toBe(marked(MOON));
    expect(marked({ ...MOON, seam: undefined })).toBe('#define MARK(q,w) 1.\n');
    expect(marked(MAPS.highline)).toBe('#define MARK(q,w) 1.\n');
  });
});
