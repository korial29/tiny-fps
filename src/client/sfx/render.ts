import { CRIES, radio, scream } from './voices';
import { LAYERS } from './layers';
import { CROSSBOW_IDS } from './crossbow/ids';
import { BOSS_IDS } from './boss/ids';
import { powerUp } from './boot/render';
import { forge } from './katana/forge';
import { STEEL } from './katana/render';
import { GASPING } from './breath/data';
import { CHIEF_IDS } from './halberd/chief/ids';
import { SABRE_IDS } from './sabre/ids';
import { GORE } from './gore/render';
import { RATE, synth } from './synth';
import type { Voice } from './synth';
import { SOUND } from './sounds';
import { STORM_IDS } from './storm/ids';

/** The seconds sound `id` lasts: its longest voice, from its start late to the end of its decay. */
export const secondsOf = (id: number, layers: Voice[][] = LAYERS): number =>
  Math.max(...layers[id].map(([, , , a, s, d, , , , , , late = 0]) => late + a + s + d));

/** The sounds played in a loop: their buffers go through seam. */
export const LOOPED: number[] = [
  SOUND.WIND,
  SOUND.SCRAPE,
  SOUND.HUM,
  SOUND.BUZZ,
  SOUND.CHARGE,
  SOUND.ENGINE,
  SOUND.SKID,
  SOUND.JET,
  SOUND.STATIC,
  SOUND.HUNTER_SEEK,
  SOUND.SWIM,
  SOUND.TESLA_SNARL,
  SOUND.BARGE_ENGINE,
  SOUND.JARL_AXE,
  SOUND.DREAD_HUM,
  SOUND.KAZE_STORM,
  SOUND.NIGHT_WIND,
  SOUND.CAVES_WIND,
  SOUND.CAVES_STREAM,
  SOUND.CAVES_FALL,
  SOUND.CAVES_INSECTS,
  SOUND.CAVES_ENGINE,
  SOUND.HALBERD_HUM,
  SOUND.CHIEF_RING,
  SOUND.CHIEF_BLADE,
  SOUND.CHIEF_WHIRL,
  SOUND.STORM_RAIN,
  SOUND.STORM_ROOF,
  SOUND.STORM_SEA,
  SOUND.STORM_WIND,
  SOUND.SABRE_HUM,
  SOUND.JARL_FIRE,
];

