// Where the bushes of the clearing stand (glade.ts plants them): no ray meets them, but a camera must see past them.

/** On the ground at (x, z), so wide round it, metres. */
export interface Bush {
  x: number;
  z: number;
  r: number;
}
/** None till the clearing is built. */
export const BUSHES: Bush[] = [];

/** How far into the leaves of `bushes` the way goes from the one who stands at (ax, az) to (bx, bz), metres, all of them together; not the leaves he is in. */
export const bushesOn = (
  [ax, az]: readonly [number, number],
  [bx, bz]: readonly [number, number],
  bushes: readonly Bush[] = BUSHES,
): number => {
  const far = Math.hypot(bx - ax, bz - az) || 1;
  const [dx, dz] = [(bx - ax) / far, (bz - az) / far];
  return bushes.reduce((n, { x, z, r }) => {
    const ahead = (x - ax) * dx + (z - az) * dz;
    const at = Math.min(far, Math.max(0.5, ahead));
    // Its longest leaves go a quarter past it.
    return n + Math.max(0, 1.25 * r - Math.hypot(x - ax - at * dx, z - az - at * dz));
  }, 0);
};
