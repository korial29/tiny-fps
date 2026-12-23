/**
 * The length of (x, z), the same to the last bit in every browser and in Node: Math.hypot() is not,
 * so a map drawn from a seed on both sides of a network (gen/open/) never measures with it.
 */
export const far = (x: number, z: number): number => Math.sqrt(x * x + z * z);
