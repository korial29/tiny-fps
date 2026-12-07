import { expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { discBladesAt, discVertices } from '../hunter/disc';
import { hunter as model } from '../hunter/model';
import { STRIDE } from '../mesh';
import { animate } from './animate';
import { soldier } from './draw';
import type { Runner } from './types';
import { DISC_DRAW, DISC_OPEN } from '../hunter/data/disc';

const DT = 1 / 60;
const hunter = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 5,
  y: 1,
  z: -3,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ammo: 3,
  mag: 1,
  rifle: 0,
  ...o,
});
const LOOKS = new Map([[1, { role: ROLE.HUNTER, body: 0 }]]);

it('unfolds the blades of another Hunter’s disc as it comes to his hand (the user, 2026-11-30)', () => {
  const book = new Map<number, Runner>();
  const step = (p: PlayerState, frames: number) => {
    for (let i = 0; i < frames; i++) {
      animate(book, [p], DT, undefined, undefined, undefined, undefined, LOOKS);
    }
    const out: number[] = [];
    soldier(out, book.get(1)!, [0.9, 0.2, 0.2]);
    return out;
  };
  // The disc is the last thing written before the hands: found by its vertex count, the frame
  // with it in hand against the one with it thrown (`clip`).
  step(hunter(), 30);
  const size = discVertices(1).length;
  const blades = size - discBladesAt(1);
  /** The farthest two blade vertices are apart: the disc's span. */
  const span = (frames: number, again = false) => {
    if (again) {
      step(hunter(), 2);
    }
    const held = step(hunter({ rifled: true }), frames);
    const empty: number[] = [];
    soldier(empty, { ...book.get(1)!, p: hunter({ rifled: true, clip: 1 }) }, [0.9, 0.2, 0.2]);
    expect(held.length - empty.length).toBe(size);
    // The arm that holds it differs from the empty hand's now, so the two frames part before the
    // disc: it starts where the vertices' colour and layer columns are its own.
    const mark = (v: number[], at: number, k: number) =>
      [6, 7, 8, 9].map(c => v[at + k * STRIDE + c]).join();
    const own = discVertices(1);
    const n = own.length / STRIDE;
    let at = 0;
    while (
      at + own.length <= held.length &&
      !Array.from({ length: n }, (_, k) => k).every(k => mark(held, at, k) === mark(own, 0, k))
    ) {
      at += STRIDE;
    }
    expect(at + own.length).toBeLessThanOrEqual(held.length);
    let far = 0;
    const first = at + size - blades;
    for (let i = first; i < at + size; i += STRIDE) {
      far = Math.max(far, Math.hypot(...[0, 1, 2].map(k => held[i + k] - held[first + k])));
    }
    return far;
  };
  // Chosen, it is still on his belt until his hand has it: the belt's disc with its clip, which
  // the one in the hand has not, and none in the hand.
  const before = step(hunter({ rifled: true }), 1);
  const thrown: number[] = [];
  soldier(thrown, { ...book.get(1)!, p: hunter({ rifled: true, clip: 1 }) }, [0.9, 0.2, 0.2]);
  expect(before.length - thrown.length).toBe(model(1)['Flying disc'].length);
  expect(model(1)['Flying disc'].length).toBeGreaterThan(size);
  step(hunter(), 2);
  const grabbed = Math.ceil(DISC_DRAW.grab / DT) + 1;
  const folded = span(grabbed);
  // The arm comes up with it as for a shot.
  expect(book.get(1)!.since).toBeLessThan(0.1);
  const open = span(Math.ceil((DISC_OPEN.at + DISC_OPEN.over) / DT) + 2);
  expect(book.get(1)!.disc).toBeGreaterThan(DISC_OPEN.at + DISC_OPEN.over);
  expect(open).toBeGreaterThan(2 * folded);
  // Put away and taken again, they fold and unfold again.
  expect(span(grabbed, true)).toBeCloseTo(folded, 5);
  expect(book.get(1)!.disc).toBeLessThan(DISC_OPEN.at);
});
