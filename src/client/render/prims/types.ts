import type { Vec3 } from '../../mesh';

/** What a primitive hands a vertex writer: the position, the normal, then the texture run `u` along the shape and the height `y` or the lid's own horizontal point. */
export type Put = (p: Vec3, n: Vec3, u: number, v: number, lid: boolean) => void;

/** Receives one triangle of corners of any type (a point, or a point with its texture coordinates). */
export type TriOf<T> = (a: T, b: T, c: T) => void;

/** Receives a flat face of 4 corners in order round it, with the normal it faces along. */
export type FaceOf = (q: Vec3[], n: Vec3) => void;
