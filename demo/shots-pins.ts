// Fixed poses the shots harness lays over the drawn runner (cfg.pin, Renderer.pin()): a body posed
// for a picture traced by scripts/art/, not a move of the game. Each joint named is given its own
// rotation from its rest (rig.ts), turns about its parent's axes applied left to right; the joints
// not named keep the gait's.
import { IDENTITY, JOINT as J, axis, mul } from '../src/client/rig';
import type { Pose, Quat } from '../src/client/rig';

type Turn = ['x' | 'y' | 'z', number];

const AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as const;
const DEG = Math.PI / 180;

const turns = (...ts: Turn[]): Quat =>
  ts.reduce<Quat>((q, [a, d]) => mul(q, axis([...AXES[a]], d * DEG)), [...IDENTITY] as Quat);

const UPRIGHT = [J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.HEAD];

const PINS: Record<string, Partial<Record<number, Quat>>> = {
  // The Krigare advisor of the conquest's briefing (scripts/art/conquest/adv_krigare.py,
  // 2026-12-16): square to the camera behind a war table, the left forearm laid forward on it,
  // the right arm raised from the shoulder, its forearm upright and the claw beside his head.
  wartable: {
    ...Object.fromEntries(UPRIGHT.map(j => [j, turns()])),
    [J.CLAVICLE_R]: turns(['z', 8]),
    [J.ARM_R]: turns(['z', 70], ['y', -90]),
    [J.FOREARM_R]: turns(['x', 110]),
    [J.HAND_R]: turns(),
    [J.ARM_L]: turns(['z', -12], ['x', 25], ['y', -40]),
    [J.FOREARM_L]: turns(['x', 85], ['y', 90]),
    [J.HAND_L]: turns(),
  },
  // The Terran advisor (scripts/art/conquest/adv_terran.py, 2026-12-16): the gait's bust, but the
  // right arm out from his side, the elbow bent above the table's edge, the forearm down at a
  // slant to a vertical fist planted on the table, little finger down, thumb on top, its
  // knuckles out to the globe and the curled fingers in to his body (the user, 2026-12-16).
  terran: {
    [J.ARM_R]: turns(['x', -30], ['z', 65], ['y', 70]),
    [J.FOREARM_R]: turns(['z', 125]),
    [J.HAND_R]: turns(['y', 180]),
  },
  // The Hyoko advisor (scripts/art/conquest/adv_hyoko.py, 2026-12-16): the gait's bust, but the
  // right arm reaching ahead and down, the fist round the scroll's near roller.
  hyoko: {
    [J.ARM_R]: turns(['x', 72], ['z', 4]),
    [J.FOREARM_R]: turns(['x', 32]),
    [J.HAND_R]: turns(['z', 20]),
  },
};

/** The pin named `name`: the pose with its joints' rotations replaced. */
export const pinOf = (name: string): ((pose: Pose) => Pose) => {
  const pin = PINS[name];
  if (!pin) {
    throw new Error(`unknown pin ${name}; known: ${Object.keys(PINS).join(', ')}`);
  }
  return pose => ({ ...pose, rot: pose.rot.map((q, j) => pin[j] ?? q) });
};
