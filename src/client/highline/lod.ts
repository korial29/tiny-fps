// Highline's detail in two levels (highline/town.ts, render/detail/): what only shows up close
// (louvre slats and their frames, rivets, railings and steps, lamps, brackets, fan grilles) is drawn
// within DETAIL_NEAR of the eye; past it a few flat stand-ins take the place of some (a louvre's
// slats as one panel). The rest of the detail is drawn at every distance.

/** Metres from the eye within which the fine detail is drawn, and past which its stand-ins are. */
export const DETAIL_NEAR = 50;
/** Metres a tile of the fine detail or its stand-ins spans: the runs they are culled by. */
export const DETAIL_TILE = 16;
