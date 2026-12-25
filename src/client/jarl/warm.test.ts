import { afterEach, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { DEN } from '../../shared/den/level';
import { build } from '../../shared/world';
import { ACT } from '../../shared/boss/data';
import { EYE } from '../../shared/constants/core';
import { createBody } from '../body/create';
import * as store from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';
import { Verts } from '../verts';
import { LODS } from './draw';
import { jarlKit, loadJarl } from './kit';
import { ARMS, HANDS, LOOKS, holds, setJarl, tellJarl } from './state';

const world = build(DEN);
const at: PlayerState = {
  ...STILL,
  ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
};
afterEach(() => setJarl(undefined));

// 2026-12-25: his first close view put 9 MB in the store in a frame of the fight, his RISE 6 MB more.
it('has all he may show in the store before the fight', async () => {
  await loadJarl();
  jarlKit.steps!().forEach(step => step());
  const filled = store.filled;
  const open = { arms: ARMS.AXE, mask: true, hands: [HANDS.HAFT, HANDS.OPEN] as const };
  const bare = { arms: ARMS.BARE, mask: true, hands: [HANDS.OPEN, HANDS.HAFT] as const };
  for (const lod of LODS) {
    for (const look of [...LOOKS, open, bare]) {
      setJarl(1, look);
      const book = new Map<number, Runner>();
      const roles = new Map([[1, { role: ROLE.MARINE }]]);
      animate(book, [at], 1 / 60, world, undefined, [], new Map([[1, 0]]), roles);
      const r = book.get(1)!;
      soldier(new Verts(), r, [0.2, 0.4, 0.9], lod, false, false, []);
    }
    for (const key of ['butt', 'head', 'mask']) {
      store.mesh(`jarl loose ${key} ${lod}`, () => expect.unreachable(key));
    }
  }
  expect(store.filled).toBe(filled);
}, 60000);

it('makes the own plates in his shade before he grabs', () => {
  const own = createBody(world);
  own.wear(0, undefined, false);
  const draw = () => {
    own.update(at, 1 / 60);
    own.pose([0, EYE, 0], 0, 0);
    own.draw(new Verts(), [0, EYE, 0], 0, 0, 0, [0.9, 0.1, 0.15], []);
  };
  draw();
  const filled = store.filled;
  tellJarl(9, { phase: 5, act: ACT.HOLD, t: 60, jarl: { held: { id: 1 } } } as never);
  const [grip, wrist, elbow] = [
    [0, 1.45, -0.25],
    [0, 1.45, -0.33],
    [0.12, 1.4, -0.62],
  ] as [number, number, number][];
  holds({ grip, wrist, elbow, yaw: Math.PI, t: 0 });
  draw();
  expect(store.filled).toBe(filled);
}, 60000);
