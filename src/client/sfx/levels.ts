// Each sound's bus and its own level over it, for createAudio()'s mix (LEVELS in audio.ts: the
// user, 2026-11-20, by ear in the menu's Audio panel). GROUP is each sound's bus, in SOUND order;
// LOUD a sound's own level over its bus, 0 dB when absent.
import { SOUND } from './sounds';

export const LOUD: Record<number, number> = {
  // The flak shotgun, the most powerful gun of the game, over the other guns (the user,
  // 2026-12-01): its blast 4 dB up on the weapons' bus, both barrels 5.
  [SOUND.FLAK_SHOT]: 4,
  [SOUND.FLAK_BUCK]: 5,
  // The rocket launcher's explosion carries: over the guns, under the flak shotgun's blasts.
  [SOUND.ROCKET_BLAST]: 3,
  // A shell's blast on the landing's beach, a gun's of the hill: over the rocket's (issue #964).
  [SOUND.SHELL_BLAST]: 5,
  // The ringing in the ears near a shell's blast: under the fight, the fight still heard.
  [SOUND.SHELL_RING]: -6,
  // A landing barge's ramp crashing down, brutal (the user, 2026-12-22): over the vehicles' bus,
  // about a shell's blast heard from the deck.
  [SOUND.BARGE_RAMP]: 4,
  // A crawler's leap cry over the other voices, to cut through gunfire (the user, 2026-12-13).
  [SOUND.CRAWLER_LEAP]: 6,
  // The thud of a hit taken, a little under the weapons, so that the own cry (OWN_CRY_DB) is heard
  // over it (the user, 2026-12-16).
  [SOUND.HURT]: -2,
  // The own death's thud and the kill's boom (a gun's or a blade's), over the weapons, so that a
  // death and a kill stand out of the fight (the user, 2026-12-16).
  [SOUND.DOWN]: 3,
  [SOUND.KILL]: 3,
  // The katana in flesh and its kill (the user, 2026-12-26): thin sounds, brought to what the broad
  // ones they replace were heard at (A-weighted).
  [SOUND.KATANA_HIT_A]: 3,
  [SOUND.KATANA_HIT_B]: 3,
  [SOUND.KATANA_DEEP]: 3,
  [SOUND.KATANA_KILL]: 3,
  // The blades' glory kills (2026-12-27): steel through a body as loud as the katana's deep cut in it;
  // the throat up to 4 dB over a cry of pain (A-weighted): it is breath, made out up close.
  [SOUND.GLORY_BONE]: 3,
  [SOUND.GLORY_FLESH]: 3,
  [SOUND.GLORY_DRAWN]: 3,
  [SOUND.GLORY_NECK]: 3,
  [SOUND.GLORY_GASP]: 3,
  [SOUND.GLORY_CHOKE]: 5,
  [SOUND.GLORY_SWEEP]: 3,
  [SOUND.GLORY_BOOT]: 3,
  [SOUND.GLORY_CRUSH]: 3,
  [SOUND.GLORY_CLAP]: 3,
  [SOUND.GLORY_CREAK]: 3,
  [SOUND.GLORY_STRAIN]: 6,
  [SOUND.GLORY_SQUEAL]: 6,
  // The Dictator's (the user, 2026-12-24): a bolt about to fall and his blows told must be heard over
  // the fight, his thunder is about the Tesla gun's crack, the toll of his empty bar over the guns.
  [SOUND.BOSS_WARN]: 2,
  [SOUND.BOSS_BOLT]: 2,
  [SOUND.BOSS_WIND]: 3,
  [SOUND.BOSS_TOLL]: 2,
  // His shell's (2026-12-25): the end of his pause must be heard over the player's own fire; a ball
  // passing close stays faint, under it.
  [SOUND.BOSS_ALERT]: 3,
  [SOUND.BOSS_PASS]: -5,
  // The Jarl's (2026-12-25), as the Dictator's: what tells a blow over the fight.
  [SOUND.JARL_ROAR]: 3,
  [SOUND.JARL_SWEEP_WIND]: 1,
  [SOUND.JARL_THROW_WIND]: 1,
  [SOUND.JARL_LEAP_WIND]: 3,
  [SOUND.JARL_GRAB_WIND]: 3,
  [SOUND.JARL_CUT_WIND]: 4,
  [SOUND.JARL_POUNCE]: 3,
  [SOUND.JARL_HOWL_WIND]: 3,
  // His axe in somebody, his cinematic (2027-01-01): what follows is set by what it sits beside (docs/JARL.md "Heard").
  [SOUND.JARL_HIT]: 3,
  [SOUND.JARL_FIRE]: 4,
  [SOUND.JARL_INHALE]: 0,
  [SOUND.JARL_EXHALE]: 0,
  [SOUND.JARL_PLATES_A]: 1,
  [SOUND.JARL_PLATES_B]: 2,
  [SOUND.JARL_HEFT]: 2,
  [SOUND.JARL_BARK]: 3,
  [SOUND.JARL_ANSWER]: -3,
  [SOUND.DREAD_ORDER]: 1,
  [SOUND.KAZE_ORDER]: -2,
  // The Dreadnought's (2026-12-25), the same way: its burst and its missiles under what it tells next.
  [SOUND.DREAD_WAKE]: 1,
  [SOUND.DREAD_STEP]: 4,
  [SOUND.DREAD_LIMP]: 4,
  [SOUND.DREAD_SPIN]: 3,
  [SOUND.DREAD_SPRAY]: -1,
  [SOUND.DREAD_RACKS]: 3,
  [SOUND.DREAD_LAUNCH]: -2,
  [SOUND.DREAD_WHISTLE]: -1,
  [SOUND.DREAD_BLAST]: -1,
  [SOUND.DREAD_STOMP_WIND]: 3,
  [SOUND.DREAD_VENT]: 1,
  [SOUND.DREAD_HORN]: 3,
  [SOUND.DREAD_RATCHET]: 3,
  [SOUND.DREAD_CHARGE]: 3,
  [SOUND.DREAD_HUM]: 0,
  [SOUND.DREAD_DULL]: -5,
  [SOUND.DREAD_BRIGHT]: -4,
  [SOUND.DREAD_DEATH]: 2,
  // Kazehime's (2026-12-26), the same way: her tells over her wind and the hits she takes.
  [SOUND.KAZE_FLAT]: 1,
  [SOUND.KAZE_EDGE]: 3,
  [SOUND.KAZE_FEATHERS]: 3,
  [SOUND.KAZE_WHEEL]: 3,
  [SOUND.KAZE_GUST]: 1,
  [SOUND.KAZE_HAWK]: 3,
  [SOUND.KAZE_FALL]: 2,
  [SOUND.KAZE_STORM]: -2,
  [SOUND.KAZE_DRAFT]: 2,
  [SOUND.KAZE_HIT]: -4,
  [SOUND.KAZE_HIT_AIR]: -1,
  // The guards' laser halberd (2026-12-30): what tells an attack over all else of theirs (A-weighted), for it is heard from
  // behind; the blow on him about as loud as the katana's in flesh; their hum under it all.
  [SOUND.HALBERD_WIND_THRUST_A]: 2,
  [SOUND.HALBERD_WIND_THRUST_B]: 2,
  [SOUND.HALBERD_WIND_SWING_A]: 6,
  [SOUND.HALBERD_WIND_SWING_B]: 6,
  [SOUND.HALBERD_HIT_A]: 2,
  [SOUND.HALBERD_HIT_B]: 2,
  [SOUND.HALBERD_PARRIED]: 1,
  [SOUND.HALBERD_HUM]: 0.5,
  // Their chief's specials (2026-12-30): his warnings as loud as his men's or louder at 6 m (A-weighted), his slam over all.
  [SOUND.CHIEF_SLAM_WIND]: 5,
  [SOUND.CHIEF_SLAM_LEAP]: -3,
  [SOUND.CHIEF_SLAM]: 5,
  [SOUND.CHIEF_RING]: 9,
  [SOUND.CHIEF_CUT_WIND]: 8,
  [SOUND.CHIEF_CUT]: 2,
  [SOUND.CHIEF_BLADE]: 6,
  [SOUND.CHIEF_RETURN]: 0,
  [SOUND.CHIEF_BURST]: 5,
  [SOUND.CHIEF_WHIRL_WIND]: 6,
  [SOUND.CHIEF_WHIRL]: 4,
  [SOUND.CHIEF_WHIRL_PASS]: 2,
  [SOUND.CHIEF_WHIRL_HIT]: 4,
  [SOUND.CHIEF_WHIRL_OFF]: 2,
  [SOUND.CHIEF_WINDED]: 4,
  [SOUND.CHIEF_COMES]: 4,
  [SOUND.CHIEF_VANISH]: 5,
  [SOUND.CAVES_ROCKFALL]: 10,
  // A shell in the water beside the first barge, some 8 m off: over the engine; its knock through the deck (2026-12-31).
  [SOUND.STORM_BURST_A]: 13,
  [SOUND.STORM_BURST_B]: 13,
  [SOUND.STORM_BURST_C]: 13,
  [SOUND.STORM_KNOCK_A]: 0,
  [SOUND.STORM_KNOCK_B]: 0,
  // The marine's sabre and shield (2026-12-31), low and heavy, each about what the katana's of the same use is heard at (A-weighted),
  // its cuts as they are. The shield opens and folds with each guard: under them all. The hum: far under everything.
  [SOUND.SABRE_OUT]: -3,
  [SOUND.SABRE_AWAY]: -4,
  [SOUND.SABRE_FLESH_A]: 3,
  [SOUND.SABRE_FLESH_B]: 3,
  [SOUND.SABRE_WALL_A]: -1,
  [SOUND.SABRE_WALL_B]: -1,
  [SOUND.SABRE_SHIELD_OPEN]: -7,
  [SOUND.SABRE_SHIELD_FOLD]: -8,
  [SOUND.SABRE_BLOCK_A]: 1,
  [SOUND.SABRE_BLOCK_B]: 1,
  [SOUND.SABRE_PARRY]: -1,
  [SOUND.SABRE_STOP_A]: -2,
  [SOUND.SABRE_STOP_B]: -2,
  [SOUND.SABRE_BACK_A]: -2,
  [SOUND.SABRE_BACK_B]: -2,
  [SOUND.SABRE_HUM]: -18,
};
export const GROUP =
  '11111111115555202222552222222222222222223334433333333300553300220012012000200' +
  '2222222222' +
  '2442222' +
  '00' +
  '11' +
  // SLICE, REND, KILL, SEVER: the combat's, with the blades' and the claws'.
  '2222' +
  // FURY: over a shot, with the weapons; FURY_TAKE, PLATE_TAKE: the pickups', with the game's events.
  '2' +
  '55' +
  // HUNTER_SHOCK: the cannon's impact, with the weapons.
  '2' +
  // HUNTER_DISC_OPEN: the disc taken and unfolding, with the weapons.
  '2' +
  // NINJA_SHURIKEN to NINJA_HIT: his weapons', with the weapons; the smoke bomb with the world.
  '2222232' +
  // The flak shotgun's shots, pings and reload, with the weapons.
  '222222' +
  // The kusarigama's, with the weapons.
  '2222' +
  // A saber lock's, with the weapons.
  '22222' +
  // The rocket launcher's, with the weapons.
  '22222' +
  // The footsteps on each surface and a big drop's layer, with the moves.
  '1111111' +
  // The impacts of a shot on the world's materials, with the weapons.
  '222222' +
  // The Tesla gun's crack, snarl, snap, clack and tail, with the weapons.
  '22222' +
  // CRAWLER_LEAP: a crawler's leap cry, with the voices.
  '0' +
  // PLASMA_TAIL: the pistol cooling after a series, with the weapons.
  '2' +
  // HEAD_HIT: the own headshot, with the weapons.
  '2' +
  // SHELL_WHISTLE, SHELL_BLAST, SHELL_RING: the landing's shell fire, with the weapons.
  '222' +
  // BARGE_ENGINE, BARGE_RAMP: the landing's barges, with the vehicles.
  '33' +
  // XENO_SWEEP, XENO_WHOOSH: the charged claws', with CLAW, with the weapons.
  '22' +
  // MOUNTED_SHOT, MOUNTED_TAIL: the landing's mounted laser gun, with the weapons.
  '22' +
  // BOSS_WARN to BOSS_SHOCK: the Dictator's fight, with the weapons; BOSS_MARK with the events.
  '2222222' +
  '5' +
  // BOSS_ASSEMBLE to BOSS_BLOW: his shell of stones, with the weapons.
  '22222222222222' +
  // JARL_ROAR to JARL_HOWL: the Jarl's fight, with the weapons; his steps with the moves.
  '21222222222222222222222' +
  // DREAD_WAKE to DREAD_DEATH: the Dreadnought's fight, with the weapons; its steps with the moves.
  '2112222222222222222222222' +
  // KAZE_SUMMON to KAZE_DEATH: Kazehime's fight, with the weapons.
  '222222222222222222222222' +
  // KATANA_THRUST_A to KATANA_GUARD: the katana's, with the weapons.
  '222222222222222222' +
  // GLORY_BONE to GLORY_NECK: the blades' glory kills', with the weapons; the foe's throat with the voices.
  '22222' +
  '00' +
  // GLORY_SWEEP to GLORY_CRUSH: the stomp's, with the weapons.
  '222' +
  // GLORY_CLAP, GLORY_CREAK: the crush's, with the weapons; the foe's muffled scream with the voices.
  '22' +
  '00' +
  // NIGHT_WIND to NIGHT_GATE: the infiltration's night, with the world; the guards' throats with the voices.
  '333300' +
  // NIGHT_SIREN, NIGHT_EASE with the world; the silent kill's and a running guard's kit with the moves.
  '331111' +
  // NIGHT_BLOW to NIGHT_BARS: the weak spots broken, with the world.
  '3333333' +
  // CAVES_WARN: over a fight, with the weapons; CAVES_CLAWS, CAVES_GRIT with the world; CAVES_RATTLE as the warning.
  '2332' +
  // CAVES_DRIP to CAVES_CHIRP: the caves and the clearing, with the world.
  '33333333' +
  // CAVES_SHOT to CAVES_CLATTER: the marine taken across the chasm, with the weapons; the ship with the world.
  '222222233333' +
  // CAVES_STEP to CAVES_FEET_HALL: his own feet in them, with the moves.
  '1111111111' +
  // GASP: the breath out of the water, with the helmet's breath.
  '4' +
  // PISTOL_SHOT to RIFLE_READY: the marine's guns', with the weapons.
  '2222222222222222' +
  // HALBERD_WIND_THRUST_A to HALBERD_OFF: the guards' halberd, with the weapons.
  '22222222222222222' +
  // CHIEF_SLAM_WIND to CHIEF_COMES: their chief's.
  '2222222222222222' +
  // CAVES_ROCKFALL: with the world.
  '3' +
  // CROSSBOW_SHOT to CROSSBOW_DRAWN: the ninja's crossbow's, with the weapons.
  '2222222222' +
  // STORM_RAIN to STORM_KNOCK_B: the landing's storm and what bursts round its first barge, with the world.
  '33333333333333333' +
  // SABRE_OUT to SABRE_HUM: the marine's sabre and shield, with the weapons.
  '2222222222222222222222' +
  // CHIEF_VANISH: the guards' chief gone, with the weapons.
  '2' +
  // JARL_HIT: with the weapons; JARL_FIRE: the great fire, with the world; JARL_INHALE to KAZE_ORDER: with the weapons.
  '23222222222';
