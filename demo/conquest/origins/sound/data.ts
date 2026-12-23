// The faction pick's sounds (the user, 2026-12-23: "a little vrrrrr when the view climbs to see
// the planet, like wind"): their tuned numbers. Their timing is not here: it is read off the
// animation's own steps (timeline.ts), so a step that moves takes its sound along.

/** Samples a second: nothing here is heard over 8 kHz, and half the usual rate builds twice as fast. */
export const SOUND_RATE = 22050;

/** The air rushing past as the view climbs: noise through a band that sweeps up with it. */
export const AIR = {
  /** The band's centre (Hz) at rest, and how many octaves over it the climb takes it. */
  hz: 170,
  octaves: 2.5,
  /** The share of the sweep that follows the height reached; the rest follows the speed. */
  height: 0.55,
  /** The band's sharpness: wide, a wind and not a whistle. */
  q: 0.9,
  /** Loudness against the view's speed (1 at its fastest): over 1, it swells late and settles early. */
  curve: 1.2,
  amp: 1.9,
} as const;

/** The "vrrr" under it: low noise that flutters. Noise and not a note: it cannot clash with the theme. */
export const RUMBLE = {
  /** Its band (Hz) at rest and at full speed; over 100 Hz there, for a laptop's speakers. */
  hz: [75, 135],
  q: 1.6,
  curve: 0.9,
  amp: 1.5,
  /** The flutter's beats a second, at rest and at full speed, and how deep it cuts (0 to 1). */
  beat: [11, 24],
  depth: 0.9,
  /** The flutter's share heard in the air. */
  air: 0.7,
  /** How unevenly it beats, as a share of its rate. */
  uneven: 0.2,
} as const;

/** The picked emblem's slide to its place: a slab dragged over stone, and the knock that frees it. */
export const SLIDE = {
  hz: [210, 340],
  q: 1.3,
  curve: 1,
  amp: 3,
  /** The grain: catches a second at full speed, and how deep each cuts. */
  grain: 38,
  depth: 0.75,
  knock: { hz: 150, to: 88, fall: 0.03, decay: 0.055, amp: 0.65 },
} as const;

/** The world coming to rest: one low, round breath, over before the narrator speaks. */
export const SETTLE = {
  /** It starts once the climb has come this far (0 to 1). */
  climb: 0.965,
  hz: 118,
  to: 82,
  fall: 0.25,
  attack: 0.07,
  decay: 0.2,
  amp: 0.5,
} as const;

/** The way back's loudness against the way there. */
export const BACK = 0.8;

/** The tick on an emblem under the pointer: a fingertip on stone. */
export const TICK = {
  length: 0.09,
  body: { hz: 420, to: 300, fall: 0.012, decay: 0.014, amp: 0.5 },
  grit: { hz: 1500, q: 0.8, decay: 0.006, amp: 0.65 },
  /** Its peak. */
  peak: 0.16,
} as const;
/** Seconds the pointer rests on an emblem before its tick: one that sweeps past makes none. */
export const REST = 0.07;

/** The looks at the timeline built in one go: about a third of a second of sound, a few ms. */
export const SLICE = 120;

/** The seconds over which a trip's last samples fade to nothing. */
export const TAIL = 0.15;
/** The peak the way there is scaled to, over the effects' level. */
export const PEAK = 0.4;

/** The time constant (s) of the fade that cuts a sound, and of the one that takes it up midway. */
export const CUT = 0.03;
/** Seconds between the sound and the picture past which the sound catches up (a tab left, a freeze). */
export const DRIFT = 0.25;
