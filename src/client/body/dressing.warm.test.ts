import { expect, it } from 'vitest';
import { STILL } from '../../shared/physics';
import { EYE, TICK_HZ } from '../../shared/constants/core';
import { MAPS } from '../../shared/maps';
import { build } from '../../shared/world';
import { prepare } from '../armor/wear';
import { through, warmSteps } from '../render/shots';
import * as store from '../render/store';
import { body } from '../skin/pose';
import { Verts } from '../verts';
import { createBody } from './create';

// 2026-12-24: the distinct corners of the own armour took some 40 ms of the first frame in the
// hero's eyes, a page that starts out of them (the tactics) having drawn none at load.
it('makes nothing of the own armour in a frame of the match, as the marine nor as the ninja', () => {
  const world = build(MAPS.highline);
  expect(world.def.armor).toBe(true);
  warmSteps(0, false, world.def).forEach(through);
  const recipe = prepare(body(2, 0), true);
  const made = Object.entries(recipe.s ?? []);
  expect(made).toHaveLength(2);
  const filled = store.filled;
  for (const ninja of [false, true]) {
    const own = createBody(world);
    own.wear(0, undefined, ninja);
    own.update(
      { ...STILL, id: 0, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
      1 / TICK_HZ,
    );
    const out = new Verts();
    own.pose([0, EYE, 0], 0, 0);
    own.draw(out, [0, EYE, 0], 0, 0, 0, [1, 0, 0]);
    expect(out.length).toBeGreaterThan(0);
  }
  const now = Object.entries(recipe.s ?? []);
  expect(now.map(([k]) => k)).toEqual(made.map(([k]) => k));
  now.forEach(([, s], i) => expect(s).toBe(made[i][1]));
  expect(store.filled).toBe(filled);
}, 120000);
