/** The ids of the sounds: an index into LAYERS. LOOPED lists the loops. */
export const SOUND = {
  STEP: 0,
  /** The lighter tap of a step on a wall. */
  WALLSTEP: 1,
  JUMP: 2,
  DOUBLE: 3,
  DASH: 4,
  LAND: 5,
  GRAB: 6,
  SCUFF: 7,
  WIND: 8,
  SCRAPE: 9,
  /** Capture the flag: a flag taken, dropped, returned home, and a capture. */
  TAKE: 10,
  DROP: 11,
  RETURN: 12,
  CAPTURE: 13,
  /** A tackle: the impact, and the grunt of the one tackled. */
  TACKLE: 14,
  GRUNT: 15,
  /** The gun: a shot, the shooter's hit sound, hurt, going down, taking the gun or a refill, a health pack, an empty click. */
  LASER: 16,
  HIT: 17,
  HURT: 18,
  DOWN: 19,
  GUN: 20,
  PACK: 21,
  DRY: 22,
  /**
   * The katana's first sounds: the shing and the electric zap, still a glory kill's, and the swish,
   * the fists'. Its cuts, hits, sheathing and parry have their own (KATANA_THRUST_A on).
   */
  SHING: 23,
  SWISH: 24,
  ZAP: 25,
  /** A plasma ball bursting on a wall or a body. */
  SPLASH: 26,
  /** A charged shot, under the plain one: a long deep blast. */
  BLAST: 27,
  /** A crackle of the rail gun's bolt, played again and again while it is held. */
  RAIL: 28,
  /** The rail gun in hand: a soft electric hum, looped, louder while its bolt goes out. */
  HUM: 29,
  /** The rail gun's bolt as its holder hears it: a deep electric growl, looped, its pitch swung up and down by the player. */
  BUZZ: 30,
  /**
   * The swaps (gun.ts CUES): the gun's battery let go and sliding out, the new one clicked home;
   * the rail gun's capsule jumping off, a turn of the screw on the new one; and a gun powering up.
   */
  EJECT: 31,
  CLICK: 32,
  POP: 33,
  SCREW: 34,
  BOOT: 35,
  /** The laser rifle's shot: a punch in the bass and the middle, short enough for 20 a second. */
  LASE: 36,
  /** The rail gun overheating: a burst of steam hissing out and a whistle falling under it. */
  HISS: 37,
  /** The katana drawn (katana/): its button clicked, the edge hissing out, then a long fine ring. */
  IGNITE: 38,
  /** The plasma gun charging, held: a whine played higher as the charge grows (combat.ts), looped. */
  CHARGE: 39,
  /** The rover's electric turbine, looped: played higher as it goes faster. */
  ENGINE: 40,
  /** The rover's suspension taking a landing. */
  THUD: 41,
  /** The rover's tyres sliding sideways over the dust, looped: louder as it drifts wider. */
  SKID: 42,
  /** Breathing in a space helmet (the user, 2026-11-10), in then out: air drawn through the regulator, and let out with its valve's hiss. */
  INHALE: 43,
  EXHALE: 44,
  /** An automatic door (doors.ts) sliding open: its seals let go with a hiss and its servo whirs up. */
  DOOR: 45,
  /** And sliding shut: the servo whirs down and the panels meet with a thump. */
  SHUT: 46,
  /** A vehicle's damage (wreck.ts): a shot on its hull, a crackle of its arcs, its explosion, its wreck falling apart. */
  HULL: 47,
  ARC: 48,
  WRECK: 49,
  CRUMBLE: 50,
  /** A vehicle's laser bolt (the user, 2026-11-12: a blaster of the films): a bright zing diving fast, metallic. */
  BLASTER: 51,
  /** The combat ship's engines, looped: a turbine's whine over a jet's roar, played higher and louder with the thrust. */
  JET: 52,
  /** The ship crashing into a wall, the ground or another vehicle: a crunch of metal over a deep thump. */
  CRASH: 53,
  /**
   * A voice in pain (the user, 2026-11-13): a short "ugh" when hurt, a falling cry when put down.
   * A saw and its 3rd and 5th harmonics sliding together (the vowel), over a breath.
   */
  PAIN: 54,
  DEATH: 55,
  /**
   * The pickups' own sounds (the user, 2026-11-14: one for each), PACK being the health's: an ammo
   * pack's clack of a magazine and a blip up a fifth; an armour's rising hum under a ringing chord.
   */
  AMMO: 56,
  ARMOR: 57,
  /** The orbital station's mission: the alarm of a strike armed, and the strike's lasers from the sky. */
  ALARM: 58,
  STRIKE: 59,
  /**
   * The xeno's own (the user, 2026-11-16: not a runner's): a hiss with a growl under it as it
   * charges its tail, a shriek as it dashes, its claws' swipe and the whip of its tail, a screech of
   * pain and a big roar going down, its footfall (claws, wet pad, weight) at each step, the sizzle of
   * its acid blood, a roar after a kill, and the heavier footfall of a landing.
   */
  XENO_HISS: 60,
  SHRIEK: 61,
  CLAW: 62,
  STING: 63,
  XENO_PAIN: 64,
  XENO_DEATH: 65,
  CHITIN: 66,
  ACID: 67,
  ROAR: 68,
  XENO_LAND: 69,
  /** A fist bursting a head (the fists' glory kill): a deep thump, bone cracking, a wet splatter. */
  SMASH: 70,
  /**
   * The death cries (scream(), the user 2026-11-17: a synth's, not the players' voices): DEATH his
   * brief cry of pain and HER_DEATH hers, for a dreadful death (a limb cut off, a hard fall, a heavy
   * hit); GROAN and HER_GROAN cut off in the throat, for the others. Hers are her own, not his
   * played faster: that raised the vowel with the pitch into a cartoon's.
   */
  HER_DEATH: 71,
  GROAN: 72,
  HER_GROAN: 73,
  /** A Hunter harpoon: a tight mechanical release, then a quick metallic flight zing. */
  HARPOON: 74,
  /** Original Hunter voice: a pain rasp and a fatal throat shriek. */
  HUNTER_PAIN: 75,
  HUNTER_DEATH: 76,
  /** Original wrist-blade mechanisms: an upward deployment and a lower, locking retraction. */
  HUNTER_BLADE_DRAW: 77,
  HUNTER_BLADE_SHEATHE: 78,
  /** The Hunter's paired blades: a rasping sweep and a bright metal impact. */
  HUNTER_BLADE_SWISH: 79,
  HUNTER_BLADE_HIT: 80,
  /** A spinning disc launch, its return whistle, and the catch against the wrist bracer. */
  HUNTER_DISC_THROW: 81,
  HUNTER_DISC_RETURN: 82,
  HUNTER_DISC_CATCH: 83,
  /** A rising three-step target lock and a heavy shoulder-mounted laser discharge. */
  HUNTER_LOCK: 84,
  HUNTER_LASER: 85,
  /** The harpoon's next bolt racked in from behind: steel sliding along steel, then the lock home. */
  HARPOON_RELOAD: 86,
  /**
   * The Hunter's views (the user, 2026-11-23): the flash of a view switched with V, then, while a
   * special one is on, a heart beating and a radio that barely holds its station, both looped.
   */
  HUNTER_FLASH: 87,
  HEARTBEAT: 88,
  STATIC: 89,
  /**
   * The shoulder cannon taking a foe in its sight (the user, 2026-11-23; the
   * first 5 s of a reference recording, analysed): three dry clicks round
   * 700 Hz 75 ms apart and a breath of noise, then HUNTER_SEEK, looped until the lock: a steady
   * electronic hum at 1.5 kHz over a fainter 1.2 kHz, each buzzing at 65 Hz.
   */
  HUNTER_TRACK: 90,
  HUNTER_SEEK: 91,
  /** A harpoon bolt striking (the user, 2026-11-24: a shock, not a laser's splash). */
  HARPOON_HIT: 92,
  /**
   * The harpoon unfolding as it comes to hand (HARPOON_DRAW, 1.1 s): a catch let go, the slide and
   * the stock grinding out, a ratchet over them, and a heavy lock as they reach their stops.
   */
  HARPOON_OPEN: 93,
  /**
   * The Hunter's radio (the user, 2026-11-24: sounds and radio voices of his own): CLICKS his
   * rattle, a trill of throat clicks over a low gurgle; GROWL a deep rolling roar.
   */
  HUNTER_CLICKS: 94,
  HUNTER_GROWL: 95,
  /** A step in shallow water: a splash with spray and a bubble rising; also a body entering the water, lower. */
  WADE: 96,
  /** A swimmer's stroke through the water, looped: a low wash with a rustle over it, louder with his speed. */
  SWIM: 97,
  /**
   * A melee hit's own sounds (the user, 2026-11-28: the most feedback): SLICE the katana through
   * flesh, a wet tearing hiss over a thump with the blade's crackle in it; REND the claws, three
   * quick tears; KILL the blow that puts him down, a deep boom with a ring; SEVER a limb taken off,
   * a wet crunch.
   */
  SLICE: 98,
  REND: 99,
  KILL: 100,
  SEVER: 101,
  /**
   * A shot with a double damage running (the user, 2026-11-28: a sound over the shot's, as Quake 3's
   * quad damage has; ours is our own): a deep growl throbbing up, a fifth and a sub under it, and a
   * metallic ring over it.
   */
  FURY: 102,
  /**
   * The power-ups taken (the user, 2026-11-28): FURY_TAKE a growl swelling up two octaves under a
   * dark chord, throbbing, and a strike at its top; PLATE_TAKE a heavy metal clang, a bright major
   * chord rising out of it and a shimmer: the armour's sound, bigger.
   */
  FURY_TAKE: 103,
  PLATE_TAKE: 104,
  /**
   * The shoulder cannon's ball striking (the user, 2026-11-29: frightening and powerful): an
   * electric crack, a thunderclap's boom diving under it, a sizzle of arcing and a rumble rolling
   * off.
   */
  HUNTER_SHOCK: 105,
  /**
   * The disc taken off the belt, then its blades snapping out once the arm is up (the user,
   * 2026-11-30: a slicing sound): the clip, then a catch let go, steel hissing out and a bright
   * ring as the six blades lock.
   */
  HUNTER_DISC_OPEN: 106,
  /**
   * The ninja's own weapons (the user, 2026-11-30): a shuriken whirring off, the yumi let go and
   * drawn, the kusarigama's chain thrown, a bomb thrown (the smoke bomb too), a smoke bomb breaking and steel biting
   * where one of them strikes.
   */
  NINJA_SHURIKEN: 107,
  NINJA_BOW: 108,
  NINJA_BOW_DRAW: 109,
  NINJA_CHAIN: 110,
  NINJA_BOMB: 111,
  NINJA_SMOKE: 112,
  NINJA_HIT: 113,
  /**
   * The flak shotgun (the user, 2026-12-01; layers/flak.ts): a barrel's blast, both barrels', a
   * shard's ping off a brush, and its reload: broken open, the shells pushed home, snapped shut.
   */
  FLAK_SHOT: 114,
  FLAK_BUCK: 115,
  FLAK_PING: 116,
  FLAK_BREAK: 117,
  FLAK_SHELLS: 118,
  FLAK_SNAP: 119,
  /** The kusarigama (layers/kusarigama.ts): its weight whirled, its chain catching a foe, and reeled in, and a sweep of its sickle. */
  NINJA_WHIRL: 120,
  NINJA_HOOK: 121,
  NINJA_RATTLE: 122,
  NINJA_REAP: 123,
  /**
   * A saber lock (layers/duel.ts; the user, 2026-12-04): the blades meet, grind on each other, are
   * heaved by a press; then one side breaks through, or both are thrown apart.
   */
  DUEL_CLASH: 124,
  DUEL_GRIND: 125,
  DUEL_HEAVE: 126,
  DUEL_BREAK: 127,
  DUEL_BURST: 128,
  /**
   * The rocket launcher (layers/rocket.ts; the user, 2026-12-04): its drum turning, a rocket rammed
   * home, a volley leaving, a grenade's bounce, an explosion.
   */
  ROCKET_TURN: 129,
  ROCKET_LOAD: 130,
  ROCKET_LAUNCH: 131,
  ROCKET_BOUNCE: 132,
  ROCKET_BLAST: 133,
  /**
   * A footstep on each surface but stone, which keeps STEP (layers/steps.ts; the user, 2026-12-09):
   * a plate's ringing clank, a plank's hollow knock, a pane's bright tick, cloth's muffled pat, a
   * crunch in sand and one in the moon's dust; then LAND_HEAVY, the layer under LAND after a big
   * drop: the body's thud, the kit's rattle and a grunt.
   */
  STEP_METAL: 134,
  STEP_WOOD: 135,
  STEP_GLASS: 136,
  STEP_SOFT: 137,
  STEP_SAND: 138,
  STEP_DUST: 139,
  LAND_HEAVY: 140,
  /**
   * A shot bursting on the world, by what it struck (layers/impacts.ts; the user, 2026-12-09):
   * stone's dry crack and grit, metal's bright ping and inharmonic ring, wood's hollow knock,
   * glass's short high tink, cloth's muffled thud, and sand's soft hiss-puff (the moon's dust plays
   * it pitched up).
   */
  IMPACT_STONE: 141,
  IMPACT_METAL: 142,
  IMPACT_WOOD: 143,
  IMPACT_GLASS: 144,
  IMPACT_SOFT: 145,
  IMPACT_SAND: 146,
  /**
   * The Tesla gun as powerful lightning (layers/tesla.ts; the user, 2026-12-12): a thunder crack as
   * its bolt goes out, a snarl looped over the buzz as it grips and heats, a snap over them at
   * random, a clack as it grips a foe, and a hiss and a rumble as it is let go.
   */
  TESLA_CRACK: 147,
  TESLA_SNARL: 148,
  TESLA_SNAP: 149,
  TESLA_CLACK: 150,
  TESLA_TAIL: 151,
  /** A survival crawler's cry as it leaps at a face (cry/; the user, 2026-12-13): one of three variants. */
  CRAWLER_LEAP: 152,
  /** The plasma pistol cooling once a series of shots stops (layers/plasma.ts; the user, 2026-12-15). */
  PLASMA_TAIL: 153,
  /**
   * The own aimed shot that hit a foe's head (layers/head.ts; the user, 2026-12-09), over the HIT
   * the snapshot plays: a hard click and a bright ping that jumps up a fifth, short and apart from
   * HIT's single ping.
   */
  HEAD_HIT: 154,
  /**
   * The landing's shell fire (shell/; issue #964, the user, 2026-12-19): the whistle rising as a
   * shell comes down on its mark, its blast in the sand, and the ringing in the ears of who stood
   * near it. The landing's chunk banks them (Audio.bank()).
   */
  SHELL_WHISTLE: 155,
  SHELL_BLAST: 156,
  SHELL_RING: 157,
  /**
   * A landing barge heard (sfx/barge/; the user, 2026-12-22): its diesel's drone, looped and
   * placed at its stern while it runs, and its bow ramp dropped open, the chains let go and the
   * steel crashing onto the sand and the surf. The landing's chunk banks them (Audio.bank()).
   */
  BARGE_ENGINE: 158,
  BARGE_RAMP: 159,
  /**
   * The xeno's charged claws (layers/claws.ts; the user, 2026-12-22): the air stirred as its arm is
   * raised, and the whoosh of the charged blow, with CLAW.
   */
  XENO_SWEEP: 160,
  XENO_WHOOSH: 161,
  /**
   * The landing's mounted laser gun (gunshot/; the user, 2026-12-24: "the sound is not punchy
   * enough"): a shot, heavy, 12 a second, and the boom rolling off as a burst ends. The guns' chunk
   * banks them (Audio.bank()).
   */
  MOUNTED_SHOT: 162,
  MOUNTED_TAIL: 163,
  /**
   * The Dictator's fight (boss/blows/; the user, 2026-12-24): a bolt of his storm told then fallen,
   * his heavy blow and his charge told ahead, his knee on the stone, the toll of his empty bar, the
   * shock wave of his rise, and this player become his mark. His chunk banks them (Audio.bank()).
   */
  BOSS_WARN: 164,
  BOSS_BOLT: 165,
  BOSS_WIND: 166,
  BOSS_RUN: 167,
  BOSS_KNEE: 168,
  BOSS_TOLL: 169,
  BOSS_SHOCK: 170,
  BOSS_MARK: 171,
  /**
   * His shell of stones (boss/blows/shell/; the user, 2026-12-25): it assembles, then locks with the
   * shock wave; his throws by kind, in BURST's order (shared/boss/orbs.ts), the shove the last; a ball
   * passing close; the energy he gathers, and its end told; a stone that breaks, three ways; the
   * whole shell burst.
   */
  BOSS_ASSEMBLE: 172,
  BOSS_LOCK: 173,
  BOSS_SPIRAL: 174,
  BOSS_RING: 175,
  BOSS_FAN: 176,
  BOSS_LOW: 177,
  BOSS_PUSH: 178,
  BOSS_PASS: 179,
  BOSS_GATHER: 180,
  BOSS_ALERT: 181,
  BOSS_CRACK_A: 182,
  BOSS_CRACK_B: 183,
  BOSS_CRACK_C: 184,
  BOSS_BLOW: 185,
  /**
   * The Jarl's fight (boss/jarl/; docs/JARL.md, 2026-12-25): his roar and his heavy steps; the sweep
   * told and swung; the axe's throw told, let go, turning in flight (looped), sent back by a wall,
   * caught; the leap told and its landing; the open hand, the grip, the red freed, or thrown; the axe
   * and the mask broken; a cut of the claws told and swung, his bar fed; out of breath; the pounce
   * told; the howl told and heard. His chunk banks them (Audio.bank()).
   */
  JARL_ROAR: 186,
  JARL_STEP: 187,
  JARL_SWEEP_WIND: 188,
  JARL_SWEEP: 189,
  JARL_THROW_WIND: 190,
  JARL_HURL: 191,
  JARL_AXE: 192,
  JARL_CLANG: 193,
  JARL_CATCH: 194,
  JARL_LEAP_WIND: 195,
  JARL_LAND: 196,
  JARL_GRAB_WIND: 197,
  JARL_GRIP: 198,
  JARL_FREE: 199,
  JARL_FLING: 200,
  JARL_BREAK: 201,
  JARL_CUT_WIND: 202,
  JARL_CUT: 203,
  JARL_FEED: 204,
  JARL_PANT: 205,
  JARL_POUNCE: 206,
  JARL_HOWL_WIND: 207,
  JARL_HOWL: 208,
  // The Dreadnought's fight (boss/dread/data.ts, docs/DREADNOUGHT.md "Heard"; 2026-12-25): banked by its chunk.
  DREAD_WAKE: 209,
  DREAD_STEP: 210,
  DREAD_LIMP: 211,
  DREAD_SPIN: 212,
  DREAD_SPRAY: 213,
  DREAD_RACKS: 214,
  DREAD_LAUNCH: 215,
  DREAD_WHISTLE: 216,
  DREAD_BLAST: 217,
  DREAD_STOMP_WIND: 218,
  DREAD_STOMP: 219,
  DREAD_VENT: 220,
  DREAD_KNEE: 221,
  DREAD_TEAR: 222,
  DREAD_RISE: 223,
  DREAD_HORN: 224,
  DREAD_RAM: 225,
  DREAD_CRASH: 226,
  DREAD_RATCHET: 227,
  DREAD_SLAM: 228,
  DREAD_CHARGE: 229,
  DREAD_HUM: 230,
  DREAD_DULL: 231,
  DREAD_BRIGHT: 232,
  DREAD_DEATH: 233,
  // Kazehime's fight (boss/kaze/data.ts, docs/KAZEHIME.md "Heard"; 2026-12-26): banked by her chunk.
  KAZE_SUMMON: 234,
  KAZE_FLAT: 235,
  KAZE_EDGE: 236,
  KAZE_FEATHERS: 237,
  KAZE_WHEEL: 238,
  KAZE_GUST: 239,
  KAZE_HAWK: 240,
  KAZE_DIVE: 241,
  KAZE_SPENT: 242,
  KAZE_OPEN: 243,
  KAZE_STRUCK: 244,
  KAZE_BREAK: 245,
  KAZE_FALL: 246,
  KAZE_LAND: 247,
  KAZE_RAISE: 248,
  KAZE_EYE: 249,
  KAZE_STORM: 250,
  KAZE_DRAFT: 251,
  KAZE_LIFT: 252,
  KAZE_HIT: 253,
  KAZE_HIT_AIR: 254,
  KAZE_KNEE: 255,
  KAZE_CRACK: 256,
  KAZE_DEATH: 257,
  /**
   * The katana's own (katana/; the user, 2026-12-26: serious, sharp, thin), with IGNITE, its draw, and
   * DUEL_CLASH: its cuts through the air, two takes each; the flesh cut, two takes; a heavy or last
   * cut's; the ring over a kill; it put away; a shot struck back.
   */
  KATANA_THRUST_A: 258,
  KATANA_THRUST_B: 259,
  KATANA_ACROSS_A: 260,
  KATANA_ACROSS_B: 261,
  KATANA_SLASH_A: 262,
  KATANA_SLASH_B: 263,
  KATANA_HEAVY_A: 264,
  KATANA_HEAVY_B: 265,
  KATANA_HIT_A: 266,
  KATANA_HIT_B: 267,
  KATANA_DEEP: 268,
  KATANA_KILL: 269,
  KATANA_SHEATHE: 270,
  KATANA_PARRY: 271,
  /** Its guard's (shared/gun/guard.ts): a cut blocked, two takes; one parried; the guard going up. */
  KATANA_BLOCK_A: 272,
  KATANA_BLOCK_B: 273,
  KATANA_PARRIED: 274,
  KATANA_GUARD: 275,
  /**
   * The blades' glory kills (gore/; the user, 2026-12-27): steel through a skull, through a trunk,
   * drawn out of the flesh, the foe shifting on it, a neck cut through (the trophy's); then his
   * throat (voices.ts), the breath struck out of him, and strangled as he hangs there.
   */
  GLORY_BONE: 276,
  GLORY_FLESH: 277,
  GLORY_DRAWN: 278,
  GLORY_WRITHE: 279,
  GLORY_NECK: 280,
  GLORY_GASP: 281,
  GLORY_CHOKE: 282,
  /**
   * The stomp's (gore/; the user, 2026-12-27): a boot hooking his shins away, the sole landing on his
   * head, and the skull giving under it. The last two are one blow heard, cued apart: the crush is
   * the kill's, which the host may bring late.
   */
  GLORY_SWEEP: 283,
  GLORY_BOOT: 284,
  GLORY_CRUSH: 285,
  /**
   * The crush's (gore/; the user, 2026-12-27): both palms clapped on his skull, one just after the
   * other; the bone creaking over the whole squeeze, surge by surge; and his scream through a jaw
   * held shut, two takes (voices.ts). Its kill is GLORY_CRUSH.
   */
  GLORY_CLAP: 286,
  GLORY_CREAK: 287,
  GLORY_STRAIN: 288,
  GLORY_SQUEAL: 289,
  /**
   * The night infiltration's (night/; the user, 2026-12-28): the wind, looped, an owl, a dog, a gate
   * afar; a guard's "hm?" and the breath before it, the alarm's siren, the calm back; the silent kill's
   * cloth, stifled breath and body laid down; the kit of a guard who runs. Its chunk banks them (Audio.bank()).
   */
  NIGHT_WIND: 290,
  NIGHT_OWL: 291,
  NIGHT_DOG: 292,
  NIGHT_GATE: 293,
  NIGHT_HM: 294,
  NIGHT_SNIFF: 295,
  NIGHT_SIREN: 296,
  NIGHT_EASE: 297,
  NIGHT_CLOTH: 298,
  NIGHT_STIFLE: 299,
  NIGHT_LAID: 300,
  NIGHT_GEAR: 301,
  /** The weak spots broken (night/breaks.ts): the wall's blow, crumbs and fall, the pane quietly and not, the grate's blow and its bars. */
  NIGHT_BLOW: 302,
  NIGHT_CRUMBS: 303,
  NIGHT_FALL: 304,
  NIGHT_CRACK: 305,
  NIGHT_SHATTER: 306,
  NIGHT_CLANK: 307,
  NIGHT_BARS: 308,
  /**
   * The caves' (caves/; the user, 2026-12-28): one of the brood about to drop on him, claws on the rock, the grit
   * they loosen, a throat's rattle; drops on stone and in a pool, the shafts' wind, the stream and its fall, looped;
   * the clearing's insects, looped, and two birds; the marine taken across the chasm, his shots, the crawler's leap,
   * his yell, his scream, his body on the rock, what rises in it, his weapon down the chasm; the ship's engines,
   * looped, its ramp, its rotors, its flight and its skids on the ground. Their chunk banks them (Audio.bank()).
   */
  CAVES_WARN: 309,
  CAVES_CLAWS: 310,
  CAVES_GRIT: 311,
  CAVES_RATTLE: 312,
  CAVES_DRIP: 313,
  CAVES_PLINK: 314,
  CAVES_WIND: 315,
  CAVES_STREAM: 316,
  CAVES_FALL: 317,
  CAVES_INSECTS: 318,
  CAVES_BIRD: 319,
  CAVES_CHIRP: 320,
  CAVES_SHOT: 321,
  CAVES_LEAP: 322,
  CAVES_YELL: 323,
  CAVES_SCREAM: 324,
  CAVES_THUD: 325,
  CAVES_GURGLE: 326,
  CAVES_CLATTER: 327,
  CAVES_ENGINE: 328,
  CAVES_RAMP: 329,
  CAVES_SPIN: 330,
  CAVES_LIFT: 331,
  CAVES_LAND: 332,
  /**
   * The own feet in the caves (caves/feet.ts; the user, 2026-12-29): STEP, WADE, JUMP, DOUBLE and LAND with the rock's echo in
   * them, a passage's then a big hall's.
   */
  CAVES_STEP: 333,
  CAVES_STEP_HALL: 334,
  CAVES_WADE: 335,
  CAVES_WADE_HALL: 336,
  CAVES_JUMP: 337,
  CAVES_JUMP_HALL: 338,
  CAVES_DOUBLE: 339,
  CAVES_DOUBLE_HALL: 340,
  CAVES_FEET: 341,
  CAVES_FEET_HALL: 342,
  /**
   * The breath taken as the head comes out of the water after a dive (breath/; the user, 2026-12-29): air gulped in by an open
   * mouth, then let out, drops falling round it. In the own head: quicker and louder the longer the dive.
   */
  GASP: 343,
  /**
   * The halberd of the Dictator's guards (halberd/; issue #1225, 2026-12-30), two takes of most: each attack's wind-up,
   * its discharge as it strikes (the swing's two are its two sides), the blow on a man, one stopped on the katana, one beaten
   * aside; the shaft's foot then the head on the ground as he falls; the hum of those on guard, a loop, and the blade going
   * out as he dies. The caves' chunk banks them (Audio.bank()).
   */
  HALBERD_WIND_THRUST_A: 344,
  HALBERD_WIND_THRUST_B: 345,
  HALBERD_WIND_SWING_A: 346,
  HALBERD_WIND_SWING_B: 347,
  HALBERD_THRUST_A: 348,
  HALBERD_THRUST_B: 349,
  HALBERD_SWING_A: 350,
  HALBERD_SWING_B: 351,
  HALBERD_HIT_A: 352,
  HALBERD_HIT_B: 353,
  HALBERD_BLOCK_A: 354,
  HALBERD_BLOCK_B: 355,
  HALBERD_PARRIED: 356,
  HALBERD_BUTT: 357,
  HALBERD_FALL: 358,
  HALBERD_HUM: 359,
  HALBERD_OFF: 360,
} as const;
