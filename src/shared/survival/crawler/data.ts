// Survival's crawlers and zombies (the user, 2026-12-12): a small long-legged xeno that leaps
// at a human's face; one that lands on a weak one latches onto his head and kills him, and his body
// rises as a zombie with the crawler riding it. The tuned numbers, read by kits.ts, leap.ts and the
// room's waves (room/waves.ts, latch.ts, zombie.ts). Health is in the game's points: a man has
// HP_MAX (8), so the user's "15 damage" and "30 HP or less" (of a hundred) are read as shares of it.

/** PlayerInfo.kind: what a survival bot of the xenos' side is, beyond its class. GUARD: a man of the Dictator's, in the caves (caves/) and in his palace (room/boss.ts), whatever the mode. */
export const KIND = { CRAWLER: 1, ZOMBIE: 2, GUARD: 3 } as const;

/** The first wave that brings crawlers (the user, 2026-12-12: from wave 2). */
export const CRAWLER_FROM = 2;

/**
 * One bot in CRAWLER_SHARE of a wave is a crawler: one to three xenos (the user, 2026-12-12),
 * rounded, so that a lone marine's second wave of three already has one.
 */
export const CRAWLER_SHARE = 4;

/** A crawler's health: low, one or two shots (a survival xeno has 6). */
export const CRAWLER_HP = 2;

/** How much faster than a man a crawler runs on the ground (the xeno's XENO_PACE is 1.25). */
export const CRAWLER_PACE = 1.5;

/**
 * The crawler's body to a man's, as the client draws it until its own model (lot 2): the xeno
 * scaled down about its feet.
 */
export const CRAWLER_SCALE = 0.4;

/**
 * The cylinder every hit meets on a crawler, its radius and height, metres (body.ts; the user,
 * 2026-12-12: the hitbox matches what is seen, was a crouching man's 0.4 and 0.9 for balls alone
 * and a standing man's 1.8 for the rest). The Husk is 0.45 tall to its knees, its body 0.25 wide
 * and its feet 1 m apart: the body and the thick of the legs, not their span.
 */
export const CRAWLER_BOX = [0.3, 0.5];

/** Metres over its feet the middle of a crawler's body is, that reaches a face. */
export const CRAWLER_MID = 0.3;

/**
 * The leap (the user, 2026-12-12: "it leaps at a human's face from a few metres"): up to LEAP_FAR
 * metres on the ground, the face no more than LEAP_RISE metres over or under its body, in sight; it
 * flies at LEAP_SPEED m/s along the ground (from close, slower, in LEAP_SHORT s at least) on an arc
 * that ends at the face.
 */
export const [LEAP_FAR, LEAP_RISE, LEAP_SPEED, LEAP_SHORT] = [5, 2, 9, 0.25];

/**
 * Where a face is reached (2026-12-12, the playtest: no leap ever hit): the man's body stops the
 * crawler's at two PLAYER_R from his axis (physics/crowd.ts), so the arc ends FACE_OFF short of
 * his axis, and a leap reaches the face within FACE_REACH of the axis along the ground and FACE_DY
 * over or under his eyes.
 */
export const [FACE_OFF, FACE_REACH, FACE_DY] = [0.8, 1, 0.45];

/** Ticks a leap flies at most past the arc's own time before it is a miss. */
export const LEAP_SPARE = 6;

/**
 * The horizontal pull (m/s²) a crawler in flight turns its leap with, toward the face it aims at
 * (the playtest, 2026-12-12: without it, more than half the leaps at a running bot ended 1 to 2 m
 * off his face).
 */
export const LEAP_STEER = 30;

/**
 * Ticks between the end of a leap and the next (the user, 2026-12-12: it harasses its man, leap
 * after leap, with short gaps).
 */
export const LEAP_COOL = 30;

/**
 * A leap that reaches the face takes LEAP_HP (the user's 15 of a hundred: 1 of HP_MAX 8, 12 %) and
 * the crawler hops back off him, BOUNCE_BACK m/s back and BOUNCE_UP m/s up, its keys dead
 * LEAP_BOUNCE ticks; a missed one leaves it lying stunned on the ground LEAP_MISS ticks (the user,
 * 2026-12-12: "briefly vulnerable").
 */
export const [LEAP_HP, LEAP_BOUNCE, LEAP_MISS] = [1, 30, 60];
export const [BOUNCE_BACK, BOUNCE_UP] = [5, 3];

/**
 * A leap that lands on a man with LATCH_HP health or less latches onto his head (the user's 30 of
 * a hundred: 2 of HP_MAX 8, 25 %): a glory kill (room/duel.ts) of GLORY_TICKS (2 s) that nothing
 * stops, then he dies.
 */
export const LATCH_HP = 2;

/** Metres in front of the victim the latched crawler stands while it is on his head. */
export const LATCH_NEAR = 0.45;

/** A zombie's name in the roster, over its head and in the kill feed (the user, 2026-12-12). */
export const ZOMBIE_NAME = 'Zombie';

/**
 * Seconds after the latch's kill the body, lying where it fell, turns into the zombie (the user,
 * 2026-12-12): the clients stop drawing the victim's own body then, and the zombie lies in its
 * place, in its pose, for its RISE.
 */
export const ZOMBIE_RISE = 2;

/**
 * The zombie's rise from the body (the user, 2026-12-12, round 5): RISE seconds in all, made of
 * RISE_PHASES, seconds each: lying still, convulsing as the claws grow, getting up. It neither
 * moves nor strikes meanwhile, but it can be shot: its body is a crouching man's then, and a shot
 * in its head bursts the crawler and ends it.
 */
export const RISE_PHASES = [1, 1, 1] as const;
export const RISE = RISE_PHASES[0] + RISE_PHASES[1] + RISE_PHASES[2];

/** A zombie's speed, m/s, on the ground: slower than a man's walk (his crouch is 3, his run 6). */
export const ZOMBIE_SPEED = 2.5;

/** A zombie's health: a man's (HP_MAX). A shot in the head kills it at once. */
export const ZOMBIE_HP = 8;

/** How much harder a zombie's claws strike than a xeno's (XENO_CLAW 2): 3 a swipe. */
export const ZOMBIE_BITE = 1.5;
