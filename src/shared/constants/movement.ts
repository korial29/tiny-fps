// The movement's numbers (physics.ts).
import { RUN_SPEED } from './core';

// Movement (physics.ts). Speeds in m/s, rates in m/s², durations in ticks of 1 / TICK_HZ s. The
// timers go on the wire in 3, 6 or 8 bits (protocol.ts): keep the coyote and buffer windows within 7,
// DASH_COOLDOWN and STUMBLE_TICKS within 63, the other times within 255.

/** Ground acceleration toward the wished direction: from standing to RUN_SPEED in 0.12 s. */
export const ACCEL = 50;
/** Ground deceleration with no direction held: strong, a stop takes about 0.15 s. */
export const FRICTION = 45;
/**
 * How fast the speed across the wished direction is killed on the ground. A gentle turn keeps
 * nearly all the speed, a turn of 90 degrees loses it all and starts again from RUN_SPEED.
 */
export const GRIP = 45;
/** How fast a speed above the current top speed falls back to it (sprint released, dash over). */
export const DECAY = 12;
/** Acceleration in the air toward the wished direction. The speed never grows from it, see AIR_SPEED. */
export const AIR_ACCEL = 14;
/** The speed air control may build up to; a faster player keeps his speed and only turns. */
export const AIR_SPEED = RUN_SPEED;

/** Top speed after about a second of sprinting forward (Shift held, forward held). */
export const SPRINT_SPEED = 9;
/** Acceleration from RUN_SPEED to SPRINT_SPEED: 3 m/s over 1 s. */
export const SPRINT_ACCEL = 3;

/** Dash: a burst of this speed in the wished direction (forward without a key), no gravity. */
export const DASH_SPEED = 16;
/** Ticks the burst lasts (0.17 s, about 2.7 m). */
export const DASH_TICKS = 10;
/** The speed left after the burst; it then falls to the top speed at DECAY. */
export const DASH_EXIT_SPEED = 10;
/** Ticks from one dash to the next dash, burst included (1 s). */
export const DASH_COOLDOWN = 60;

/** The extra jump in the air: weaker than the first one, so a walk and a double jump stay short. */
export const DOUBLE_JUMP_SPEED = 6;
/** Air jumps that landing, a wall-run and a ledge grab give back. */
export const AIR_JUMPS = 1;
/** Ticks after walking off an edge in which a jump still works (0.1 s). */
export const COYOTE_TICKS = 6;
/**
 * Ticks a jump press is remembered after its own (0.1 s): pressed this close to the ground, it
 * goes off on landing. The state counts it as JUMP_BUFFER_TICKS + 1, which must fit 3 bits.
 */
export const JUMP_BUFFER_TICKS = 6;

/** Height of the cylinder when sliding or crouching, and the eye in it. */
export const LOW_H = 0.9;
export const LOW_EYE = 0.7;
/** Speed from which a crouch is a slide (above RUN_SPEED: only a sprint slides). */
export const SLIDE_MIN_SPEED = 7.5;
/** A slide bleeds speed at this rate (a sprint of 9 m/s is down to 5 after a second)... */
export const SLIDE_DECEL = 4;
/** ...and ends under this speed, or after this many ticks (1 s), into a crouch or a stand. */
export const SLIDE_END_SPEED = 4.5;
export const SLIDE_TICKS = 60;
/** Top speed of a crouch walk. */
export const CROUCH_SPEED = 3;

/**
 * Wall-run: in the air with forward held, running at least WALLRUN_MIN_SPEED (m/s, a normal run is
 * 6) toward or along a wall within reach starts it; under WALLRUN_KEEP_SPEED it ends.
 */
export const WALLRUN_MIN_SPEED = 4.5;
export const WALLRUN_KEEP_SPEED = 3.5;
/** Speed lost along the wall, m/s². */
export const WALLRUN_DRAG = 1.5;
/** Longest run, in ticks (1.25 s). */
export const WALLRUN_TICKS = 75;
/**
 * Gravity during the run, as a share of GRAVITY. The start lifts the rise to at least
 * WALLRUN_LIFT and holds it to at most WALLRUN_VY_MAX (m/s).
 */
