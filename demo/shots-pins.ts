// Fixed poses the shots harness lays over the drawn runner (cfg.pin, Renderer.pin()): a body posed
// for a picture traced by scripts/art/, not a move of the game. Each joint named is given its own
// rotation from its rest (rig.ts), turns about its parent's axes applied left to right; the joints
// not named keep the gait's.
import { IDENTITY, JOINT as J, axis, mul, slerp } from '../src/client/rig';
import type { Pose, Quat } from '../src/client/rig';

type Turn = ['x' | 'y' | 'z', number];

const AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as const;
const DEG = Math.PI / 180;

const turns = (...ts: Turn[]): Quat =>
  ts.reduce<Quat>((q, [a, d]) => mul(q, axis([...AXES[a]], d * DEG)), [...IDENTITY] as Quat);

const UPRIGHT = [J.PELVIS, J.SPINE, J.CHEST, J.NECK, J.HEAD];

const PINS: Record<string, Partial<Record<number, Quat>>> = {
  // The Krigare advisor of the conquest's briefing (drawn 2026-12-16,
  // a given picture since 2026-12-24, given.py): square to the camera behind a war table, the left forearm laid forward on it,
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
  // The Terran advisor (drawn 2026-12-16, a given picture
  // since 2026-12-24, given.py): the gait's bust, but the
  // right arm out from his side, the elbow bent above the table's edge, the forearm down at a
  // slant to a vertical fist planted on the table, little finger down, thumb on top, its
  // knuckles out to the globe and the curled fingers in to his body (the user, 2026-12-16).
  terran: {
    [J.ARM_R]: turns(['x', -30], ['z', 65], ['y', 70]),
    [J.FOREARM_R]: turns(['z', 125]),
    [J.HAND_R]: turns(['y', 180]),
  },
  // The Hyoko advisor (drawn 2026-12-16, a given picture
  // since 2026-12-24, given.py): the gait's bust, but the
  // right arm reaching ahead and down, the fist round the scroll's near roller.
  hyoko: {
    [J.ARM_R]: turns(['x', 72], ['z', 4]),
    [J.FOREARM_R]: turns(['x', 32]),
    [J.HAND_R]: turns(['z', 20]),
  },
  // The conquest's victory scenes (scripts/art/conquest/victory*.py, 2026-12-20). The fallen
  // Dictator on his right knee, the left foot planted, bowed, his right fist on the floor and his
  // left on his knee.
  kneel: {
    [J.PELVIS]: turns(),
    [J.SPINE]: turns(['x', -14]),
    [J.CHEST]: turns(['x', -12]),
    [J.NECK]: turns(['x', -12]),
    [J.HEAD]: turns(['x', -22]),
    [J.THIGH_L]: turns(['x', 80]),
    [J.SHIN_L]: turns(['x', -85]),
    [J.FOOT_L]: turns(),
    [J.THIGH_R]: turns(['x', -5]),
    [J.SHIN_R]: turns(['x', -85]),
    [J.FOOT_R]: turns(['x', 40]),
    [J.ARM_R]: turns(['x', 30], ['z', -10]),
    [J.FOREARM_R]: turns(['x', 10]),
    [J.HAND_R]: turns(),
    [J.ARM_L]: turns(['x', 35], ['z', 10]),
    [J.FOREARM_L]: turns(['x', 50]),
    [J.HAND_L]: turns(),
  },
  // A marine raising the banner: the right arm straight up, its fist round the pole.
  banner: {
    [J.ARM_R]: turns(['z', 165]),
    [J.FOREARM_R]: turns(['x', 10]),
    [J.HAND_R]: turns(),
  },
  // The Krigare chief on the throne: seated, the knees apart, the left forearm on the armrest, the
  // right arm raised, its fist up.
  seated: {
    ...Object.fromEntries(UPRIGHT.map(j => [j, turns()])),
    [J.THIGH_L]: turns(['x', 88], ['z', -12]),
    [J.SHIN_L]: turns(['x', -84]),
    [J.FOOT_L]: turns(),
    [J.THIGH_R]: turns(['x', 88], ['z', 12]),
    [J.SHIN_R]: turns(['x', -80]),
    [J.FOOT_R]: turns(),
    [J.ARM_R]: turns(['z', 150]),
    [J.FOREARM_R]: turns(['x', 20]),
    [J.HAND_R]: turns(),
    [J.ARM_L]: turns(['z', -18], ['x', 10]),
    [J.FOREARM_L]: turns(['x', 80]),
    [J.HAND_L]: turns(),
  },
  // The Hyoko master, calm, his blade lowered: the right arm down at his side, a little ahead,
  // the left arm hanging, the body upright.
  lowered: {
    ...Object.fromEntries(UPRIGHT.map(j => [j, turns()])),
    [J.ARM_R]: turns(['x', 12], ['z', -8]),
    [J.FOREARM_R]: turns(['x', 22]),
    [J.HAND_R]: turns(['x', -55]),
    [J.ARM_L]: turns(['x', 4], ['z', 6]),
    [J.FOREARM_L]: turns(['x', 12]),
    [J.HAND_L]: turns(),
  },
};

