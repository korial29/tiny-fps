// What the rifle's stock tests share: every frame of the aim and the reload, the least gap of each part.
import { beforeAll, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import type { PlayerState } from '../../shared/types';
import { loadClasses } from '../classes/kit';
import { loadWeapons } from '../weapons/kit';
import { gaps, reloading } from './stock.setup';
import type { Gaps } from './stock.setup';

/** The forearm past the grip's own contact, 5 cm from the wrist: there the stock lies on the wrist in the aim too. */
const FOREARM = [2, 3, 4, 5].map(i => `forearm ${i}`);
const UPPER = 'shoulder and upper arm';
/** The butt is out of the shoulder, where the aim presses it, between these frames. */
const [OUT, BACK] = [12, 82];
/** The sleeve 5 to 7 cm from the wrist may brush the stock this much, metres: standing level, or looking up, down and running. It went in by 33 mm. */
export const GRAZE = [0.0015, 0.0045];

/**
 * The held range (frames OUT to BACK) is measured every HELD-th tick, the aim and every other tick of
 * the reload all of them: a tick costs 20 to 40 ms of drawing the body. Measured on the nine cases
 * against every tick (2026-12-14): no range measured on every tick moves; in the held range the
 * forearm's least gap, the tightest asserted there, stays as it was (frame 64, which is measured). Only
 * the left arm's and the left hand's move, with 6.4 mm of room or more where the test asks for more
 * than 0: by 1.5 mm, or past REACH (1 cm), where they are no longer reported.
 */
const HELD = 4;

/** Whether the frame is measured. */
const measured = (frame: number) => frame <= OUT || frame >= BACK || (frame - OUT) % HELD == 0;

/** Every frame of the reload but those held, the aim before and after it included: the least gap of each part over `from` to `to`. */
const least = (o: Partial<PlayerState>, role: number, build: number, armored = true) => {
  const all: [number, Gaps][] = [];
  const look = { role, body: build, tone: 0, hair: 0 } as Parameters<typeof reloading>[1];
  reloading(o, look, build, (r, frame) => {
    if (measured(frame)) {
      all.push([frame, gaps(r, role == ROLE.ASTRONAUT, armored)]);
    }
  });
  return (parts: string[], from: number, to: number) =>
    Math.min(
      ...all
        .filter(([f]) => f >= from && f <= to)
        .flatMap(([, g]) => parts.map(p => g[p] ?? Infinity)),
    );
};

type Case = [string, Partial<PlayerState>, number, number, boolean, number?];

/** One describe of the stock tests: each case runs the aim and the whole reload, and takes seconds, so the cases are split over files. */
export const stockCases = (cases: Case[]) =>
  describe("the rifle's stock in the aim and over a reload (the user, 2026-12-14)", () => {
    beforeAll(async () => {
      await loadClasses();
      await loadWeapons();
    });

    it.each(cases)(
      'touches neither arm, nor the chest, nor the head: %s',
      (_, o, role, build, armored, graze = GRAZE[0]) => {
        const gap = least(o, role, build, armored);
        // The aim (-1), up into the cradle, held, and back into the shoulder.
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