/** The sounds whose code comes in a later chunk, rendered there and handed to Audio.bank(). */
export const BANKED: number[] = [
  SOUND.CRAWLER_LEAP,
  SOUND.SHELL_WHISTLE,
  SOUND.SHELL_BLAST,
  SOUND.SHELL_RING,
  SOUND.BARGE_ENGINE,
  SOUND.BARGE_RAMP,
  SOUND.MOUNTED_SHOT,
  SOUND.MOUNTED_TAIL,
  SOUND.BOSS_WARN,
  SOUND.BOSS_BOLT,
  SOUND.BOSS_WIND,
  SOUND.BOSS_RUN,
  SOUND.BOSS_KNEE,
  SOUND.BOSS_TOLL,
  SOUND.BOSS_SHOCK,
  SOUND.BOSS_MARK,
  SOUND.BOSS_ASSEMBLE,
  SOUND.BOSS_LOCK,
  SOUND.BOSS_SPIRAL,
  SOUND.BOSS_RING,
  SOUND.BOSS_FAN,
  SOUND.BOSS_LOW,
  SOUND.BOSS_PUSH,
  SOUND.BOSS_PASS,
  SOUND.BOSS_GATHER,
  SOUND.BOSS_ALERT,
  SOUND.BOSS_CRACK_A,
  SOUND.BOSS_CRACK_B,
  SOUND.BOSS_CRACK_C,
  SOUND.BOSS_BLOW,
  SOUND.JARL_ROAR,
  SOUND.JARL_STEP,
  SOUND.JARL_SWEEP_WIND,
  SOUND.JARL_SWEEP,
  SOUND.JARL_THROW_WIND,
  SOUND.JARL_HURL,
  SOUND.JARL_AXE,
  SOUND.JARL_CLANG,
  SOUND.JARL_CATCH,
  SOUND.JARL_LEAP_WIND,
  SOUND.JARL_LAND,
  SOUND.JARL_GRAB_WIND,
  SOUND.JARL_GRIP,
  SOUND.JARL_FREE,
  SOUND.JARL_FLING,
  SOUND.JARL_BREAK,
  SOUND.JARL_CUT_WIND,
  SOUND.JARL_CUT,
  SOUND.JARL_FEED,
  SOUND.JARL_PANT,
  SOUND.JARL_POUNCE,
  SOUND.JARL_HOWL_WIND,
  SOUND.JARL_HOWL,
  SOUND.DREAD_WAKE,
  SOUND.DREAD_STEP,
  SOUND.DREAD_LIMP,
  SOUND.DREAD_SPIN,
  SOUND.DREAD_SPRAY,
  SOUND.DREAD_RACKS,
  SOUND.DREAD_LAUNCH,
  SOUND.DREAD_WHISTLE,
  SOUND.DREAD_BLAST,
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
  SOUND.DREAD_SLAM,
  SOUND.DREAD_CHARGE,
  SOUND.DREAD_HUM,
  SOUND.DREAD_DULL,
  SOUND.DREAD_BRIGHT,
  SOUND.DREAD_DEATH,
  SOUND.KAZE_SUMMON,
  SOUND.KAZE_FLAT,
  SOUND.KAZE_EDGE,
  SOUND.KAZE_FEATHERS,
  SOUND.KAZE_WHEEL,
  SOUND.KAZE_GUST,
  SOUND.KAZE_HAWK,
  SOUND.KAZE_DIVE,
  SOUND.KAZE_SPENT,
  SOUND.KAZE_OPEN,
  SOUND.KAZE_STRUCK,
  SOUND.KAZE_BREAK,
  SOUND.KAZE_FALL,
  SOUND.KAZE_LAND,
  SOUND.KAZE_RAISE,
  SOUND.KAZE_EYE,
  SOUND.KAZE_STORM,
  SOUND.KAZE_DRAFT,
  SOUND.KAZE_LIFT,
  SOUND.KAZE_HIT,
  SOUND.KAZE_HIT_AIR,
  SOUND.KAZE_KNEE,
  SOUND.KAZE_CRACK,
  SOUND.KAZE_DEATH,
  SOUND.NIGHT_WIND,
  SOUND.NIGHT_OWL,
  SOUND.NIGHT_DOG,
  SOUND.NIGHT_GATE,
  SOUND.NIGHT_HM,
  SOUND.NIGHT_SNIFF,
  SOUND.NIGHT_SIREN,
  SOUND.NIGHT_EASE,
  SOUND.NIGHT_CLOTH,
  SOUND.NIGHT_STIFLE,
  SOUND.NIGHT_LAID,
  SOUND.NIGHT_GEAR,
  SOUND.NIGHT_BLOW,
  SOUND.NIGHT_CRUMBS,
  SOUND.NIGHT_FALL,
  SOUND.NIGHT_CRACK,
  SOUND.NIGHT_SHATTER,
  SOUND.NIGHT_CLANK,
  SOUND.NIGHT_BARS,
  SOUND.CAVES_WARN,
  SOUND.CAVES_CLAWS,
  SOUND.CAVES_GRIT,
  SOUND.CAVES_RATTLE,
  SOUND.CAVES_DRIP,
  SOUND.CAVES_PLINK,
  SOUND.CAVES_WIND,
  SOUND.CAVES_STREAM,
  SOUND.CAVES_FALL,
  SOUND.CAVES_INSECTS,
  SOUND.CAVES_BIRD,
  SOUND.CAVES_CHIRP,
  SOUND.CAVES_SHOT,
  SOUND.CAVES_LEAP,
  SOUND.CAVES_YELL,
  SOUND.CAVES_SCREAM,
  SOUND.CAVES_THUD,
  SOUND.CAVES_GURGLE,
  SOUND.CAVES_CLATTER,
  SOUND.CAVES_ENGINE,
  SOUND.CAVES_RAMP,
  SOUND.CAVES_SPIN,
  SOUND.CAVES_LIFT,
  SOUND.CAVES_LAND,
  SOUND.CAVES_STEP,
  SOUND.CAVES_STEP_HALL,
  SOUND.CAVES_WADE,
  SOUND.CAVES_WADE_HALL,
  SOUND.CAVES_JUMP,
  SOUND.CAVES_JUMP_HALL,
  SOUND.CAVES_DOUBLE,
  SOUND.CAVES_DOUBLE_HALL,
  SOUND.CAVES_FEET,
  SOUND.CAVES_FEET_HALL,
  SOUND.PISTOL_SHOT,
  SOUND.PISTOL_SHOT_B,
  SOUND.PISTOL_SHOT_C,
  SOUND.PISTOL_SHOT_D,
  SOUND.RIFLE_SHOT,
  SOUND.RIFLE_SHOT_B,
  SOUND.RIFLE_SHOT_C,
  SOUND.RIFLE_SHOT_D,
  SOUND.PISTOL_OUT,
  SOUND.PISTOL_IN,
  SOUND.PISTOL_HOME,
  SOUND.PISTOL_READY,
  SOUND.RIFLE_OUT,
  SOUND.RIFLE_IN,
  SOUND.RIFLE_HOME,
  SOUND.RIFLE_READY,
  SOUND.HALBERD_WIND_THRUST_A,
  SOUND.HALBERD_WIND_THRUST_B,
  SOUND.HALBERD_WIND_SWING_A,
  SOUND.HALBERD_WIND_SWING_B,
  SOUND.HALBERD_THRUST_A,
  SOUND.HALBERD_THRUST_B,
  SOUND.HALBERD_SWING_A,
  SOUND.HALBERD_SWING_B,
  SOUND.HALBERD_HIT_A,
  SOUND.HALBERD_HIT_B,
  SOUND.HALBERD_BLOCK_A,
  SOUND.HALBERD_BLOCK_B,
  SOUND.HALBERD_PARRIED,
  SOUND.HALBERD_BUTT,
  SOUND.HALBERD_FALL,
  SOUND.HALBERD_HUM,
  SOUND.HALBERD_OFF,
  ...Object.values(CHIEF_IDS),
  SOUND.CAVES_ROCKFALL,
  ...Object.values(CROSSBOW_IDS),
  ...Object.values(STORM_IDS),
  ...Object.values(SABRE_IDS),
  ...Object.values(BOSS_IDS),
];

