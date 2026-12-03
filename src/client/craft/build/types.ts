import type { Vec3 } from '../../mesh';

/** What each part of the body writes to: the mesh that keeps its colours, the team's white one, and the level of detail. */
export type Build = { o: number[]; t: number[]; lod: number };

/** The canopy's frame: its front and rear arches and the windscreen's feet. */
export type Frame = { front: Vec3[]; rear: Vec3[]; foot: Vec3[] };
