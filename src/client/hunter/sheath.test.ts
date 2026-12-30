import { beforeAll, describe, expect, it } from 'vitest';
import { STILL } from '../../shared/physics';
import { ROLE } from '../../shared/kit';
import type { PlayerState } from '../../shared/types';
import { createBody } from '../body/create';
import { loadClasses } from '../classes/kit';
import { mesh } from '../render/store';
import type { Pieces } from '../render/store';
import { animate } from '../soldier/animate';
import { soldier } from '../soldier/draw';
import { hunterKey, hunterPieces } from '../soldier/hunter';
import type { Runner } from '../soldier/types';

// The wrist blades are put away while the wrist laser is chosen (the user, 2026-12-30: "ranger la
// griffe quand l'arme laser est choisie"): as others see him they were sculpted out for good.
const DT = 1 / 60;
const BLADES = { wield: true, blade: true, flaked: false };
const LASER = { wield: false, blade: true, flaked: true };
const him = (o: Partial<PlayerState>) =>
  ({
    ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
    ...STILL,
    ...{ ammo: -1, flak: 90, ...o },
  }) as PlayerState;
beforeAll(loadClasses);

/** As others see him, after `frames` of `p`: his blades whole (a piece of the store), and the floats of what is not one. */
const runner = () => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role: ROLE.HUNTER, body: 0 }]]);
  const steel = hunterPieces(1).pieces.find(piece => piece.blades)!;
  return (p: PlayerState, frames: number) => {
    for (let i = 0; i < frames; i++) {
      animate(book, [p], DT, undefined, undefined, [], undefined, looks as never);
    }
    const [out, list]: [number[], Pieces] = [[], []];
    soldier(out, book.get(1)!, [1, 0, 0], 1, false, false, list);
    const m = mesh(hunterKey(1, steel), o => o.push(...steel.vertices));
    return { whole: list.some(x => x.m === m), floats: out.length, count: steel.vertices.length };
  };
};
/** His own view: whether any of the blades is drawn. */
const own = () => {
  const body = createBody();
  body.wear(0, undefined, false, false, true);
  return (p: PlayerState, frames: number) => {
    for (let i = 0; i < frames; i++) {
      body.update(p, DT);
    }
    const [out, list]: [number[], Pieces] = [[], []];
    body.draw(out, [0, 1.6, 0], 0, 0, 0, undefined, list);
    return {
      whole: list.some(x => x.m === mesh('wrist blades only 1', () => {})),
      floats: out.length,
    };
  };
};

describe('the Hunter’s wrist blades', () => {
  it('are out with any weapon but the wrist laser, as others see him, and slide in for it', () => {
    const at = runner();
    const out = at(him(BLADES), 60);
    expect(out.whole).toBe(true);
    // On their way in, cut short: written into the frame.
    const sliding = at(him(LASER), 6);
    expect(sliding.whole).toBe(false);
    expect(sliding.floats - out.floats).toBe(out.count);
    const put = at(him(LASER), 60);
    expect([put.whole, put.floats]).toEqual([false, out.floats]);
    // Firing too.
    expect(at(him({ ...LASER, shots: 1 }), 3)).toMatchObject({ whole: false, floats: put.floats });
    expect(at(him(BLADES), 60).whole).toBe(true);
    expect(at(him({ ammo: 3, mag: 1 }), 60).whole).toBe(true);
  });

  it('are in on one first seen with the laser in hand', () => {
    expect(runner()(him(LASER), 1).whole).toBe(false);
  });

  it('are put away in his own view within a quarter of a second, at rest and firing, and out again when chosen', () => {
    const at = own();
    expect(at(him(BLADES), 90).whole).toBe(true);
    // They slide in with the arm still up, then it goes down.
    const sliding = at(him(LASER), 7);
    expect(sliding.whole).toBe(false);
    const put = at(him(LASER), 8);
    expect(put.whole).toBe(false);
    for (const [shots, frames] of [
      [0, 60],
      [1, 3],
      [2, 10],
    ]) {
      const now = at(him({ ...LASER, shots }), frames);
      expect([now.whole, now.floats]).toEqual([false, put.floats]);
    }
    expect(at(him(BLADES), 90).whole).toBe(true);
  });
});
