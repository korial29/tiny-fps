import { SOUND } from '../sfx/sounds';

/** The sound of each cue of a swap (CUES): the ninja's, the rail gun's, the pistol's, then the rifle's. */
export const RELOADS = [
  [SOUND.EJECT, SOUND.CLICK],
  [SOUND.POP, SOUND.SCREW, SOUND.SCREW, SOUND.SCREW],
  [SOUND.EJECT, SOUND.CLICK],
  [SOUND.EJECT, SOUND.CLICK],
];

/** How fast the rail gun's boot plays: at the 1.4 its press comes sooner by (pressAt()), its last tone would be over 1.2 kHz (the user, 2026-12-30: not far into the highs). */
export const RAIL_BOOT = 1.25;

/**
 * Seconds the drawn clock stands still at the own gun kill (2026-12-09): the melee's hit-stop
 * (melee/constants.ts STOP), a little over a plain cut's, under a heavy one's.
 */
export const GUN_STOP = 0.06;

/** Seconds between two crackles of a rail gun's bolt. */
export const CRACKLE = 0.09;
/** A bolt's buzz goes up and down 1.6 times a second, by 35 % of its pitch either way. */
export const WAIL = [1.6, 0.35];
/**
 * The Tesla gun as powerful lightning (the user, 2026-12-12). Its rage, 0 to 1, from the bolt's
 * grip on its foe and the gun's heat (of HEAT_MAX): their weights. The snarl is faded in by it, the
 * growl turned up and a little higher, the snaps come thicker and louder.
 */
export const RAGE = [0.7, 0.4];
/**
 * The own bolt's loops by its rage: the growl's (BUZZ) fader calm then raging, the snarl's raging
 * (none calm), and how much higher both go raging. About the old buzz with its crackle calm, 5 dB over it raging.
 * Both also swell and ebb with the wail's swing, by `sway` of their level either way (the user,
 * 2026-12-12: the old buzz's undulation stays clearly heard, at full rage too).
 */
export const GROWL = { buzz: [0.6, 0.8], snarl: 0.6, rise: 0.3, sway: 0.35 };
/** The own bolt's random snaps: seconds between two, calm then raging (times 0.5 to 1.5), and their dB. */
// The user, 2026-12-12: clearly louder, from -12 and -5 dB.
export const SNAPS = { every: [0.3, 0.06], db: [-3, 1] };
/** dB of the bolt's crack as it goes out, clack as it grips a foe and tail as it is let go: the own, then an other's where he is. */
export const TESLA_DB = { crack: [-2, -0.5], clack: [-3, -2], tail: [-3, -2] };

/** A heavy release's swish is told by its cut plus this. */
export const HEAVY_CUE = 8;
/** A blow of the fists' swish is told by its blow (BLOW) plus this: shorter, higher and softer than a cut's. */
export const FIST_CUE = 16;
export const WHOOSH = { rate: [1.9, 1.85, 1.45, 1.55], gain: [0.3, 0.3, 0.45, 0.5] };
/** The thud of a blow that landed, the tackle's impact played higher: its gain, by BLOW, and its rate. */
export const THUD = [[0.35, 0.35, 0.65, 0.7, 0.5, 0.5, 0.8], 1.5] as const;
/** The xeno's swipes, left then right a little apart in pitch, and its tail's whip: rate, by BLOW from CLAW_L. */
export const RAKE = [1.05, 0.95, 1];
/**
 * The xeno's charged claws (claws.ts; the user, 2026-12-22). The sweep of the arm raised starts `from`
 * ticks into the charge, past any click and as the hand draws back (COIL_FROM), at most `late` ticks
 * after (a snapshot's gap): from there it has ended before the full charge. The blow's whoosh by the
 * charge, [least, full]: fuller, and slower, so longer.
 */
export const CLAW_RAISE = { from: 8, late: 6, db: -11 };
export const CLAW_BLOW = { db: [-9, -4], rate: [1.25, 0.85] };
/**
 * The katana's cuts heard (sfx/katana/; the user, 2026-12-26: serious, sharp, thin), by CUT: the first
 * of its sound's two takes, its gain and its rate; a heavy release's sound by the same rate, over HEAVY.
 */
export const CUT_AIR = [
  { sound: SOUND.KATANA_THRUST_A, gain: 0.9, rate: 1 },
  { sound: SOUND.KATANA_ACROSS_A, gain: 0.9, rate: 1.04 },
  { sound: SOUND.KATANA_ACROSS_A, gain: 0.9, rate: 0.97 },
  { sound: SOUND.KATANA_SLASH_A, gain: 1, rate: 1 },
  // The lunge, the arcs and the leap: the whole body behind the blade.
  { sound: SOUND.KATANA_THRUST_A, gain: 1.1, rate: 0.88 },
  { sound: SOUND.KATANA_HEAVY_A, gain: 1, rate: 1.04 },
  { sound: SOUND.KATANA_HEAVY_A, gain: 1, rate: 0.97 },
  { sound: SOUND.KATANA_HEAVY_A, gain: 1.1, rate: 0.93 },
];
export const HEAVY_AIR = 1.2;
/**
 * Ticks before its strike (CUTS) a cut is heard, by CUT, then a heavy one: its sound peaks 15 to 40 ms
 * in, as the blade is at its fastest. Past the wind-up's top, so a cut held there to charge is silent.
 */
export const CUT_LEAD = [1, 3, 3, 3, 3, 4, 4, 4];
export const HEAVY_LEAD = 4;
/** dB of the own katana's hit marker (HIT) and of the current's crackle (ZAP) under the cut's own sound (melee/index.ts). */
export const CUT_HIT = { mark: -7, zap: -15 };
/** The ring over a shot struck back, and the current's crackle under it, dB. */
export const PARRY_DB = { ring: -1, zap: -16 };
/** The katana's guard (the user, 2026-12-26), dB: a cut blocked, one parried, and the own guard going up, hardly heard. */
export const FEND_DB = { block: -2, parry: 0, raise: -9 };

/** A survival crawler's squeal of pain: the xeno's, this much higher, for its small body (the user, 2026-12-12). */
export const CRAWLER_PITCH = 1.6;

/**
 * The dB of the own cry of pain or death, played centred. At -3.1 dB on the voices' bus (-22.5) it
 * sat 12 dB under the HURT thud on the weapons' bus (-13.5) that starts with it, and was masked
 * (the user, 2026-12-16: "on entend pas notre cri de douleur"). At +4, with the thud 2 dB down
 * (LOUD in sfx/audio.ts), it is 1 dB under it,
 * heard over it by its voiced pitch (210 Hz and harmonics, against a 110 Hz thud).
 */
export const OWN_CRY_DB = 4;