/**
 * The id of a sound taken out (HUNTER_TAUNT, 2026-12-23): those after it moved down by one, and keep
 * the noise their former id seeded, as heard and approved.
 */
const REMOVED = 77;

/**
 * Renders the sound `id` of `layers` as mono samples in [-1, 1] at RATE, deterministic (seeded
 * noise), silent at both ends (no click).
 */
export const render = (id: number, layers: Voice[][] = LAYERS): Float32Array => {
  if (layers == LAYERS && CRIES[id]) {
    return scream(CRIES[id]);
  }
  if (layers == LAYERS && id == SOUND.STATIC) {
    return radio();
  }
  const seed = (id < REMOVED ? id : id + 1) * 9;
  if (layers == LAYERS && id == SOUND.BOOT) {
    return powerUp(layers[id][0], seed);
  }
  const steel = id == SOUND.GASP ? GASPING : (STEEL[id] ?? GORE[id]);
  if (layers == LAYERS && steel) {
    return forge(steel, seed);
  }
  const voices = layers[id].map(
    (v, i) => [synth(v, seed + i), Math.round((v[11] ?? 0) * RATE)] as const,
  );
  // Summed in doubles, voice by voice in plain loops: a closure per sample cost as much as the synthesis.
  const sum = new Float64Array(Math.max(0, ...voices.map(([v, d]) => d + v.length)));
  for (const [v, d] of voices) {
    for (let i = 0; i < v.length; i++) {
      sum[d + i] += v[i];
    }
  }
  // tanh keeps the sum of the voices within [-1, 1].
  const out = new Float32Array(sum.length);
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.tanh(sum[i]);
  }
  return out;
};
