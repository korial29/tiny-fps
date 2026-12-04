import { PLAYER_R } from '../constants/core';

/** Metres a second a bot is taken to run, for the costs. */
export const PACE = 7;
/** Seconds added to a jump, and to a jump that wants a dash, a double jump or a wall-run. */
export const LEAP = 0.5;
export const TRICK = 1.5;
/** Seconds added to a drop and to a jump onto a box. */
export const DOWN = 0.3;
export const HOP_COST = 1;
/** Seconds added to a way under something low: crouched, and slowly past the first metres. */
export const DUCK_COST = 2;
/** The highest box a body jumps onto standing (a standing jump lands on 1.7 m), and the floor it wants behind the edge. */
export const HOP = 1.6;
export const HOP_DEPTH = 2.5;
/**
 * The highest edge a body pulls itself up onto from a jump (Landfall's crates under the holes of
 * its decks: 2.75 m), how far past the edge it comes to stand, the metres short of the edge it
 * jumps from (its head clear of the floor it climbs to) and the seconds it takes.
 */
export const PULL = 2.8;
export const ONTO = 0.75;
export const RUN_UP = 0.9;
export const PULL_COST = 2;
/** Metres past an edge a drop's point is, on the lower floor. */
export const OVER = 0.6;
/** Metres inside a lower floor's edge where what is over it is looked at. */
export const INSIDE = 0.3;
/** The most a body drops onto any floor; past it, it wants SPAN metres of floor ahead to come down on at a run. */
export const DROP = 2;
export const SPAN = 4;
/** Seconds added to a crossing of a route the bot does not prefer: the bridge's rectangles, a jump's first link. */
export const AREA = 20;
/** The widest crack two rectangles are joined across: a drop's, where the higher's edge is a body's radius off the lower. */
export const PORTAL = PLAYER_R + 0.1;
/** Metres a wall is kept off: the body's radius and a little. */
export const KEEP = PLAYER_R + 0.05;
/** Metres back along a jump's way a bot comes at its take-off from. */
export const RUN_IN = 3;
/** Metres the ends of a portal are drawn in, at most. */
export const EDGE = 0.7;
/** Metres over the kill floor a bot keeps its feet: deeper water (Landfall's lagoon) is no floor. */
export const WADE = 0.3;
/** The relief's squares merged into a rectangle at most, a side. */
export const MERGE = 8;
/** Metres of grid cell. */
export const CELL = 4;
/** A link of a route the bot does not prefer costs this many times more, one of its own as many times less. */
export const OTHER = 3;

/** Landfall's floors on the wreck's line higher than this are the high road's: the deck over the hold, the gallery, the backs. */
export const HIGH_ROAD = 4;
