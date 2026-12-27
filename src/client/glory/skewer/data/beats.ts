// The run-through, tick by tick (the user, 2026-12-27: after a glory kill of DOOM Eternal): the katana
// drawn back at the killer's hip goes in under the foe's ribs, slanting up, and stands out of his
// upper back. He folds over the hilt and hangs there, his head by the killer's; then a boot comes
// up on him and throws him off the blade, back and away. Places are [across, ahead, up] from the
// foe's feet, metres (the killer stands at -1.3 ahead); angles degrees (types.ts).
/** The hilt back at the hip, the point on him, and the blade as deep as it goes. */
export const [COCK, POINT, STAB] = [21, 26, 31];
/** The boot leaves the floor, and lands on him. */
export const [LIFT, BOOT] = [70, 81];
/** The leg starts to push, he starts off the blade, and its point is out of him. */
export const [PUSH, OFF, OUT] = [84, 86, 94];
/** He is on the floor, and slides to a stop. */
export const [FALLS, STOPS] = [113, 124];
