// The tactics match as each team sees it over the wire (multiplayer lot 4, 2026-12-21): the room's
// view (room/view.ts) that leaves the enemies in a team's fog out of its snapshot, and the
// MSG_TACTICS frame (protocol/tactics.ts) each team gets every FRAME_EVERY seconds: its bank, the
// points, its squads' orders and the enemies it sees. Set by the tactics layer on its room
// (room.view = tacticsView(...)); the room only holds the callbacks. No DOM.
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { encodeTactics } from '../protocol/tactics';
import type { OrderKind, TacticsFrame } from '../protocol/tactics';
import type { TacticsVehicle } from '../protocol/vehicles';
import type { Room } from '../room';
import type { TeamView } from '../room/view';
import { FORMATIONS } from './formation';
import { FRAME_EVERY } from './data';
import { typesOf } from './squads';
import type { Command } from './squads';
import type { Tactics } from './tactics';
import { isCrew } from './vehicles/fleet';

/** Snapshot ticks between two frames: a frame goes with a snapshot. */
const EVERY = Math.max(SNAP_EVERY, Math.round((FRAME_EVERY * TICK_HZ) / SNAP_EVERY) * SNAP_EVERY);

/** A squad's command as the wire names it: a hold tells why it holds. */
const orderOf = (c: Command): OrderKind =>
  c.kind === 'hold'
    ? c.why === 'stop' || c.why === 'cover'
      ? c.why
      : 'hold'
    : c.kind === 'move' && c.why === 'retreat'
      ? 'retreat'
      : c.kind;

/** The enemies `team` sees through the fog (tactics.sees()), by id. */
export const seenOf = (room: Room, t: Tactics, team: number): number[] =>
  room
    .players()
    .filter(p => p.info.team !== team && t.sees(team, p.state.id))
    .map(p => p.state.id);

/** The vehicles `team` knows of: its own, those there or on their way, and the enemy's it sees, without their orders. */
export const vehiclesOf = (t: Tactics, team: number): TacticsVehicle[] => {
  const f = t.fleet;
  return (f?.list() ?? [])
    .filter(v => (v.team === team ? v.state !== 'none' : v.state === 'up' && f!.seen(team, v)))
    .map(v => {
      const r = f!.rover(v);
      const { kind, at, foe } = v.command;
      const mine = v.team === team;
      return {
        team: v.team,
        slot: v.slot,
        kind: v.kind,
        state: v.state,
        hp: v.state === 'up' ? (r.hp ?? 0) : 0,
        ...(mine ? { order: kind } : {}),
        left: f!.left(v),
        rover: v.index,
        driver: v.crew[0],
        ...(mine && foe !== undefined ? { foe } : {}),
        at: [...((mine && at) || [r.x, r.y, r.z])] as [number, number, number],
      };
    });
};

/** The frame without its vehicles nor whom it sees. */
const bare = (t: Tactics, team: number): Omit<TacticsFrame, 'seen' | 'seenTypes'> => ({
  points: t.points().map(p => ({ owner: p.owner, bar: p.bar })),
  squads: t
    .squads()
    .filter(sq => sq.team === team)
    .sort((a, b) => a.n - b.n)
    .map(sq => {
      const c = sq.command;
      return {
        n: sq.n,
        wave: sq.wave,
        order: orderOf(c),
        aggressive: sq.aggressive,
        formation: FORMATIONS.indexOf(sq.formation),
        high: t.high(sq),
        type: sq.type,
        ids: sq.ids,
        ...(c.kind === 'move' || c.kind === 'attack' ? { at: c.at } : {}),
      };
    }),
  // Its own drops, and the enemy's landing under the radar of a flank it holds (view.ts on the page).
  drops: t
    .drops()
    .filter(d => d.team === team || t.onRadar(team, d.at))
    .map(d => ({ team: d.team, n: d.n, left: d.left, due: d.due & 0xffff, at: d.at })),
  trainings: t.trainings(team),
  bank: t.bank()[team] ?? 0,
  held: t.held(),
  bought: t.bought(),
  up: t.sides(),
  of: [0, 1].map(k =>
    t
      .squads()
      .filter(sq => sq.team === k)
      .reduce((n, sq) => n + sq.ids.length, 0),
  ),
});

/** Team `team`'s MSG_TACTICS frame as the match stands, its vehicles the last chances come and its jeep being loaded with it when there are any. */
export const frameOf = (room: Room, t: Tactics, team: number): TacticsFrame => {
  const vehicles = vehiclesOf(t, team);
  // The enemies in sight and their squads' kinds: nothing of the others.
  const seen = seenOf(room, t, team);
  const types = typesOf(t.squads());
  const chances = t.chances();
  const loading = t.vehicleLoading(team);
  return {
    ...bare(t, team),
    seen,
    seenTypes: seen.map(id => types.get(id) ?? -1),
    ...(vehicles.length ? { vehicles } : {}),
    ...(chances.length ? { chances } : {}),
    ...(loading ? { loading } : {}),
  };
};

/**
 * The room's view of match `t`: each team's snapshot carries the enemies it sees, and those down
 * (a fighter shot in sight falls rather than vanishes, and a body tells nothing of the enemy's
 * plans); its frame goes every FRAME_EVERY seconds.
 */
export const tacticsView = (room: Room, t: Tactics): TeamView => ({
  seen: team =>
    new Set([
      ...seenOf(room, t, team),
      ...room
        .players()
        .filter(p => p.info.team !== team && p.state.down)
        .map(p => p.state.id),
    ]),
  // The spare crews, and an enemy's vehicle in the fog: never sent (vehicles/fleet.ts).
  absent: id => isCrew(id) && t.benched(id),
  rovers: (team, rovers) => t.fleet?.shown(team, rovers) ?? [...rovers],
  frame: (team, tick) => (tick % EVERY ? undefined : encodeTactics(frameOf(room, t, team))),
});
