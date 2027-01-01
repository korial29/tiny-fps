// A dead body's red burn as numbers (burns.ts times it, settled.ts tells when he lies still,
// dissolve() in grasp.ts and fz() in render/shader/vert.ts draw it).

/**
 * The user, 2026-12-31: a red disintegration when a character dies, the body not left long on the
 * screen. 2027-01-01: only once he is completely on the ground, 2 s after his death, or the ragdoll
 * is for nothing; and never melted into the scenery, as bodies were (stance.ts's sink).
 * Seconds: he lies until WAIT after his fall, and until he has settled (SETTLED) for HELD running;
 * one who never does (propped on a wall, hung on a ledge, falling in the void) burns at CAP. He
 * comes apart over BURN. After a staged death (a glory kill, an execution, a xeno's meal) he lies
 * REST at least once his killer is done with him, and CAP counts from then.
 */
export const EMBERS = { WAIT: 2, HELD: 0.15, CAP: 4.5, BURN: 0.8, REST: 0.35 };

/**
 * Completely on the ground: his trunk's joints, pelvis to head, within FLAT metres of height of one
 * another, the highest no more than LOW over his feet's floor when no ragdoll tells that he rests on
 * something, the trunk slower than TRUNK m/s and every joint than LIMBS.
 */
export const SETTLED = { FLAT: 0.45, LOW: 0.6, TRUNK: 0.5, LIMBS: 1 };

/**
 * How long a death's staging holds the burn back: ticks past a glory kill's last blow, his fall
 * over (LED.LIES, glory/data.ts); seconds an executed body takes to tip over and settle.
 */
export const STAGED = { GLORY: 60, SLAIN: 0.9 };

/**
 * What he burns in, hot red, going to dark red then black as he goes (unlit, it blooms): the rail
 * gun's bolt burns in ARC, violet. Last, the share of the burn over which he chars first, whatever
 * his colour: mixed straight into the red, a blue armour went through purple and pink (the user, 2027-01-01).
 */
export const RED = [1.5, 0.04, 0.02, 0.08];
/** How bright that red is in a charred body, before it glows. */
export const CHAR = 0.05;
