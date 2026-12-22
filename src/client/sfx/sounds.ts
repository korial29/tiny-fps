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
  /** The katana: the shing of drawing or sheathing it, the swish of a cut (played faster for a thrust, slower for a slash), the electric zap of a hit. */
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
  /** The katana coming on: its button clicked, then its edge's current crackling and buzzing. */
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
  /** Original Hunter voice: a pain rasp, a fatal throat shriek and the short radio click-call. */
  HUNTER_PAIN: 75,
  HUNTER_DEATH: 76,
  HUNTER_TAUNT: 77,
  /** Original wrist-blade mechanisms: an upward deployment and a lower, locking retraction. */
  HUNTER_BLADE_DRAW: 78,
  HUNTER_BLADE_SHEATHE: 79,
  /** The Hunter's paired blades: a rasping sweep and a bright metal impact. */
  HUNTER_BLADE_SWISH: 80,
  HUNTER_BLADE_HIT: 81,
  /** A spinning disc launch, its return whistle, and the catch against the wrist bracer. */
  HUNTER_DISC_THROW: 82,
  HUNTER_DISC_RETURN: 83,
  HUNTER_DISC_CATCH: 84,
  /** A rising three-step target lock and a heavy shoulder-mounted laser discharge. */
  HUNTER_LOCK: 85,
  HUNTER_LASER: 86,
  /** The harpoon's next bolt racked in from behind: steel sliding along steel, then the lock home. */
  HARPOON_RELOAD: 87,
  /**
   * The Hunter's views (the user, 2026-11-23): the flash of a view switched with V, then, while a
   * special one is on, a heart beating and a radio that barely holds its station, both looped.
   */
  HUNTER_FLASH: 88,
  HEARTBEAT: 89,
  STATIC: 90,
  /**
   * The shoulder cannon taking a foe in its sight (the user, 2026-11-23; the
   * first 5 s of a reference recording, analysed): three dry clicks round
   * 700 Hz 75 ms apart and a breath of noise, then HUNTER_SEEK, looped until the lock: a steady
   * electronic hum at 1.5 kHz over a fainter 1.2 kHz, each buzzing at 65 Hz.
   */
  HUNTER_TRACK: 91,
  HUNTER_SEEK: 92,
  /** A harpoon bolt striking (the user, 2026-11-24: a shock, not a laser's splash). */
  HARPOON_HIT: 93,
  /**
   * The harpoon unfolding as it comes to hand (HARPOON_DRAW, 1.1 s): a catch let go, the slide and
   * the stock grinding out, a ratchet over them, and a heavy lock as they reach their stops.
   */
  HARPOON_OPEN: 94,
  /**
   * The Hunter's radio (the user, 2026-11-24: sounds and radio voices of his own): CLICKS his
   * rattle, a trill of throat clicks over a low gurgle; GROWL a deep rolling roar.
   */
  HUNTER_CLICKS: 95,
  HUNTER_GROWL: 96,
  /** A step in shallow water: a splash with spray and a bubble rising; also a body entering the water, lower. */
  WADE: 97,
  /** A swimmer's stroke through the water, looped: a low wash with a rustle over it, louder with his speed. */
  SWIM: 98,
  /**
   * A melee hit's own sounds (the user, 2026-11-28: the most feedback): SLICE the katana through
   * flesh, a wet tearing hiss over a thump with the blade's crackle in it; REND the claws, three
   * quick tears; KILL the blow that puts him down, a deep boom with a ring; SEVER a limb taken off,
   * a wet crunch.
   */
  SLICE: 99,
  REND: 100,
  KILL: 101,
  SEVER: 102,
  /**
   * A shot with a double damage running (the user, 2026-11-28: a sound over the shot's, as Quake 3's
   * quad damage has; ours is our own): a deep growl throbbing up, a fifth and a sub under it, and a
   * metallic ring over it.
   */
  FURY: 103,
  /**
   * The power-ups taken (the user, 2026-11-28): FURY_TAKE a growl swelling up two octaves under a
   * dark chord, throbbing, and a strike at its top; PLATE_TAKE a heavy metal clang, a bright major
   * chord rising out of it and a shimmer: the armour's sound, bigger.
   */
  FURY_TAKE: 104,
  PLATE_TAKE: 105,
  /**
   * The shoulder cannon's ball striking (the user, 2026-11-29: frightening and powerful): an
   * electric crack, a thunderclap's boom diving under it, a sizzle of arcing and a rumble rolling
   * off.
   */
  HUNTER_SHOCK: 106,
  /**
   * The disc taken off the belt, then its blades snapping out once the arm is up (the user,
   * 2026-11-30: a slicing sound): the clip, then a catch let go, steel hissing out and a bright
   * ring as the six blades lock.
   */
  HUNTER_DISC_OPEN: 107,
  /**
   * The ninja's own weapons (the user, 2026-11-30): a shuriken whirring off, the yumi let go and
   * drawn, the kusarigama's chain thrown, a bomb thrown (the smoke bomb too), a smoke bomb breaking and steel biting
   * where one of them strikes.
   */
  NINJA_SHURIKEN: 108,
  NINJA_BOW: 109,
  NINJA_BOW_DRAW: 110,
  NINJA_CHAIN: 111,
  NINJA_BOMB: 112,
  NINJA_SMOKE: 113,
  NINJA_HIT: 114,
  /**
   * The flak shotgun (the user, 2026-12-01; layers/flak.ts): a barrel's blast, both barrels', a
   * shard's ping off a brush, and its reload: broken open, the shells pushed home, snapped shut.
   */
  FLAK_SHOT: 115,
  FLAK_BUCK: 116,
  FLAK_PING: 117,
  FLAK_BREAK: 118,
  FLAK_SHELLS: 119,
  FLAK_SNAP: 120,
  /** The kusarigama (layers/kusarigama.ts): its weight whirled, its chain catching a foe, and reeled in, and a sweep of its sickle. */
  NINJA_WHIRL: 121,
  NINJA_HOOK: 122,
  NINJA_RATTLE: 123,
  NINJA_REAP: 124,
  /**
   * A saber lock (layers/duel.ts; the user, 2026-12-04): the blades meet, grind on each other, are
   * heaved by a press; then one side breaks through, or both are thrown apart.
   */
  DUEL_CLASH: 125,
  DUEL_GRIND: 126,
  DUEL_HEAVE: 127,
  DUEL_BREAK: 128,
  DUEL_BURST: 129,
  /**
   * The rocket launcher (layers/rocket.ts; the user, 2026-12-04): its drum turning, a rocket rammed
   * home, a volley leaving, a grenade's bounce, an explosion.
   */
  ROCKET_TURN: 130,
  ROCKET_LOAD: 131,
  ROCKET_LAUNCH: 132,
  ROCKET_BOUNCE: 133,
  ROCKET_BLAST: 134,
  /**
   * A footstep on each surface but stone, which keeps STEP (layers/steps.ts; the user, 2026-12-09):
   * a plate's ringing clank, a plank's hollow knock, a pane's bright tick, cloth's muffled pat, a
   * crunch in sand and one in the moon's dust; then LAND_HEAVY, the layer under LAND after a big
   * drop: the body's thud, the kit's rattle and a grunt.
   */
  STEP_METAL: 135,
  STEP_WOOD: 136,
  STEP_GLASS: 137,
  STEP_SOFT: 138,
  STEP_SAND: 139,
  STEP_DUST: 140,
  LAND_HEAVY: 141,
  /**
   * A shot bursting on the world, by what it struck (layers/impacts.ts; the user, 2026-12-09):
   * stone's dry crack and grit, metal's bright ping and inharmonic ring, wood's hollow knock,
   * glass's short high tink, cloth's muffled thud, and sand's soft hiss-puff (the moon's dust plays
   * it pitched up).
   */
  IMPACT_STONE: 142,
  IMPACT_METAL: 143,
  IMPACT_WOOD: 144,
  IMPACT_GLASS: 145,
  IMPACT_SOFT: 146,
  IMPACT_SAND: 147,
  /**
   * The Tesla gun as powerful lightning (layers/tesla.ts; the user, 2026-12-12): a thunder crack as
   * its bolt goes out, a snarl looped over the buzz as it grips and heats, a snap over them at
   * random, a clack as it grips a foe, and a hiss and a rumble as it is let go.
   */
  TESLA_CRACK: 148,
  TESLA_SNARL: 149,
  TESLA_SNAP: 150,
  TESLA_CLACK: 151,
  TESLA_TAIL: 152,
  /** A survival crawler's cry as it leaps at a face (cry/; the user, 2026-12-13): one of three variants. */
  CRAWLER_LEAP: 153,
  /** The plasma pistol cooling once a series of shots stops (layers/plasma.ts; the user, 2026-12-15). */
  PLASMA_TAIL: 154,
  /**
   * The own aimed shot that hit a foe's head (layers/head.ts; the user, 2026-12-09), over the HIT
   * the snapshot plays: a hard click and a bright ping that jumps up a fifth, short and apart from
   * HIT's single ping.
   */
  HEAD_HIT: 155,
  /**
   * The landing's shell fire (shell/; issue #964, the user, 2026-12-19): the whistle rising as a
   * shell comes down on its mark, its blast in the sand, and the ringing in the ears of who stood
   * near it. The landing's chunk banks them (Audio.bank()).
   */
  SHELL_WHISTLE: 156,
  SHELL_BLAST: 157,
  SHELL_RING: 158,
  /**
   * A landing barge heard (sfx/barge/; the user, 2026-12-22): its diesel's drone, looped and
   * placed at its stern while it runs, and its bow ramp dropped open, the chains let go and the
   * steel crashing onto the sand and the surf. The landing's chunk banks them (Audio.bank()).
   */
  BARGE_ENGINE: 159,
  BARGE_RAMP: 160,
  /**
   * The xeno's charged claws (layers/claws.ts; the user, 2026-12-22): the air stirred as its arm is
   * raised, and the whoosh of the charged blow, with CLAW.
   */
  XENO_SWEEP: 161,
  XENO_WHOOSH: 162,
} as const;
