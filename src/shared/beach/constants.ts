// Landfall's shared constants and types (docs/BEACH.md), imported by every piece of the map.
import { TEAM_TINT } from '../map';
import { TEX } from '../types';

export type Vec3 = [number, number, number];
export type V3 = Vec3;

/** The beach is 250 m long: a point at z has its twin at ZED - z. */
export const ZED = 250;
export const MID = ZED / 2;
export const [RED, BLUE] = TEAM_TINT;
export const { METAL, STEEL, PAINT, WOOD, STONE, GRATE } = TEX;
export const ORANGE: Vec3 = [1, 0.42, 0.08];
export const YELLOW: Vec3 = [0.95, 0.75, 0.1];
