// The laser rifle reloaded without its stock going through the right arm or the chest.
import { beforeAll, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { loadClasses } from '../classes/kit';
import { loadWeapons } from '../weapons/kit';
import { gaps, reloading } from './stock.setup';
import type { Gaps } from './stock.setup';

beforeAll(async () => {
  await loadClasses();
  await loadWeapons();
});

/** The forearm past the grip's own contact, 5 cm from the wrist: there the stock lies on the wrist in the aim too. */
const FOREARM = [2, 3, 4, 5].map(i => `forearm ${i}`);
const UPPER = 'shoulder and upper arm';
/** The butt is out of the shoulder, where the aim presses it, between these frames. */
const [OUT, BACK] = [12, 82];
/** The sleeve 5 to 7 cm from the wrist may brush the stock this much, metres: standing level, or looking up, down and running. It went in by 33 mm. */
const GRAZE = [0.0015, 0.0045];

/** Every frame of the reload, the aim before and after it included: the least gap of each part over `from` to `to`. */
const least = (o: Partial<PlayerState>, role: number, build: number, armored = true) => {
  const all: [number, Gaps][] = [];
  const look = { role, body: build, tone: 0, hair: 0 } as Parameters<typeof reloading>[1];
  reloading(o, look, build, (r, frame) =>
    all.push([frame, gaps(r, role == ROLE.ASTRONAUT, armored)]),
  );
  return (parts: string[], from: number, to: number) =>
    Math.min(
      ...all
        .filter(([f]) => f >= from && f <= to)
        .flatMap(([, g]) => parts.map(p => g[p] ?? Infinity)),
    );
};

describe("the rifle's stock in the aim and over a reload (the user, 2026-12-14)", () => {
  it.each([
    ['the man', {}, ROLE.MARINE, 0, true],
    ['the woman', {}, ROLE.MARINE, 1, true],
    ['bare skin', {}, ROLE.MARINE, 0, false],
    ['the astronaut', {}, ROLE.ASTRONAUT, 0, true],
    ['looking up', { pitch: 0.6 }, ROLE.MARINE, 0, true, GRAZE[1]],
    ['looking down', { pitch: -0.7 }, ROLE.MARINE, 0, true, GRAZE[1]],
    ['running', { vz: -6 }, ROLE.MARINE, 0, true, GRAZE[1]],
    ['crouched', { mode: MODE.CROUCH }, ROLE.MARINE, 0, true],
    ['the woman crouched', { mode: MODE.CROUCH }, ROLE.MARINE, 1, true],
  ])(
    'touches neither arm, nor the chest, nor the head: %s',
    (_, o, role, build, armored, graze = GRAZE[0]) => {
      const gap = least(o, role, build, armored);
      // Every frame: the aim (-1), up into the cradle, held, and back into the shoulder.
      for (const part of ['chest', 'head', 'left arm', 'left hand']) {
        expect(gap([part], -1, 106), part).toBeGreaterThan(0);
      }
      for (const [from, to] of [
        [-1, -1],
        [0, OUT],
        [OUT, BACK],
        [BACK, 106],
      ]) {
        expect(gap([UPPER], from, to), `${UPPER}, ${from} to ${to}`).toBeGreaterThan(-GRAZE[0]);
        expect(gap(FOREARM.slice(1), from, to), `forearm, ${from} to ${to}`).toBeGreaterThan(
          -GRAZE[0],
        );
        expect(gap(FOREARM, from, to), `by the wrist, ${from} to ${to}`).toBeGreaterThan(-graze);
      }
    },
  );
});
