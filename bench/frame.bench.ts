// The JavaScript of a match frame on the client, without the GPU: the runners animated and skinned
// into the frame's vertices, the own body drawn, and the upload copy (the "match frame" of
// docs/PERFORMANCE.md, "How to measure"). Its budget is 8 ms a frame.
import { describe, test } from 'vitest';
import { ROLE } from '../src/shared/kit';
import { MAPS } from '../src/shared/maps';
import { spawn } from '../src/shared/physics';
import { MODE } from '../src/shared/types';
import type { Choice } from '../src/shared/types';
import { build } from '../src/shared/world';
import { createBody } from '../src/client/body/create';
import { animate } from '../src/client/soldier/animate';
import { soldier } from '../src/client/soldier/draw';
import type { Runner } from '../src/client/soldier/types';
import { Verts } from '../src/client/verts';
import { TIMEOUT } from './match';

const DT = 1 / 60;

/** A frame of `count` players on `map`, the first one seen from his own eyes. */
const scene = (map: string, roles: readonly number[], count = 10) => {
  const world = build(MAPS[map]);
  const ps = Array.from({ length: count }, (_, i) => {
    const p = spawn(i + 1, world, i, i % 2);
    p.vx = 3 + i;
    p.mode = MODE.GROUND;
    p.ammo = 10;
    return p;
  });
  const others = ps.slice(1);
  const book = new Map<number, Runner>();
  const looks = new Map<number, Choice>(
    ps.map((p, i) => [p.id, { role: roles[i % roles.length], tone: 0, hair: 0, body: 0 }]),
  );
  const body = createBody(world);
  const v = new Verts();
  let floats = new Float32Array(0);
  const frame = () => {
    animate(book, others, DT, world, undefined, [], new Map(), looks);
    v.length = 0;
    others.forEach((p, i) => soldier(v, book.get(p.id)!, [0.9, 0.2, 0.1], i ? 0 : 1, false, true));
    body.update(ps[0], DT, 0, 16 / 9);
    body.draw(v, [ps[0].x, ps[0].y + 1.6, ps[0].z], 0, 0);
    if (floats.length < v.length) {
      floats = new Float32Array(v.length * 2);
    }
    floats.set(v.a.subarray(0, v.length));
  };
  // The first frames build what is kept (skins, rigid pieces): the steady state is measured. Kept
  // short, as every frame is dear under CPU simulation, and the harness runs warm-up calls of its own.
  for (let i = 0; i < 10; i++) {
    frame();
  }
  return frame;
};

describe('match frame', () => {
  test('highline, marines and ninjas', { timeout: TIMEOUT }, async ({ bench }) => {
    const frame = scene('highline', [ROLE.MARINE, ROLE.NINJA]);
    await bench('highline frame, 10 players', frame).run();
  });

  test('tranquility, astronauts, xenos and hunters', { timeout: TIMEOUT }, async ({ bench }) => {
    const frame = scene('tranquility', [ROLE.ASTRONAUT, ROLE.XENO, ROLE.HUNTER]);
    await bench('tranquility frame, 10 players', frame).run();
  });
});
