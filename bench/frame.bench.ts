// The JavaScript of a match frame on the client, without the GPU: the runners animated and drawn as
// the game does (render/fill.ts), their flesh and rigid pieces from the store and the rest into the
// frame's vertices, the own body drawn, and the upload copy (the "match frame" of
// docs/PERFORMANCE.md, "How to measure"). Its budget is 8 ms a frame.
import { describe, test } from 'vitest';
import { ROLE } from '../src/shared/kit';
import { MAPS } from '../src/shared/maps';
import { spawn } from '../src/shared/physics';
import { MODE } from '../src/shared/types';
import type { Choice } from '../src/shared/types';
import { build } from '../src/shared/world';
import type { Vec3 } from '../src/client/mesh';
import { createBody } from '../src/client/body/create';
import { animate } from '../src/client/soldier/animate';
import { viewProj } from '../src/client/render/camera';
import type { Pieces } from '../src/client/render/store';
import { soldier } from '../src/client/soldier/draw';
import type { Runner } from '../src/client/soldier/types';
import { Verts } from '../src/client/verts';
import { TIMEOUT } from './match';

const DT = 1 / 60;
const COLOR = [0.9, 0.2, 0.1];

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
  // Without them soldier() skins every runner on the CPU, as the game no longer does: until
  // 2026-12-28 the benchmark timed that, 34 ms a frame on Tranquility for the game's 2.
  const pieces: Pieces = [];
  const bodyPieces: Pieces = [];
  const { helmets, armor } = world.def;
  const eye: Vec3 = [ps[0].x, ps[0].y + 1.6, ps[0].z];
  const view = viewProj(eye, 0, 0, 16 / 9);
  let floats = new Float32Array(0);
  const frame = () => {
    animate(book, others, DT, world, undefined, [], new Map(), looks);
    v.length = 0;
    pieces.length = 0;
    bodyPieces.length = 0;
    others.forEach((p, i) =>
      soldier(v, book.get(p.id)!, COLOR, i ? 0 : 1, helmets, !!armor, pieces),
    );
    body.update(ps[0], DT, 0, 16 / 9);
    body.draw(v, eye, 0, 0, 0, COLOR, bodyPieces, view);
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
