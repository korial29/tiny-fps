// The trophy, tick by tick (the user, 2026-12-27: after a glory kill of DOOM Eternal): the killer's
// open left hand comes from the side and shuts on the foe's skull; he is hauled up by it onto his toes,
// his neck stretched and bared, his hands at the wrist that holds him. The steel comes in flat across
// the picture and rests on his throat for a beat; one draw across, and the head stays in the hand,
// held up face to face, while the body goes down on its knees and over. Then the hand lowers it out of
// the picture and lets it go. The katana's and the Hunter's blades' share all but the right arm (steel.ts).
// Places are [across, ahead, up] from the foe's feet, metres (the killer stands `near` before them);
// angles degrees (types.ts).
/** The hand is shut on his skull, and he is up on his toes. */
export const [GRAB, UP] = [25, 40];
/** The steel leaves the killer's side, and lies on his throat. */
export const [COMES, LAID] = [54, 65];
/** The draw starts, and is through his neck. */
export const [DRAW, THROUGH] = [82, 87];
/** The head starts down, and is let go of. */
export const [LOWER, DROP] = [108, 121];
/** The killer goes back to his own pose from here. */
export const LEAVES = 122;
/** The body is on its knees, and down. */
export const [KNEES, FALLS] = [103, 120];
