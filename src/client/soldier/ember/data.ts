// A dead body's red burn as numbers (burns.ts times it, dissolve() in grasp.ts and fz() in
// render/shader/vert.ts draw it).

/**
 * The user, 2026-12-31: a red disintegration when a character dies, the body not left long on the
 * screen. Seconds from his fall: he falls limp until FALL, then comes apart over BURN, all gone at
 * 1.7 s. After a staged death (a glory kill, an execution, a xeno's meal) he lies REST once his
 * killer is done with him.
 */
export const EMBERS = { FALL: 0.9, BURN: 0.8, REST: 0.35 };

/**
 * How long a death's staging holds the burn back: ticks past a glory kill's last blow, his fall
 * over (LED.LIES, glory/data.ts); seconds an executed body takes to tip over and settle.
 */
export const STAGED = { GLORY: 60, SLAIN: 0.9 };

/** What he burns in, hot red, going to dark red then black as he goes (unlit, it blooms): the rail gun's bolt burns in ARC, violet. */
export const RED = [1.5, 0.04, 0.02];