export const WALLRUN_GRAVITY = 0.15;
export const WALLRUN_LIFT = 2;
export const WALLRUN_VY_MAX = 3;
/** How far from the cylinder a wall still counts as next to it (m). */
export const WALL_REACH = 0.5;
/**
 * The share of the speed that may point into the wall for a run to start (0.75 is 49 degrees off
 * the wall), and the share that may point away from it. A run starting at an angle is turned
 * along the wall and keeps WALL_TURN_KEEP of its speed (a parallel one keeps all of it).
 */
export const WALL_PARALLEL = 0.75;
export const WALL_AWAY = 0.2;
export const WALL_TURN_KEEP = 0.9;
/** Speed at which a run draws the body in to the wall when it starts up to WALL_REACH away (m/s). */
export const WALL_PULL = 4;
/** A kick-off from the wall: speed away from it and upward, and a push along the run (m/s). */
export const WALL_KICK_SPEED = 6.5;
export const WALL_KICK_UP = 7.5;
export const WALL_KICK_BOOST = 2;

/** Ledge grab: a top this far above the feet (m) can be caught, if the player faces it (cosine). */
export const GRAB_MIN = 1.2;
export const GRAB_MAX = 2.4;
export const GRAB_FACING = 0.5;
/** A hand's reach beyond the cylinder (m), and the gap left between the hanging body and the wall. */
export const GRAB_REACH = 0.2;
export const GRAB_GAP = 0.03;
/** Feet this far under the ledge (m) when hanging, and how fast the body settles there (m/s). */
export const HANG_H = 2;
export const HANG_SNAP = 8;
/** A forward press climbs from this tick of the hang (0.1 s); with nothing held the hand slips at HANG_SLIDE. */
export const HANG_MIN_TICKS = 6;
export const HANG_SLIDE_TICKS = 30;
/** Climb: the body rises to the top at this speed (m/s), then moves CLIMB_INSET in from the edge. */
export const CLIMB_RISE = 8;
export const CLIMB_INSET = 0.2;
export const CLIMB_FWD_SPEED = 5.5;
/** Safety: a climb that has not ended after this many ticks ends where it is. */
export const CLIMB_MAX_TICKS = 40;
/** Speed forward when the climb ends (m/s). */
export const CLIMB_EXIT_SPEED = 3;
/** Jumping off a ledge facing away from it: speed away and upward (m/s). */
export const VAULT_SPEED = 4;
export const VAULT_UP = 6;

/**
 * The tackle (tackle.ts, room.ts): a dash or a slide into an enemy carrier. The tackler's body
 * reaches TACKLE_REACH metres past touching the carrier's, as the tackler drew him.
 */
export const TACKLE_REACH = 0.3;
/** Ticks before a tackler may tackle again (0.5 s): one dash that carries through two carriers tackles one. */
export const TACKLE_COOLDOWN = 30;
/**
 * The stumble a tackle leaves (physics.ts, `stumble()`): the carrier cannot sprint, dash or jump
 * for STUMBLE_TICKS (0.8 s), walks at STUMBLE_SPEED at most, and is thrown STUMBLE_KNOCK m/s along
 * the tackler's way, a speed that slides out at STUMBLE_DRAG m/s² (about a metre).
 */
export const STUMBLE_TICKS = 48;
export const STUMBLE_SPEED = 2.5;
export const STUMBLE_KNOCK = 6;
export const STUMBLE_DRAG = 12;
/**
 * The bump (2026-12-11, the user: the bump; tackle.ts, room/harm.ts): a dash's burst or a slide
 * into an enemy who carries no flag. He staggers in the tackle's stumble (STUMBLE_TICKS, thrown
 * STUMBLE_KNOCK along the charger's way) and his hands stop while it runs (`bump`, gun.ts). The
 * charger's burst ends and his speed on the floor plane drops to BUMP_SPEED, under SLIDE_END_SPEED
 * so a slide ends on the hit; he bumps again BUMP_COOLDOWN ticks (1 s) later at the soonest, a
 * count of its own (`ram`): the tackle keeps its TACKLE_COOLDOWN.
 */
export const BUMP_SPEED = 4;
export const BUMP_COOLDOWN = 60;

