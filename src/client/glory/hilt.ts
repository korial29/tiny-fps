// The katana in both hands of a move's killer (types.ts Hilt): the sword is keyed, or runs through
// the foe (Steel), and the arms are laid for it. Each hand closes round the grip turned about it as
// its own forearm comes, so that the wrists bend the least. Pure, no DOM.
import { C, S, TIP } from '../katana/constants';
import { axes, wrists } from '../katana/sword';
import { cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { frame } from '../gait/maths';
import { JOINT as J, solve } from '../rig';
import type { Pose, Quat } from '../rig';
import { along } from '../shape/vec';
import { HILT } from './data';
import { spot, way } from './figure';
import type { Stage } from './figure';
import { SABRE_TIP, sabreHand, sabreWrist } from './sabre/grip';
import { aimed, mark } from './steel';
import type { Foe, Hold } from './steel';
import { at } from './track';
import type { Move } from './types';

/** The right hand's grip and the blade's way at `e`: keyed on the stage `g`, or in the foe by the share he has of it. */
export const swordAt = (move: Move, e: number, g: Stage, foe: () => Foe): [Vec3, Vec3] => {
  const { hilt, steel } = move;
  const free = spot(g, at(hilt!.at, e));
  const [yaw, pitch] = at(hilt!.aim, e);
  const aim = aimed(g, yaw, pitch);
  const share = steel ? at(steel.on, e)[0] : 0;
  if (!steel || share <= 0) {
    return [free, aim];
  }
  const [to, through] = mark(steel, foe(), g, e);
  const f = unit(mix(aim, through, share));
  const long = hilt!.lean ? SABRE_TIP : TIP;
  return [mix(free, along(to, through, at(steel.tip, e)[0] - long), share), f];
};

/**
 * A hand's turn round a grip that runs along `f`, its forearm along `v`: the fingers as near the
 * forearm's line as the grip's slant in the hand lets them (katana/sword.ts axes()).
 */
const closed = (f: Vec3, v: Vec3): Quat => {
  const n = unit(sub(v, f.map(c => c * dot(v, f)) as Vec3));
  const fingers = f.map((c, i) => S * c + C * n[i]) as Vec3;
  const thumb = f.map((c, i) => C * c - S * n[i]) as Vec3;
  return frame(cross(fingers, thumb), fingers);
};

/** The pose `lay` makes of both arms' holds, the hands closed on the sword as it is at `e`. */
export const wield = (
  move: Move,
  e: number,
  g: Stage,
  foe: () => Foe,
  lay: (right?: Hold, left?: Hold) => Pose,
): Pose => {
  const [hold, f] = swordAt(move, e, g, foe);
  const both = at(move.hilt!.left, e)[0];
  const lean = move.hilt!.lean && at(move.hilt!.lean, e)[0];
  /** The forearms' lines, right and left: first as if both came from behind him. */
  let lines: Vec3[] = [way(g, [-0.4, 1, 0]), way(g, [0.4, 1, 0])];
  let q: Pose | undefined;
  for (let n = 0; n < HILT.PASSES; n++) {
    const [right, left] = lines.map((v, i): Hold => {
      if (lean !== undefined) {
        const q = sabreHand(f, v, lean);
        return [sabreWrist(hold, q), +!i, undefined, q];
      }
      const turned = closed(f, v);
      return [wrists(hold, axes(turned))[i], i ? both : 1, undefined, turned];
    });
    q = lay(right, both > 0 ? left : undefined);
    const { pos } = solve(q);
    lines = [
      unit(sub(pos[J.HAND_R], pos[J.FOREARM_R])),
      unit(sub(pos[J.HAND_L], pos[J.FOREARM_L])),
    ];
  }
  return q!;
};
