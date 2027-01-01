import { takenAt } from '../../shared/infiltration/silent';
import type { SneakState } from '../../shared/infiltration/types';
import { gap2 } from '../../shared/rover/seats';
import { vacant } from '../../shared/rover/vacant';

import { ACT } from '../../shared/boss/data';
import { GLORY_HP } from '../../shared/constants/health';
import { SHIP } from '../../shared/ship/constants';
import { altitude, limits } from '../../shared/ship/pilot';
import { glory } from '../../shared/tackle';
import type { PlayerState, Rover } from '../../shared/types';
import { VEHICLE } from '../../shared/constants/core';
import { hidden } from '../../shared/world';
import type { build } from '../../shared/world';
import { actOf } from '../dictator/state';
import { isChief } from '../guards/state';
import { foughtId, officerId } from '../survival/look';
import { GLORY_ACT, OUT_HINT } from '../hud/text';
import { boarding, kmh } from '../hud/format';
import type { createHud } from '../hud/create';
import type { Controls } from './input';
import type { Renderer } from '../render';
import { NEAR_HULL } from './constants';

type World = ReturnType<typeof build>;
type Hud = ReturnType<typeof createHud>;
type Seat = { rover: number; seat: 0 | 1 } | undefined;

/** Whether the boss may be executed: stunned. */
const broken = (): boolean => actOf().act === ACT.BROKEN;

/** The prompt that goes with the rovers (a glory kill, a seat, the way out), the speed, and the ship's gauges. */
export const rideHud = (
  hud: Hud,
  ctl: Controls,
  world: World,
  me: PlayerState | undefined,
  others: PlayerState[],
  seat: Seat,
  rovers: Rover[],
  car: Rover | undefined,
  carrying: boolean,
  now: number,
  since: number,
  youTeam: number,
  team: (id: number) => number | undefined,
  /** What E does at a bunker's gun (assault/gunpost.ts): before a rover, as the room tries it. */
  gun = '',
  /** The infiltration's guards who know he is there: the others are taken from behind (infiltration/silent.ts). */
  sneak?: SneakState,
) => {
  const prey =
    me && !seat && !me.lock
      ? glory(
          me,
          // A boss only while he is stunned (shared/room/boss/execute.ts), the xeno's bite too.
          others.flatMap(p => {
            // Nor ever the caves' chief of the guards, who gets away (the user, 2026-12-31); in the palace at the usual threshold, the bite too.
            const spared = isChief(p.id) && (!!world?.caves || p.hp > GLORY_HP);
            if (team(p.id) === youTeam || (p.id === foughtId() && !broken()) || spared) {
              return [];
            }
            const hp = sneak
              ? takenAt(me, p, p.id === officerId(), !!(sneak.aware & (1 << p.id)))
              : p.hp;
            return hp === undefined ? [] : hp === p.hp ? [p] : [{ ...p, hp }];
          }),
          ctl.beast ? world : undefined,
        )
      : undefined;
  hud.rover(
    prey
      ? GLORY_ACT
      : seat
        ? now - since < OUT_HINT * 1000
          ? 'get out'
          : ''
        : gun || (ctl.beast ? '' : boarding(me, rovers, carrying)),
    car ? kmh(car) : undefined,
  );
  const [up, out] = car?.ship ? limits(car, world) : [0, 0];
  hud.ship(
    car?.ship ? { nades: car.nades ?? 0, alt: altitude(car.y - SHIP.DROP), up, out } : undefined,
  );
};

/** The health of the vehicle he sits in, and of the nearest other one within NEAR_HULL metres in sight. */
export const hullHud = (
  hud: Hud,
  world: World,
  me: PlayerState | undefined,
  seat: Seat,
  rovers: Rover[],
  pov: [number, number, number],
  rd: Renderer | undefined,
) => {
  const mine = seat && rovers[seat.rover];
  const near = rovers
    .filter(
      r => me && r !== mine && !r.wreck && !vacant(r) && gap2(r, me) < NEAR_HULL[+!!r.ship] ** 2,
    )
    .sort((a, b) => gap2(a, me!) - gap2(b, me!))[0];
  const over: [number, number, number] | undefined = near && [
    near.x,
    near.y + (near.ship ? 2.4 : 1.7),
    near.z,
  ];
  const at = over && !hidden(world, pov, over) ? rd?.project(...over) : undefined;
  hud.hull(
    mine ? (mine.hp ?? VEHICLE.HP) : undefined,
    near && at ? { hp: near.hp ?? VEHICLE.HP, at } : undefined,
  );
};

/** The title screen's line: a message first, then where the connection and the lock are. */
export const titleOf = (
  msg: string,
  open: boolean,
  ready: boolean,
  locked: boolean,
  started: boolean,
) =>
  msg ||
  (!open
    ? 'Connecting…'
    : !ready
      ? 'Joining…'
      : locked
        ? ''
        : started
          ? 'Resume'
          : 'Click to play');
