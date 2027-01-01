import { SOUND } from '../sounds';

/** How a sound that must be noticed is heard over the others (index.ts). */
export interface Presence {
  /** How many of it play at once. */
  voices: number;
  /** How loud it is heard by distance: [metres, dB under its level], in order; unheard past the last. */
  heard: readonly (readonly [number, number])[];
}

/** The fade of what the Dictator does: 12 dB down across his hall (30 m). */
const TOLD = [
  [2, 0],
  [8, -3],
  [16, -7],
  [30, -12],
  [60, -24],
] as const;

/** A guard's attack told: hardly fainter as far as he can strike from (his run in and 4 m of reach), gone by 24 m. */
const NEARBY = [
  [2, 0],
  [6, -2],
  [12, -9],
  [24, -28],
] as const;

/** The sounds with a fade of their own, in place of the inverse law, and a cap on their number. */
export const PRESENCE: Record<number, Presence> = {
  // A crawler's leap cry (the user, 2026-12-13: "attack close by", recognisable and fairly loud):
  // strong within 8 m, where a leap (5 m) can reach him or his neighbour, then gone by 28 m, under
  // the inverse law's carry. Four at most, the nearest ones, when a swarm leaps together.
  [SOUND.CRAWLER_LEAP]: {
    voices: 4,
    heard: [
      [2, 0],
      [8, -5],
      [16, -14],
      [24, -26],
      [28, -40],
    ],
  },
  // The Dictator's fight (boss/blows/; the user, 2026-12-24). A bolt's warning is for who stands near
  // it: under the inverse law's carry past 6 m, gone by 22, or a volley crackles all over the hall.
  // Over VOLLEY's own cap (boss/blows/data.ts), which fades a voice out where this one cuts it.
  [SOUND.BOSS_WARN]: {
    voices: 8,
    heard: [
      [2, 0],
      [6, -8],
      [12, -18],
      [22, -34],
    ],
  },
  // His blows told, from behind too: over the inverse law's carry as far as his charge comes from (16 m).
  [SOUND.BOSS_WIND]: { voices: 1, heard: TOLD },
  [SOUND.BOSS_RUN]: { voices: 1, heard: TOLD },
  // His knee and his empty bar are news for the whole hall.
  [SOUND.BOSS_KNEE]: { voices: 1, heard: TOLD },
  [SOUND.BOSS_TOLL]: { voices: 1, heard: TOLD },
  // His shell (boss/blows/shell/; the user, 2026-12-25): he throws from the arena's middle at reds all
  // over the hall, who shoot him from afar. A throw's sound runs into the next of its kind.
  [SOUND.BOSS_ASSEMBLE]: { voices: 1, heard: TOLD },
  [SOUND.BOSS_LOCK]: { voices: 1, heard: TOLD },
  [SOUND.BOSS_SPIRAL]: { voices: 2, heard: TOLD },
  [SOUND.BOSS_RING]: { voices: 3, heard: TOLD },
  [SOUND.BOSS_FAN]: { voices: 3, heard: TOLD },
  [SOUND.BOSS_LOW]: { voices: 2, heard: TOLD },
  [SOUND.BOSS_GATHER]: { voices: 1, heard: TOLD },
  [SOUND.BOSS_ALERT]: { voices: 1, heard: TOLD },
  [SOUND.BOSS_CRACK_A]: { voices: 3, heard: TOLD },
  [SOUND.BOSS_CRACK_B]: { voices: 3, heard: TOLD },
  [SOUND.BOSS_CRACK_C]: { voices: 3, heard: TOLD },
  [SOUND.BOSS_BLOW]: { voices: 1, heard: TOLD },
  // The Jarl's fight (boss/jarl/, 2026-12-25), his den as wide as the Dictator's hall: his voice, his
  // steps and his blows told from behind too. The flurry's cuts follow each other: two at once.
  ...Object.fromEntries(
    [
      SOUND.JARL_ROAR,
      SOUND.JARL_SWEEP_WIND,
      SOUND.JARL_THROW_WIND,
      SOUND.JARL_LEAP_WIND,
      SOUND.JARL_GRAB_WIND,
      SOUND.JARL_CUT_WIND,
      SOUND.JARL_POUNCE,
      SOUND.JARL_HOWL_WIND,
      SOUND.JARL_HOWL,
      SOUND.JARL_LAND,
      SOUND.JARL_CLANG,
      SOUND.JARL_BREAK,
      SOUND.JARL_PANT,
      SOUND.JARL_STEP,
      SOUND.JARL_BARK,
    ].map(id => [id, { voices: 2, heard: TOLD }]),
  ),
  [SOUND.JARL_ANSWER]: { voices: 4, heard: TOLD },
  // The Dreadnought's fight (boss/dread/, 2026-12-25), its yard 40 m wide: what it tells and does, one of each.
  ...Object.fromEntries(
    [
      SOUND.DREAD_WAKE,
      SOUND.DREAD_SPIN,
      SOUND.DREAD_SPRAY,
      SOUND.DREAD_RACKS,
      SOUND.DREAD_LAUNCH,
      SOUND.DREAD_STOMP_WIND,
      SOUND.DREAD_STOMP,
      SOUND.DREAD_VENT,
      SOUND.DREAD_KNEE,
      SOUND.DREAD_TEAR,
      SOUND.DREAD_RISE,
      SOUND.DREAD_HORN,
      SOUND.DREAD_RAM,
      SOUND.DREAD_CRASH,
      SOUND.DREAD_RATCHET,
      SOUND.DREAD_CHARGE,
      SOUND.DREAD_DEATH,
      SOUND.DREAD_ORDER,
    ].map(id => [id, { voices: 1, heard: TOLD }]),
  ),
  [SOUND.DREAD_SLAM]: { voices: 2, heard: TOLD },
  // At a charge a foot comes down six times a second.
  [SOUND.DREAD_STEP]: { voices: 2, heard: TOLD },
  [SOUND.DREAD_LIMP]: { voices: 1, heard: TOLD },
  // Its hits are for who shoots: few at once, or four men's guns cover what it tells.
  [SOUND.DREAD_DULL]: { voices: 2, heard: TOLD },
  [SOUND.DREAD_BRIGHT]: { voices: 2, heard: TOLD },
  // A mark's whistle is for who stands near it, the nearest two; its blast carries a little more.
  [SOUND.DREAD_WHISTLE]: {
    voices: 2,
    heard: [
      [2, 0],
      [6, -8],
      [12, -18],
      [22, -34],
    ],
  },
  [SOUND.DREAD_BLAST]: { voices: 3, heard: TOLD },
  // Kazehime's fight (boss/kaze/, 2026-12-26), her nave 42 m wide: what she tells and does, one of each.
  ...Object.fromEntries(
    [
      SOUND.KAZE_SUMMON,
      SOUND.KAZE_GUST,
      SOUND.KAZE_HAWK,
      SOUND.KAZE_DIVE,
      SOUND.KAZE_SPENT,
      SOUND.KAZE_FALL,
      SOUND.KAZE_LAND,
      SOUND.KAZE_RAISE,
      SOUND.KAZE_EYE,
      SOUND.KAZE_KNEE,
      SOUND.KAZE_CRACK,
      SOUND.KAZE_DEATH,
      SOUND.KAZE_ORDER,
    ].map(id => [id, { voices: 1, heard: TOLD }]),
  ),
  // Her blades follow each other, the last thrown as the next is told; her shrines; both updrafts at once; few hits.
  ...Object.fromEntries(
    [
      SOUND.KAZE_FLAT,
      SOUND.KAZE_EDGE,
      SOUND.KAZE_FEATHERS,
      SOUND.KAZE_WHEEL,
      SOUND.KAZE_OPEN,
      SOUND.KAZE_STRUCK,
      SOUND.KAZE_BREAK,
      SOUND.KAZE_DRAFT,
      SOUND.KAZE_LIFT,
      SOUND.KAZE_HIT,
      SOUND.KAZE_HIT_AIR,
    ].map(id => [id, { voices: 2, heard: TOLD }]),
  ),
  // The guards' halberds (halberd/, 2026-12-30): each attack told, whoever is behind him.
  ...Object.fromEntries(
    [
      SOUND.HALBERD_WIND_THRUST_A,
      SOUND.HALBERD_WIND_THRUST_B,
      SOUND.HALBERD_WIND_SWING_A,
      SOUND.HALBERD_WIND_SWING_B,
    ].map(id => [id, { voices: 2, heard: NEARBY }]),
  ),
  // Their chief's specials (halberd/chief/, 2026-12-30): each told as far as it is started from (24 m), its blow a boss's; his
  // blade goes by in the whirl ever louder as he comes.
  ...Object.fromEntries(
    [
      SOUND.CHIEF_SLAM_WIND,
      SOUND.CHIEF_CUT_WIND,
      SOUND.CHIEF_WHIRL_WIND,
      SOUND.CHIEF_SLAM,
      SOUND.CHIEF_CUT,
      SOUND.CHIEF_BURST,
      SOUND.CHIEF_WINDED,
      SOUND.CHIEF_COMES,
      SOUND.CHIEF_VANISH,
    ].map(id => [id, { voices: 2, heard: TOLD }]),
  ),
  [SOUND.CHIEF_WHIRL_PASS]: {
    voices: 2,
    heard: [
      [2, 0],
      [4, -4],
      [7, -10],
      [12, -16],
      [24, -30],
    ],
  },
  // The way out buried behind him (caves/rockfall/, 2026-12-31): heard whole from anywhere in the plain it closes.
  [SOUND.CAVES_ROCKFALL]: {
    voices: 1,
    heard: [
      [6, 0],
      [20, -3],
      [45, -8],
      [90, -26],
    ],
  },
};
