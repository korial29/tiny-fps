// What the renderer and the match know of the fauna (fauna/, a lazy chunk: only this file is read outside it).

/** How many of each a level of detail has (details/data.ts): in the air, standing about, on the sand, in the undergrowth. */
export interface FaunaBudget {
  flying: number;
  standing: number;
  crabs: number;
  butterflies: number;
}

/** Metres within which the animals mind a noise: the own shot, a shot's burst, an explosion. */
export const HEARD = { shot: 22, burst: 9, boom: 40 } as const;

/** The kinds, in the order they are drawn. */
export const KINDS = ['gull', 'crab', 'butterfly'] as const;
export type Kind = (typeof KINDS)[number];

/** A map's animals, as the match tells them what may startle them. */
export interface Fauna {
  /**
   * Where the own player is (his feet), or nowhere (dead, watching, no player): the only runner they ever fear.
   * Never told another's place, they give nobody away.
   */
  near(x: number, y: number, z: number): void;
  nobody(): void;
  /** A loud noise this client draws at `x`, `y`, `z`: a shot's burst or an explosion, feared within `r` metres. */
  stir(x: number, y: number, z: number, r: number): void;
  /** Where the i-th of a kind is, for the harness and the tests. */
  at(kind: Kind, i: number): readonly [number, number, number];
}
