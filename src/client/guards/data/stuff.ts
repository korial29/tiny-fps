// The stuff of the weapons of energy: the guards' halberd (halberd.ts), the Jarl's axe and claws (jarl/). Linear colours.

/**
 * What it is made of (the user, 2026-12-30: "I prefer to make it 'laser', to keep a technological and futuristic side"): a
 * gunmetal staff, lighter than the plates or it was lost before them, and blades of energy, "blood red rather than violet"
 * (the user, the same day), hot at the core. What is lit is painted (layer -2): it blooms, no light on the scene. The blades are blended over the frame (laser/).
 */
export const STUFF = {
  steel: [0.15, 0.155, 0.185],
  /** The staff between its grips, and the grips' own bands. */
  staff: [0.16, 0.165, 0.2],
  /** The steel by its edge, in its light. */
  lit: [0.27, 0.05, 0.06],
  grip: [0.05, 0.05, 0.062],
  /** The seams and the rings lit by the energy; its blades' own colours: data/laser.ts. */
  seam: [2, 0.12, 0.1],
  /** The same gone out. */
  spent: [0.035, 0.012, 0.014],
};
