// The nets of light that moving water casts on what is under it (caustics), as every map's shader draws them: Landfall's
// shallows (landfall/water.ts GRAIN) and the caves' drowned tunnel (caves/dive/caustics.ts).

/**
 * GLSL: the sum of the creases of two noises that drift across each other, each 0 to 1 (T, the clock, in scope), so that
 * the net never repeats. `noise`: a function of the place, about -1 to 1, bright where it is 0; `turns`: the matrix each
 * is turned by; `p`: the place, warped; `k`: how thin the lines are.
 */
export const creases = (noise: string, turns: readonly [string, string], p: string, k: string) =>
  [`${turns[0]}*${p}*1.1+T*.14`, `${turns[1]}*${p}*1.7-T*.17`]
    .map(at => `pow(max(1.-abs(${noise}(${at})),0.),${k})`)
    .join('+');