/**
 * The landing of a big drop, as in Mirror's Edge (the user, 2026-12-08). A drop from ROLL_DROP m or
 * more (for the base class: the height goes as the square of the class's jump, so that no class's
 * jump and double jump on a flat floor ever reach it: 2.1 m at most for the base class, its own
 * 3.6 m for the 1.3 times jump against 5.9 m, 4.25 m for the xenomorph's against 7 m; on any map's
 * gravity, as the height is measured from the landing's speed and the map's own pull) ends in a
 * roll when crouch was held or let go at most ROLL_WINDOW ticks before the touchdown, and in a
 * hard landing otherwise. No damage: fall damage stays FALL_SAFE's.
 */
export const ROLL_DROP = 3.5;
/** Ticks (0.3 s) before the touchdown in which a crouch press still rolls. */
export const ROLL_WINDOW = 18;
/** Ticks (0.65 s) of a roll: low, no dash or shot, the speed kept. */
export const ROLL_TICKS = 39;
/**
 * Ticks (0.13 s, the hands planted and the shoulder down) before a roll can be jumped out of: a
 * roll onto a short roof carries on into the next jump instead of off its edge.
 */
export const ROLL_LOCK = 8;
/** The least speed of a roll (m/s), along the look: a drop straight down rolls forward too. */
export const ROLL_MIN_SPEED = 3;
/** Ticks (0.45 s) of a hard landing's stagger: no jump or dash, at a walk. */
export const HARD_TICKS = 27;
/** The share of the horizontal speed a hard landing keeps. */
export const HARD_KEEP = 0.2;
/** The walk of a hard landing's stagger (m/s). */
export const HARD_SPEED = 2;

/**
 * The vault over a low obstacle (MODE.VAULT), as in Mirror's Edge: automatic while running (the
 * user, 2026-12-08). Running on the ground with forward held at VAULT_MIN_SPEED or more (a run is
 * 6 m/s; a crouch walk, a stumble or a hard landing's stagger never vault) toward a box whose top
 * is more than a step (STEP_H) and at most VAULT_HIGH over the feet, the body goes over it with
 * its speed kept. Under VAULT_HIGH a top is out of a ledge grab's reach (GRAB_MIN): the two never
 * meet.
 */
export const VAULT_MIN_SPEED = 4.5;
export const VAULT_HIGH = 1.2;
/** The cosine of the most the look and the run may be off the obstacle's face (45 degrees). */
export const VAULT_FACING = 0.7;
/**
 * An obstacle up to VAULT_DEPTH m deep along the run is vaulted over, the body landing beyond it;
 * a deeper one is vaulted onto, ending on its top CLIMB_INSET in from the edge (the user,
 * 2026-12-08).
 */
export const VAULT_DEPTH = 1;
/**
 * Over an obstacle the floor beyond is at most VAULT_DROP m under the take-off's: a parapet at a
 * roof's edge stops the runner as before, it never throws him off the roof (the user, 2026-12-08).
 */
export const VAULT_DROP = 1.5;
/**
 * Ticks (0.13 s) before the body would meet the face at its speed when the vault starts, and
 * ticks (0.1 s) the feet take to rise to VAULT_CLEAR m over the top, eased out: always before
 * the cylinder reaches the face (the user, 2026-12-08).
 */
export const VAULT_LEAD = 8;
export const VAULT_RISE = 6;
export const VAULT_CLEAR = 0.05;
/** Safety: a vault that has not landed after this many ticks (1 s) goes on as a fall. */
export const VAULT_MAX_TICKS = 60;
/**
 * The other players are soft solids (2026-12-11, the user: soft player collision; everyone
 * collides, teammates too, and nobody stands on a head). Each step a mover overlapping another is
 * pushed out by CROWD_PUSH of the overlap, at most CROWD_MAX m (3.6 m/s), and loses his speed
 * into him (physics/crowd.ts). A walker leaning on another settles 2 cm into him
 * (ACCEL / TICK_HZ² (1 - CROWD_PUSH) / CROWD_PUSH); a sprinter's 15 cm step into him is gone in
 * five steps. The cap keeps a deep overlap (a spawn on someone, a host and a client that saw the
 * other in different places) from snapping apart.
 */
export const CROWD_PUSH = 0.4;
export const CROWD_MAX = 0.06;