// The chief pumping his raised claw (the animated victory, 2026-12-21): the seated pose with the
// right arm coming down by degrees from pump0, the picture's own, to the elbow at the shoulder's
// height, the forearm bending up over it, its gauntlet and fist facing us. The shoulder blade
// carries a third of the lift, as a body's does: with the clavicle left flat (pin seated) the arm
// turned over at the joint and its deltoid hung at the ribs (the user: "le bras est trop bas").
// `clavicle` and `arm` from hanging to straight up, `bend` at the elbow, in degrees.
const pump = (clavicle: number, arm: number, bend: number): Partial<Record<number, Quat>> => ({
  ...PINS.seated,
  [J.CLAVICLE_R]: turns(['z', clavicle]),
  [J.ARM_R]: turns(['z', arm], ['y', -60]),
  [J.FOREARM_R]: turns(['x', bend], ['y', 60]),
});
Object.assign(PINS, {
  pump0: pump(31, 78, 45),
  pump1: pump(29, 73, 57),
  pump2: pump(26, 66, 72),
  pump3: pump(21, 58, 89),
});

// The Terran victory's marines (animated, 2026-12-21), standing: the raised fist pumped, fist0 the top, and
// the bearer's hand on the banner's pole, his elbow bent. The clavicle lifts with the arm as the
// chief's: in pin banner the arm left the body at the neck, the pauldron hanging beside it.
const fist = (clavicle: number, arm: number, bend: number): Partial<Record<number, Quat>> => ({
  [J.CLAVICLE_R]: turns(['z', clavicle]),
  [J.ARM_R]: turns(['z', arm], ['y', -60]),
  [J.FOREARM_R]: turns(['x', bend], ['y', 60]),
});
Object.assign(PINS, {
  fist0: fist(31, 124, 10),
  fist1: fist(29, 110, 32),
  fist2: fist(26, 94, 56),
  fist3: fist(22, 78, 82),
  bearer: fist(28, 92, 84),
});

// A head turned on a still bust (2027-01-01: the jaw and the neck under a twist): 60 degrees to his left
// (`l`) or right (`r`), then looking up, down or tilted over, the neck taking 0.44 of it as the
// landing's leader's does (assault/leader/pose.ts).
const look = (yaw: number, up = 0, tilt = 0): Partial<Record<number, Quat>> => {
  const q = turns(['z', tilt], ['x', up], ['y', yaw]);
  const neck = slerp(turns(), q, 0.44);
  return {
    ...Object.fromEntries(UPRIGHT.map(j => [j, turns()])),
    [J.NECK]: neck,
    [J.HEAD]: mul([-neck[0], -neck[1], -neck[2], neck[3]], q),
  };
};
Object.assign(PINS, {
  ahead: look(0),
  lookl: look(60),
  lookr: look(-60),
  looklup: look(60, 25),
  lookldown: look(60, -25),
  lookltilt: look(60, 0, 15),
  lookrup: look(-60, 25),
  lookrdown: look(-60, -25),
});

/** The pin named `name`: the pose with its joints' rotations replaced. */
export const pinOf = (name: string): ((pose: Pose) => Pose) => {
  const pin = PINS[name];
  if (!pin) {
    throw new Error(`unknown pin ${name}; known: ${Object.keys(PINS).join(', ')}`);
  }
  return pose => ({ ...pose, rot: pose.rot.map((q, j) => pin[j] ?? q) });
};
