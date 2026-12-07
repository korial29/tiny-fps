// Test helpers for the renderer's tests: the small worlds and lights the scene, light and fog tests build.
import type { Light } from '../src/client/render/lights';
import { LIGHT } from '../src/client/render/lights';
import { TEX } from '../src/shared/types';
import { build } from '../src/shared/world';
import type { Brush, WorldDef } from '../src/shared/world';
import { duo } from './teams';

export const SKY: WorldDef['sky'] = [
  [0.2, 0.4, 0.9],
  [0.7, 0.8, 0.9],
];
export const brush = (min: number[], max: number[], over: Partial<Brush> = {}): Brush =>
  ({ min, max, top: TEX.TILE, side: TEX.BRICK, ...over }) as Brush;
export const worldOf = (brushes: Brush[], over: Partial<WorldDef> = {}) =>
  build({
    brushes,
    teams: duo([[0, 0, 0, 0]]),
    floor: -20,
    sun: { dir: [0.6, 0.6, 0.53], color: [2.5, 2.3, 2] },
    sky: SKY,
    ...over,
  });

export const spot = (over: Partial<Light> = {}): Light => ({
  kind: LIGHT.SPOT,
  p: [2, 1.6, 3],
  d: [0, 0, -1],
  cone: Math.cos(0.4),
  range: 12,
  color: [1, 0.9, 0.7],
  shadow: true,
  ...over,
});
