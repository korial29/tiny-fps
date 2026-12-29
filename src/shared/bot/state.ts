import type { Arm } from './arsenal';
import type { Step, Vec3 } from '../nav';
import { Sortie } from '../sortie';
import { Valet } from '../valet';
import { Lift } from './lift';
import type { World } from '../world';
import { DASH_GAP, REPLAN, SKILL } from './constants';
import type { Stalk } from './caves/stalk';
import { Lurk } from './lurk';
import { Sure } from './sure';
import { personaOf } from './persona';
import type { Flight, Persona } from './types';

export class BotState {
  public readonly id: number;

  /** Its way: the points it goes through, walking or on a leg; the last is its goal or as near as it gets. */
  protected steps: Step[] = [];

  /** The goal of the way, and the tick it was planned. */
  protected goal: Vec3 | undefined;

  protected plannedWhy = '';

  protected planned = 0;

  /** Tick the carrier reached home during a flag exchange, or 0 while it is still on the way. */
  protected flagWait = 0;

  /** Tick of the last grounded rack search, and the path to its chosen rack. */
  protected rackChecked = -REPLAN;

  protected rackTarget?: Vec3;

  protected rackSteps?: Step[];

  /** The step it is on; steps.length once there. */
  protected step = 0;

  protected flight: Flight | undefined;

  /**
   * The times a stuck ordered bot has planned afresh (unstick.ts): each takes the next of the
   * world's routes in plan(), not the quickest way, till its order's goal moves. 0 without one.
   */
  protected reroute = 0;
  /** The best distance to the point it walks to, and the tick it was last bettered. */
  protected best = Infinity;

  protected better = 0;

  protected ticks = 0;

  /** Where it aims, the enemy it aims at and since when. */
  protected aim = 0;

  protected pitch = 0;

  protected foe = -1;

  protected since = 0;

  /** Its aim's wander off the target, yaw and pitch, and the target's speed as it has made it out. */
  protected err = 0;

  protected errUp = 0;

  protected speed: Vec3 = [0, 0, 0];

  /** Its shot count when it met the target, the shots it fires past him first, and to which side. */
  protected shot = 0;

  protected warned = 0;

  protected railWarnings = 0;

  protected past = 1;

  /** Radians the shot it fires this tick goes aside of its aim: one of Persona.fail (fight()). */
  protected flinch = 0;

  /** The cuts of its katana so far, and whether the one under way goes wide (a ninja's, NINJA_STRAY). */
  protected cuts = 0;

  protected stray = false;
  /** The tick its katana's guard comes down, and the ticks left in its foe's cut as last seen (shields(), combat.ts). */
  protected warded = 0;
  protected foeSwing = 0;

  /** Whether it pulled the trigger last tick: the pistol's shot leaves as it lets go. */
  protected pulled = false;

  /** The tick of its last tap of the pistol let through (paced()). */
  protected tapped = -Infinity;

  /** The weapon in hand of a class that has its own (arsenal.ts), and the tick it may take another. */
  protected arm: Arm | undefined;

  protected armed = 0;

  /** A guard's flag and round, the point it goes to, the tick it leaves it, and where it looks there. */
  protected base: Vec3 | undefined;

  protected posts: { at: Vec3; look: number }[] = [];

  protected post = 0;

  protected stop = 0;

  protected gaze: number | undefined;

  /** King of the hill: the spot of the zone it walks to, and the tick it draws another (bot/zone/). */
  protected spot: Vec3 | undefined;

  protected spotTill = 0;

  /** The tick it last fought each enemy, by id. */
  protected met = new Map<number, number>();

  /** The enemy it shot to hit this tick, -1 for none: the room hands it to the others as `hunters`. */
  public hunting = -1;

  protected last: Vec3 = [0, 0, 0];

  protected world: World | undefined;

  /** Where it looks walking, turned a little each tick; the side of its last detour; its last dash. */
  protected look = 0;

  protected side = 1;

  protected dashed = -DASH_GAP;

  protected readonly persona: Persona;

  /** Its own random numbers, seeded by its id: the same match plays the same on every host. */
  protected seed: number;

  /** The way it strafes in a fight (1 left, -1 right) and the tick it may turn back. */
  protected strafing = 1;

  protected turnBack = 0;

  /** Why it goes where it goes, and the keys it last pressed: for its view(). */
  protected why = '';

  protected keys = 0;

  /**
   * Under a commander's order this tick (Sight.order): its jumps always succeed (sure/), so a link
   * another came down off is as good as any.
   */
  protected bidden = false;

  /** Its flight bent to a floor when it falls under an order (sure/): the room runs it. */
  public readonly sure = new Sure();

  /** The health pack it went for when it last weighed one (mend()). */
  protected pack: Vec3 | undefined;

  /** The balls it has weighed, by shooter and count: it decides once whether to get out of the way. */
  protected weighed = new Set<number>();

  /** The tick it last weighed a ball coming at it (DUCK_GAP). */
  protected ducked = -Infinity;

  /** Its errand to the orbital station, when it has one. */
  protected sortie = new Sortie();

  /** Its rides in a rover, and whether it was at the wheel last tick. */
  protected valet = new Valet();

  protected riding = false;

  /** Its lifts in seat 1 beside a mate at the wheel (bot/lift/). */
  protected lift = new Lift();

  /**
   * Whether it jumps unlike the marine the routes were flown with (the ninja, the xeno): it
   * steers every leap in the air to come down on its point, as the moon's (`land`).
   */
  protected steer = false;

  /** Whether it climbs the walls it holds, the xeno: it goes by its own mesh (`navOf`). */
  protected climbs = false;

  /** Its ambush from a wall, the xeno's (lurk.ts). */
  protected lurk = new Lurk();
  /** Its way over the ceiling, the caves' brood's alone: given by their room (room/caves.ts bring()). */
  public stalk?: Stalk;

  /**
   * Its place among its team's bots when it joined (the room's count of them; its id when alone):
   * what tells it from its teammates (the route it prefers, its dash gap, its guard's way round),
   * so that both teams have the same spread whatever ids they got (#690: ids alternate red, blue).
   */
  protected readonly mate: number;

  /** `own`: what sets it apart from the character its id and its skill give it. */
  public constructor(id: number, skill = SKILL, mate = id, own: Partial<Persona> = {}) {
    this.id = id;
    this.mate = mate;
    this.persona = { ...personaOf(id, skill), ...own };
    this.seed = id * 2654435761 + 1;
  }

  /** A number in [0, 1) from its own sequence. */
  protected rnd(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2 ** 32;
  }
}
