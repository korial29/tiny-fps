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

/** A shot's laser side: a soft tone falling behind the crack, and air falling with it. */
export interface Beam {
  late: number;
  /** Where the tone starts and settles, Hz, and how fast. */
  hz: readonly [from: number, to: number];
  fall: number;
  /** Its tones, multiples of it, and how loud: a quieter one beside the first, for its width. */
  tones: readonly (readonly [ratio: number, vol: number])[];
  env: readonly [rise: number, tau: number];
  /** The air: its band's middle from and to, Hz, and its sharpness. */
  air: {
    hz: readonly [from: number, to: number];
    q: number;
    env: readonly [rise: number, tau: number];
    vol: number;
  };
  /** Over this it is shut in, Hz. */
  top: number;
  /** The beam's level, and what the gun gives up for it: the two are as loud as the gun was alone. */
  vol: number;
  gun: number;
}

export interface Recipe {
  /**
   * How hard it is driven into the soft saturation: a microphone, an ear, near a gun. The shots' alone:
   * without it the sound comes out as summed, clean (the user, 2026-12-30: the reloads saturated).
   */
  drive?: number;
  /** Its level: at most 1 once saturated, what the sum is multiplied by when it is clean. */
  vol: number;
  secs: number;
  blasts?: readonly Blast[];
  noise?: readonly Noise[];
  struck?: readonly Struck[];
  echoes?: readonly Echo[];
  /** The laser side of a shot (beam.ts). */
  beam?: Beam;
}

/** A reload in the three moments the animation gives it (gun/data/reload.ts Steps): `slide`, `brought`, `home`. */
export interface Reload {
  out: Recipe;
  into: Recipe;
  home: Recipe;
}
