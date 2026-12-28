// What the game tells the marks of its shots (marks/, a lazy chunk: only this file is read outside it).
import type { Vec3 } from '../mesh';

/** What struck the world: a column of data.ts LEFT. */
export const STRUCK = {
  /** A pistol's or a vehicle's ball, the katana's arc of energy: hot plasma. */
  PLASMA: 0,
  /** A laser rifle's, a bunker gun's or the shoulder cannon's. */
  LASER: 1,
  /** The Tesla gun's bolt, where it plays on a face. */
  TESLA: 2,
  /** The flak shotgun's shards (one barrel) and pellets (both). */
  SHARD: 3,
  PELLET: 4,
  /** Steel thrown or shot: a shuriken, an arrow, a harpoon, the Hunter's disc. */
  STEEL: 5,
} as const;

/** The marks laid on a map, told of each hit (Tracer.marks). */
export interface Marks {
  /** A shot of kind `by` (STRUCK) burst at `at`, flying along `way`; `size` times as big a mark. Nothing where no face is near. */
  hit(by: number, at: Vec3, way: Vec3, size?: number): void;
  /** An explosion at `at`: soot on the faces round it, out to `r` metres. */
  boom(at: Vec3, r: number): void;
  /** Ages them all by dt seconds. */
  update(dt: number): void;
}
