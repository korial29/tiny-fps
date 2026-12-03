// The face in the HUD (the user, 2026-11-09: an expressive pixel face as in DOOM, with as many
// sprites and the same behaviour, its own look): a shaved runner with an earpiece, 24 by 29 pixels,
// drawn in code. 42 frames: 5 levels of wounds by 8 expressions (looking ahead, left and right,
// turned left and right toward a hit, an ouch, a grin, a rage), a glow for the flag carrier and the
// dead face; then 15 more, the 5 levels by the three expressions the runners' faces have and DOOM's
// had not (expression.ts): effort, focus, a shout. mood() picks the frame from what happens to the
// player.

export * from './face/constants';
export * from './face/hunter';
export * from './face/beast';
export * from './face/sprite';
export * from './face/mood';
