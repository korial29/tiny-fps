// What is drawn around and over the moon level (docs/MOON.md), once, from fixed numbers and a
// hash: red's half (the dome and its windows, the tubes, the pad and its shuttle, masts, boulders) mirrored for blue, then the relief round the arena out over the crater wall, what
// stands on it, the stars and the Earth. Nothing here is collided with: shared/moon.ts has a ghost box
// under each piece a player can reach. Every part is lit paint
// (layer -1) or glow (layer -2: windows, lamps, stars, the Earth), but the relief and the small
// craters on the floor, in the floor's own stone, and the boulders, in basalt (TEX.ROCK).
export { HEAVENS, SKY } from './moonscape/constants';
export { PEBBLES, strewn } from './moonscape/pebbles';
export { RANGES, RANGE_COLS } from './moonscape/ranges';
export { heavens } from './moonscape/sky';
export { moonscape, moonscaping } from './moonscape/scene';
