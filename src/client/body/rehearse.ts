import { EYE, TICK_HZ } from '../../shared/constants/core';
import { CROSSBOW_COOL } from '../../shared/crossbow/constants';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { Choice, PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import { asked } from '../render/late/asked';
import { sliced } from '../shape/slices';
import { rounding } from '../skin/pose';
import { scratch } from '../verts';
import { createBody } from './create';
import { cannonVertices, hunterViewing, postVertices } from './hunter';

/** The crossbow in hand, ready to shoot and just shot. */
const CROSSBOWS = [0, CROSSBOW_COOL].map(cool => ({ rocketed: true, rockets: 6, tubes: 6, cool }));

/**
 * The own body of a player in `build` with the look `look`, in `color`, seen out of his eyes for
 * nobody, as steps: what his first frame in them would build, a piece at a time (soldier/rehearse.ts
 * fitting() does it for the runners).
 */
export const ownFitting = (
  world: World,
  build: number,
  look: Choice,
  color: number[],
): (() => boolean | void)[] => {
  const { role, rank } = look;
  const drawn = (held: Partial<PlayerState>) => {
    const own = createBody(world);
    own.wear(build, undefined, role === ROLE.NINJA, role === ROLE.XENO, role === ROLE.HUNTER, rank);
    const at = { id: 0, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1 };
    // A second on, what he holds is up in his hands.
    own.update({ ...STILL, ...at, ...held }, held.rocketed ? 1 : 1 / TICK_HZ);
    scratch(v => own.draw(v, [0, EYE, 0], 0, 0, 0, color, []));
  };
  return [
    ...(role === ROLE.HUNTER
      ? [
          sliced(() => rounding(2, build)),
          sliced(() => hunterViewing(build)),
          () => void cannonVertices(),
          () => void postVertices(),
        ]
      : []),
    // The ninja's crossbow too, its string back and at rest (ninja/crossbow/held.ts).
    ...[{}, ...(role === ROLE.NINJA ? CROSSBOWS : [])].map(held =>
      sliced(function* () {
        const draw = () => drawn(held);
        for (const piece of asked(draw)) {
          yield;
          yield* piece();
        }
        yield;
        draw();
      }),
    ),
  ];
};
