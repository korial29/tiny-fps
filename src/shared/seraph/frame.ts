// Seraphfall's frame (docs/SERAPH.md): where the body hangs, the heights of its three routes and
// the numbers every piece and every agent agrees on. Only + - * /: the host and the clients build
// the same boxes from it.

/**
 * The seraph lies face down, its spine along x on the centre line z = MID, its wings spread along
 * z: red's wing is z > MID, blue's is its twin. Across x: `tail` is where the body ends behind,
 * `chest` the middle of the ribcage (the heart is under it), `head` where the skull starts, `crown`
 * the far side of the halo. Nothing is walked outside x 0 to `wide`.
 */
export const FRAME = { wide: 80, tail: 12, chest: 40, head: 60, crown: 76 };

/**
 * Heights, metres. `hell` is where the walls and the blade end. `crust` is Hell's floor of rock
 * (hell.ts), 8 m under the Chains: a jump off the route lands on it unhurt; `lava` is the river of
 * fire across the centre line, the one gap in it, which kills a metre under its surface
 * (WorldDef.floor). No top of the body is lower than `keel`, the sword's guard. `low`, `mid` and `high` are the heights the three routes cross the centre line at:
 * under the body on the chains, through the ribcage, over the back. `perch` is a camp's floor at a
 * wing tip, `halo` the top of the ring, `ichor` the surface of the heart's basin (WorldDef.water).
 */
export const LEVEL = {
  hell: -30,
  lava: -15.5,
  crust: -14,
  keel: -8,
  low: -4,
  ichor: 8,
  mid: 12,
  perch: 16,
  high: 22,
  halo: 31,
};

/**
 * A wing, red's: its shoulder joins the body at z = `root`, its perch (the camp, the flag) ends at
 * z = `tip`, and the map's ghost wall stands at z = `edge`. The flag stands at `flag` (x, z) on the
 * perch.
 */
export const WING = { root: 112, tip: 192, edge: 198, flag: [40, 184] };

/**
 * What the passages are sized against (src/shared/constants/, measured by the physics tests): a
 * plain sprint jump clears `jump` metres and not `far`; `dash` needs a dash or a second jump, `run`
 * a wall-run and a dash. A ledge is caught at most `grab` over the feet at the top of a jump; a
 * fall of more than `hurt` costs health, so no route asks for one. A slide fits under `slot`.
 */
export const REACH = { jump: 4.2, far: 8, dash: 11, run: 17, grab: 2.2, hurt: 9, slot: 1.2 };

/** Two faces a runner kicks between, climbing: how far apart they stand (the Quill, the ribs). */
export const KICK = { quill: 3.5, ribs: 5 };

/**
 * The three routes leave the perch by its front edge in three lanes across x, red's: the Chains'
 * stair nearest the tail, the Ribs' bone on the chest's line, the Halo's feathers nearest the head.
 * Each is [x0, x1].
 */
export const LANE = { chains: [26, 30], ribs: [36, 44], halo: [52, 58] };

/** The perch, red's: [x0, x1] and [z0, z1]; its top is LEVEL.perch. */
export const PERCH = { x: [22, 62], z: [176, 192] };

/** The torso between the wings: the back's slab (the Halo's floor) and the sternum (the Ribs'), half-widths along z. */
export const TORSO = { back: [28, 60], half: 11, sternum: [34, 48], breast: 4 };
