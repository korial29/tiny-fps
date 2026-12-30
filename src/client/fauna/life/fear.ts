// What frightens the animals: where the own player is, and the last loud noise near them. Nothing of anyone else.
export const createFear = () => {
  let [px, py, pz] = [0, 0, 0];
  let known = false;
  const f = {
    /** Where what frightens them most lately is: the own player's place, else the noise's. */
    x: 0,
    z: 0,
    near(x: number, y: number, z: number) {
      px = x;
      py = y;
      pz = z;
      known = true;
    },
    nobody() {
      known = false;
    },
    /** Metres from (x, y, z) to the own player: endless with none. Under a height of 3 m apart counts, over it more. */
    reach(x: number, y: number, z: number): number {
      if (!known) {
        return Infinity;
      }
      const d = Math.sqrt((x - px) ** 2 + (z - pz) ** 2) + 2 * Math.max(Math.abs(y - py) - 3, 0);
      if (d < 12) {
        f.x = px;
        f.z = pz;
      }
      return d;
    },
    within: (x: number, y: number, z: number, r: number): boolean => f.reach(x, y, z) < r,
  };
  return f;
};
export type Fear = ReturnType<typeof createFear>;
