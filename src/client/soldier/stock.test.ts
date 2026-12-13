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

describe("the rifle's stock over a reload (the user, 2026-12-13)", () => {
  it.each([
    ['the man', {}, ROLE.MARINE, 0, true],
    ['the woman', {}, ROLE.MARINE, 1, true],
    ['bare skin', {}, ROLE.MARINE, 0, false],
    ['the astronaut', {}, ROLE.ASTRONAUT, 0, true],
    ['looking up', { pitch: 0.6 }, ROLE.MARINE, 0, true],
    ['looking down', { pitch: -0.7 }, ROLE.MARINE, 0, true],
    ['running', { vz: -6 }, ROLE.MARINE, 0, true],
  ])('stays out of the right arm and the chest: %s', (_, o, role, build, armored) => {
    const gap = least(o, role, build, armored);
    expect(gap(['chest'], 0, 106)).toBeGreaterThan(0);
    // Clear of the arm all the while it is out of the shoulder.
    expect(gap([UPPER], OUT, BACK)).toBeGreaterThan(0);
    expect(gap(['forearm 3', 'forearm 4', 'forearm 5'], OUT, BACK)).toBeGreaterThan(0);
    // On the way out and back, no deeper than the aim presses it, to a few millimetres.
    expect(gap(FOREARM, 0, 106)).toBeGreaterThan(Math.min(gap(FOREARM, -1, -1), 0) - 0.006);
  });

  it('crouched, where the aim lays it closer to the arm', () => {
    const gap = least({ mode: MODE.CROUCH }, ROLE.MARINE, 0);
    expect(gap(['chest'], 0, 106)).toBeGreaterThan(0);
    expect(gap([UPPER, 'forearm 3', 'forearm 4', 'forearm 5'], OUT, BACK)).toBeGreaterThan(0);
  });
});
