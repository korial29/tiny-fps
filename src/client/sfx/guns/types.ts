// What a gun's sound is made of (data/), rendered by render.ts. Times and lengths in seconds, a
// decay `tau` the time to fall by 8.7 dB, volumes as they go into the saturation (Recipe.drive).

/** Air: noise through a real filter (white, not synth.ts's held noise, which sounds of a console). */
export interface Noise {
  late?: number;
  /** The filter's centre or corner as it starts, and where it settles as the noise dies. */
  hz: number | readonly [from: number, to: number];
  /** What the filter keeps; `band` when not given. */
  keep?: 'low' | 'band' | 'high';
  q?: number;
  /** Up over `rise` (0: at once), held for `hold`, then dying by `tau`. */
  rise?: number;
  hold?: number;
  tau: number;
  vol: number;
  /** How much it catches and lets go, 0 (smooth) to 1: two things rubbing. */
  grit?: number;
  /** Sparks a second, at random, in place of the even noise: a discharge. */
  sparks?: number;
}

/** A blast wave (Friedlander's): at its top at once, under the air's pressure after `len`, then back. */
export type Blast = readonly [late: number, len: number, vol: number];

/** A piece struck: its modes, dying each by its tau, at frequencies that share no root (no note). */
export interface Struck {
  late?: number;
  vol: number;
  modes: readonly (readonly [hz: number, tau: number, vol: number])[];
}

/** The whole sound thrown back by something: how late, how loud, and the highs that are left of it. */
export type Echo = readonly [late: number, vol: number, hz: number];

export interface Recipe {
  /** How hard it is driven into the soft saturation: a microphone, an ear, near a gun. */
  drive: number;
  /** Its level once saturated, at most 1. */
  vol: number;
  secs: number;
  blasts?: readonly Blast[];
  noise?: readonly Noise[];
  struck?: readonly Struck[];
  echoes?: readonly Echo[];
}

/** A reload in the three moments the animation gives it (gun/data/reload.ts Steps): `slide`, `brought`, `home`. */
export interface Reload {
  out: Recipe;
  into: Recipe;
  home: Recipe;
}

/** A direction for the marine's two guns. */
export interface GunSet {
  pistol: Recipe;
  rifle: Recipe;
  pistolReload: Reload;
  rifleReload: Reload;
  /**
   * What each is played at, dB over the weapons' bus (LEVELS in ../audio.ts), for the own guns: as loud
   * as the sounds they are proposed for were in the mix of 2026-12-30 (K-weighted).
   */
  db: { pistol: number; rifle: number; pistolReload: number; rifleReload: number };
}
