// What a step of gun.ts struck, for the host to resolve (its own file: gun/melee.ts returns it too).
/** What a step struck, for the host to resolve: nothing, a shot (a plasma ball), the katana's cut, a rail gun's beam, a laser rifle's shot, or a grenade from its launcher. */
export const STRIKE = {
  NONE: 0,
  SHOT: 1,
  CUT: 2,
  RAIL: 3,
  LASER: 4,
  NADE: 5,
  DISK: 6,
  RING: 7,
  /** The flak shotgun: one barrel of shards (flak/shells.ts shards()), or both of pellets (pellets()). */
  FLAK: 8,
  BUCK: 9,
  /** The rocket launcher's volley: `power` rockets, or bouncing grenades. */
  ROCKETS: 10,
  BOUNCERS: 11,
  /** A shot of the Hunter's wrist laser (repeater/trigger.ts). */
  PULSE: 12,
} as const;
export type Strike = (typeof STRIKE)[keyof typeof STRIKE];
