import { swordBody } from '../../../test/swordsman';
import { describe, expect, it } from 'vitest';
import type { PlayerState } from '../../shared/types';
import { BITE, devour } from './motion';
import { GLORY_TICKS } from '../../shared/constants/health';
import { BOW } from '../katana/poses';
import { ends } from '../katana/sword';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { hands, man, pose, seen, watch } from '../../../test/body';

describe('looking down with a weapon in hand', () => {
  const blade0 = () => man({ blade: true, wield: true });
  /** A point's place against the trunk: on the body's right and ahead of the line from the pelvis to the neck, at its height. */
  const against = (s: { pos: Vec3[] }, p: Vec3) => {
    const [a, b] = [s.pos[J.PELVIS], s.pos[J.NECK]];
    const t = (p[1] - a[1]) / (b[1] - a[1]);
    return [p[0] - a[0] - (b[0] - a[0]) * t, -(p[2] - a[2] - (b[2] - a[2]) * t)];
  };
  /** Each weapon and the hands on it, and whether it follows the look down: the gun in the right hand does, the katana in both does not. */
  const weapons: [string, Partial<PlayerState>, number[], boolean][] = [
    ['the gun', { ammo: 30 }, [J.HAND_R], true],
    ['the katana', { blade: true, wield: true }, [J.HAND_L, J.HAND_R], false],
  ];

  it.each(weapons)(
    'keeps the hands out of the chest and in sight with %s, down to the feet',
    (_, o, on, follows) => {
      const p = man(o);
      const body = watch(p, 90);
      for (const pitch of [-0.8, -1.1, -1.4, -1.55]) {
        const s = pose(body, p, pitch);
        for (const j of on) {
          const [x, ahead] = against(s, s.pos[j]);
          // Within the shoulders, a hand is ahead of the chest's front (12 cm) and a fist.
          if (Math.abs(x) < 0.25) {
            expect(ahead, `pitch ${pitch}, joint ${j}`).toBeGreaterThan(0.13);
          }
        }
        // The gun, following the look, is on the screen in the right fist.
        if (follows) {
          expect(seen(hands(p, body, pitch)[1]), `pitch ${pitch}`).toBe(true);
        }
      }
    },
  );

  it.each(weapons)('leaves %s where it was when looking ahead', (_, o) => {
    const p = man(o);
    const body = watch(p, 90);
    // Level and a little down, the hands sit as low and as close as they did, give or take the
    // breath at rest (idle()), which brings the katana's hand up to 3 mm nearer.
    for (const pitch of [0, -0.3]) {
      const [, r] = hands(p, body, pitch);
      expect(r[2]).toBeLessThan(0.455);
    }
  });

  it('keeps the katana upright in the guard however far down the look goes, the hands at their height', () => {
    const p = blade0();
    const body = watch(p, 90, swordBody());
    const at = (pitch: number) => {
      const s = pose(body, p, pitch);
      return { hand: s.pos[J.HAND_R], ends: ends(s.pos[J.HAND_R], s.rot[J.HAND_R]) };
    };
    const guard = at(-BOW);
    for (const pitch of [-0.6, -1, -1.4, -1.55]) {
      const {
        hand,
        ends: [root, point],
      } = at(pitch);
      // The blade stands up as in the guard: its point half a metre and more over its root, the
      // straight wrists (lock()) letting it lean a few centimetres with the shoulders.
      const rise = point[1] - root[1];
      expect(rise, `pitch ${pitch}`).toBeGreaterThan(0.45);
      expect(Math.abs(rise - (guard.ends[1][1] - guard.ends[0][1])), `pitch ${pitch}`).toBeLessThan(
        0.06,
      );
      // The hands no lower than in the guard, and not sunk toward the body.
      expect(hand[1], `pitch ${pitch}`).toBeGreaterThan(guard.hand[1] - 0.03);
    }
    // In sight down to well past the guard's tilt.
    expect(seen(hands(p, body, -1.2)[1])).toBe(true);
  });
});

describe('the bite of a glory kill', () => {
  it('draws the head back once on him, then drives it down into the prey just before the kill', () => {
    const at = (e: number) => devour(GLORY_TICKS - e);
    expect(at(0)).toBeCloseTo(0, 6);
    expect(at(BITE[0])).toBeCloseTo(0, 6);
    expect(at(BITE[1])).toBeCloseTo(-0.5, 6);
    for (let e = BITE[0]; e < BITE[1]; e++) {
      expect(at(e + 1)).toBeLessThanOrEqual(at(e));
    }
    for (let e = BITE[1]; e < BITE[2]; e++) {
      expect(at(e + 1)).toBeGreaterThan(at(e));
    }
    expect(at(BITE[2])).toBeCloseTo(0.7, 6);
    expect(at(GLORY_TICKS)).toBeCloseTo(0.7, 6);
    // His head goes (the host's kill) a tenth of a second after the bite is home.
    expect(GLORY_TICKS - BITE[2]).toBe(6);
  });
});
