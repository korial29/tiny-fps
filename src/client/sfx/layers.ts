import { BLOWS } from './layers/blows';
import { CLAWS } from './layers/claws';
import { CREATURES } from './layers/creatures';
import { GAME } from './layers/game';
import { DUEL } from './layers/duel';
import { FLAK } from './layers/flak';
import { GEAR } from './layers/gear';
import { IMPACTS } from './layers/impacts';
import { HEAD } from './layers/head';
import { HUNTER } from './layers/hunter';
import { KUSARIGAMA } from './layers/kusarigama';
import { NINJA } from './layers/ninja';
import { PLASMA } from './layers/plasma';
import { ROCKET } from './layers/rocket';
import { STEPS } from './layers/steps';
import { TESLA } from './layers/tesla';
import type { Voice } from './synth';

/**
 * The sounds of the game: one entry per sound, its voices layered, in SOUND order. A low-passed
 * noise is quiet (lp 0.06 keeps about a tenth of the swing): the loops have a high volume. The
 * entries live in `layers/`, in SOUND order, one file per group.
 */
export const LAYERS: Voice[][] = [
  ...GAME,
  ...GEAR,
  ...CREATURES,
  ...HUNTER,
  ...BLOWS,
  ...NINJA,
  ...FLAK,
  ...KUSARIGAMA,
  ...DUEL,
  ...ROCKET,
  ...STEPS,
  ...IMPACTS,
  ...TESLA,
  // CRAWLER_LEAP: a voice of its own, leapCry() (cry/), which survival's chunk brings (Audio.bank()).
  [],
  ...PLASMA,
  ...HEAD,
  // SHELL_WHISTLE, SHELL_BLAST, SHELL_RING: the landing's shell fire (shell/), which the landing's
  // chunk brings (Audio.bank()).
  [],
  [],
  [],
  // BARGE_ENGINE, BARGE_RAMP: the landing's barges (barge/), which the landing's chunk brings.
  [],
  [],
  ...CLAWS,
  // MOUNTED_SHOT, MOUNTED_TAIL: the landing's mounted gun (gunshot/), which the guns' chunk brings.
  [],
  [],
  // BOSS_WARN to BOSS_MARK: the Dictator's fight (boss/blows/), which his chunk brings.
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  // BOSS_ASSEMBLE to BOSS_BLOW: his shell's (boss/blows/shell/), which his chunk brings too.
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  // JARL_ROAR to JARL_HOWL: the Jarl's fight (boss/jarl/), which his chunk brings.
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  // DREAD_WAKE to DREAD_DEATH, the Dreadnought's (boss/dread/data.ts).
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  // KAZE_SUMMON to KAZE_DEATH, Kazehime's (boss/kaze/data.ts).
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  // KATANA_THRUST_A to KATANA_GUARD: forged apart (katana/render.ts), as IGNITE and DUEL_CLASH.
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  // GLORY_BONE to GLORY_NECK, GLORY_SWEEP to GLORY_CREAK: forged too (gore/render.ts); GLORY_GASP,
  // GLORY_CHOKE, GLORY_STRAIN, GLORY_SQUEAL: cries (voices.ts).
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
];
