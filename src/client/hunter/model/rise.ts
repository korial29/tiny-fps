// Lift the knee and pelvis from a planted foot; ease the rise out under the ribs.
// The derivative of the same curve transforms the normals of the fitted kit.
export function legRise(y: number): [number, number] {
  if (y <= 0.085 || y >= 1.4) {
    return [0, 0];
  }
  if (y < 0.94) {
    const t = (y - 0.085) / 0.855;
    return [0.08 * t, 0.08 / 0.855];
  }
  if (y <= 1.04) {
    return [0.08, 0];
  }
  const t = (y - 1.04) / 0.36;
  return [0.08 * (1 - t * t * (3 - 2 * t)), (-0.08 * 6 * t * (1 - t)) / 0.36];
}
/** How much of the trunk's skin at `x` rises: the relaxed arms hang alongside it. */
export const trunkShare = (x: number) => Math.min(1, Math.max(0, (0.31 - Math.abs(x)) / 0.055));
