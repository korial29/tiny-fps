/** A number as GLSL writes a float. */
export const f = (n: number) => (Number.isInteger(n) ? `${n}.` : `${+n.toFixed(5)}`);
