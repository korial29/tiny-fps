// The insurgent city's scenery (shared/revolt/, docs/UPRISING.md), loaded with its own chunk: Highline's city
// seen from its streets, after hours of riot. What a body meets is the brushes'; those drawn here in full
// (drawn.ts) are left out of the plain ones. In Highline's own surfaces (Decor.city), a step at a time.
import { CARS } from '../../shared/revolt/cars';
import type { WorldDef } from '../../shared/world';
import { build } from '../../shared/world';
import { NO_CRESTS } from '../emblem/crests';
import type { Crests } from '../emblem/crests';
import { BULB } from '../fort/data';
import { bulbOf, createLamps } from '../fort/lamps';
import { bevel } from '../highline/bevel';
import { surface, surfacing } from '../highline/surface';
import {
  CITY_HEAD,
  CITY_NORMAL,
  CITY_PIXEL,
  CITY_RELIEF,
  CITY_SPEC,
} from '../highline/surface/glsl';
import { upload } from '../highline/surface/upload';
import { createDetail, layDetail } from '../render/detail/detail';
import { flatSource } from '../render/detail/flat';
import { createSteps, laySteps } from '../render/detail/steps';
import { palette } from '../render/level';
import type { City, Decor } from '../render/scene';
import { TEX } from '../../shared/types';
import { block } from '../shape/rounded';
import { rod } from '../yard/kit';
import { bases } from './bases/bases';
import { car } from './cars/car';
import { BLOCKS, HELD, LAMPS, STEPS } from './data';
import { plain } from './drawn';
import { fires } from './fire';
import { glows } from './glow';
import { LIGHT, paint, siteOf } from './kit';
import { revoltShader } from './shader';
import { inBlocks, sight } from './sight';
import { ground } from './street/ground';
import { west } from './street/west';
import { overhead } from './towers/overhead';
import { LEADER, TOWERS } from './towers/data';
import { tower } from './towers/tower';
import type { Sign } from './wet/signs';

/** Highline's surfaces, without its city: its towers, its street and its trees are drawn here. */
const city: City = {
  town: () => ({ base: [], detail: undefined }),
  drawn: world => world,
  street: () => [],
  trees: () => [],
  crests: [],
  surfacing,
  flat: flatSource,
  lay: layDetail,
  detail: createDetail,
  upload,
  glsl: {
    head: CITY_HEAD,
    pixel: CITY_PIXEL,
    relief: CITY_RELIEF,
    normal: CITY_NORMAL,
    spec: CITY_SPEC,
  },
};

/**
 * `faction`: the player's, a ROLE, whose statue lies on the square (statue/); none outside the conquest. `crests`: who
 * holds each base in capture the flag (bases/).
 */
export default function* (
  def: WorldDef,
  faction?: number,
  crests: Crests = NO_CRESTS,
): Generator<undefined, Decor, undefined> {
  const world = build(def);
  const pal = palette(world);
  const land = surface(
    bevel({ ...world, def: { ...def, brushes: plain(def.brushes) } }, pal),
    true,
  );
  const signs: Sign[] = [];
  const at = siteOf(land, pal, signs);
  for (const l of LAMPS) {
    const [x, y, z] = bulbOf(l);
    if (l.low) {
      rod(at.of(TEX.STEEL, 'far', 0.4), [x, y, z], l.at, 0.02);
    }
    block(
      paint(land, BULB, LIGHT),
      [x - 0.15, y - 0.08, z - 0.15],
      [x + 0.15, y + 0.08, z + 0.15],
      0.1,
    );
  }
  yield;
  ground(at);
  yield;
  for (const [i, t] of TOWERS.entries()) {
    tower(at, t, i * 31 + 7);
    yield;
  }
  tower(at, LEADER, 999, 8);
  overhead(at);
  yield;
  const steps = createSteps(STEPS.tile);
  const places = {
    land: at,
    bare: (x: number, z: number) => siteOf(steps.at(x, z).bare, pal, signs),
    near: (x: number, z: number) => siteOf(steps.at(x, z).near, pal, signs),
    far: (x: number, z: number) => siteOf(steps.at(x, z).far, pal, signs, true),
    cast: (x: number, z: number) => siteOf(steps.at(x, z).cast, pal, signs),
  };
  yield* west(places, faction);
  const held = def.lanes ? bases(places, crests) : [];
  // By the tile: whole near the eye, its body alone from afar.
  for (const [i, c] of CARS.entries()) {
    const t = steps.at(c.x, c.z);
    car(t.near, c, i + 1);
    car(t.far, c, i + 1, 1);
    car(t.rough, c, i + 1, 2);
    yield;
  }
  yield;
  return {
    land: inBlocks(land),
    run: BLOCKS.run,
    sight,
    sky: [],
    lamps: createLamps([...HELD, ...glows(), ...LAMPS, ...held]),
    dressing: laySteps(steps, STEPS, sight),
    smoke: fires(),
    city,
    shader: revoltShader(signs, def.brushes),
  };
}
