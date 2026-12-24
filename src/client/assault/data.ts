// The bunkers' laser machine guns as drawn (gunpost.ts, issues #961 and #963): how they glow, droop
// and fade. The model's own numbers are in gun/data.ts.

/** How bright the emitters glow cold, and how much more at full heat (GunHeat.heat / GUN_HEAT). */
export const GLOW_COLD = 0.6;
export const GLOW_HOT = 2.4;

/** The pitch an unmanned gun droops to, radians. */
export const DROOP = -0.12;

/** Beyond this from the eye a gun is not drawn, metres. */
export const FAR = 140;

/**
 * The gun's kick in its gunner's own eyes, a bolt (shake.ts; the user, 2026-12-23: a slight one;
 * 2026-12-24: "almost no feedback", so about three times as strong): the
 * whole gun `back` metres, the muzzles of one barrel then of the other `stroke` metres into their jacket
 * (the user: "the barrel that retracts, now the left tube, now the right"; everybody's guns), the eye thrown `eye` metres, the view rolled `roll` radians and widened `fov`
 * degrees, all settling at `settle` (1 / s); `zoomed` of it at full zoom, but for the gun's. A rise of
 * the heat counts as firing for `hold` seconds, `far` for the others' guns, whose heat comes by snapshots.
 */
export const SHAKE = {
  back: 0.05,
  stroke: 0.2,
  eye: 0.014,
  roll: 0.013,
  fov: 1.1,
  settle: 18,
  zoomed: 0.5,
  hold: 0.05,
  far: 0.15,
};

/**
 * The guns heard (report.ts): the own and another's dB over the sound's level, the share its pitch
 * wanders by a shot, the seconds without a bolt that end a burst (two bolts are 0.083 s apart), and the overheat's steam, dB.
 */
export const REPORT = { db: [0, 2], drift: 0.04, over: 0.14, steam: 2 };
