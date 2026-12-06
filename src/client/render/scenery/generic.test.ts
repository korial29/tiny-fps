import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { GROVE_FAR, GROVE_NEAR } from '../../landfall/constants';
import { build } from '../../../shared/world';
import type { Decor } from '../scene';
import { sceneryFor } from './registry';

// The generic renderer files must stay free of any map: a new map registers a MapScenery in
// maps/sceneries.ts instead of editing them.
const GENERIC = ['../ground.ts', '../scene.ts', '../shader/frag.ts'];
const MAP_PATH = /\/(maps|landfall|moonscape|seraph|seraph-sky|city|highline)(\/|')/;

describe('map scenery registry', () => {
  it.each(Object.keys(MAPS))('%s resolves a scenery', key => {
    expect(sceneryFor(MAPS[key]!)).toBeDefined();
  });

  it.each(GENERIC)('%s imports no map module', file => {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8');
    const paths = [...src.matchAll(/from '([^']+)'/g)].map(m => m[1]!);
    expect(paths.filter(p => MAP_PATH.test(p))).toEqual([]);
  });

  it('ground.ts knows no palm, grove or instances module', () => {
    const src = readFileSync(new URL('../ground.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/palm|grove|instances/i);
  });

  it('Landfall declares its grove as the instanced layer', () => {
    const def = MAPS.landfall!;
    const scenery = sceneryFor(def).scenery(build(def), { land: [] } as unknown as Decor);
    expect(scenery.instanced).toEqual({ near: GROVE_NEAR, far: GROVE_FAR });
  });
});
