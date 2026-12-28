// Which of the caves' brood is about to drop on him, as the last snapshot told it (CavesWire.diver, `dive`;
// docs/CAVES.md): what hang.ts plays its warning from. Outside the caves no one is.

let id = -1;
let left = 0;

/** The diver's id and the ticks left before it drops; none with `ticks` 0. */
export const setDive = (diver: number, ticks: number): void => {
  [id, left] = [diver, ticks];
};

/** The ticks before the player `who` drops, 0 when it warns of nothing. */
export const diveOf = (who: number): number => (who === id ? left : 0);
