// The rock behind him as the last frame had it: told by the caves' stage (scene.ts), read by what draws it (index.ts).
let at: number | undefined;

/** `t` seconds of the scene it falls in, Infinity once that is over; undefined: it is still up there. */
export const tellRock = (t: number | undefined): void => {
  at = t;
};
export const rockNow = (): number | undefined => at;
