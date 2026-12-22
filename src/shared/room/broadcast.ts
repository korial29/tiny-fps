// The room's snapshot (moved out of Room.tick, 2026-12-20, so that a held room sends it too:
// Room.held): every SNAP_EVERY ticks, the players' states kept for the rewind (MAX_REWIND ticks
// back) and one buffer to every peer, or one per team under a fog of war (room/view.ts). No DOM,
// no Node API.
import { MAX_REWIND, SNAP_EVERY } from '../constants/core';
import { encodeSnapshot } from '../protocol/encode';
import type { Room } from '../room';
import type { Player } from './shared';
import { VIEW_TEAMS } from './view';
import type { TeamView } from './view';

/** One buffer for everyone (every mode without a fog): transports must not mutate it. */
const sendAll = (players: Player[], encode: (shown: Player[]) => ArrayBuffer): number => {
  const snap = encode(players);
  players.forEach(p => p.conn.send(snap));
  return snap.byteLength;
};

/**
 * One buffer per team, without the enemies it does not see (room/view.ts), and the view's frame
 * when due; a peer of no team (none in tactics) gets only who both teams see. Its biggest buffer.
 */
const sendViews = (
  view: TeamView,
  now: number,
  players: Player[],
  encode: (shown: Player[], team?: number) => ArrayBuffer,
): number => {
  const seen = VIEW_TEAMS.map(t => view.seen(t));
  const sees = (t: number, p: Player) => p.info.team === t || seen[t].has(p.state.id);
  let most = 0;
  const groups = [
    ...VIEW_TEAMS.map(t => ({
      to: players.filter(p => p.info.team === t),
      sees: (p: Player) => sees(t, p),
    })),
    {
      to: players.filter(p => !VIEW_TEAMS.some(t => t === p.info.team)),
      sees: (p: Player) => VIEW_TEAMS.every(t => sees(t, p)),
    },
  ];
  groups.forEach(({ to, sees: shows }, t) => {
    if (!to.length) {
      return;
    }
    const snap = encode(
      players.filter(p => shows(p) && !view.absent?.(p.info.id)),
      t < VIEW_TEAMS.length ? t : undefined,
    );
    const frame = t < VIEW_TEAMS.length ? view.frame?.(t, now) : undefined;
    for (const p of to) {
      p.conn.send(snap);
      if (frame) {
        p.conn.send(frame);
      }
    }
    most = Math.max(most, snap.byteLength);
  });
  return most;
};

export const broadcasting = {
  /** The snapshot of tick `now` to `players`, on a snapshot's tick: its size in bytes, else undefined. */
  broadcast(this: Room, now: number, players: Player[]): number | undefined {
    if (now % SNAP_EVERY !== 0) {
      return undefined;
    }
    this.history.push({
      tick: now,
      players: players.map(p => ({ ...p.state })),
      rovers: this.rovers.map(r => ({ ...r })),
    });
    while (this.history[0].tick < now - MAX_REWIND) {
      this.history.shift();
    }
    const encode = (shown: Player[], team?: number) =>
      encodeSnapshot(
        {
          tick: now,
          players: shown.map(p => p.state),
          ...this.ctf.wire(),
          packs: this.gone.reduce((m, t, k) => (t ? m : m + 2 ** k), 0),
          balls: this.balls,
          rovers:
            team === undefined
              ? this.rovers
              : (this.view?.rovers?.(team, this.rovers) ?? this.rovers),
          doors: this.world.doors?.map(d => d.open),
          station: this.world.def.station && this.station.wire(),
        },
        shown,
      );
    const bytes = this.view ? sendViews(this.view, now, players, encode) : sendAll(players, encode);
    // Every snapshot reaches every peer (WebSocket, BroadcastChannel): a burst is sent once.
    this.balls = this.balls.filter(b => !b.burst && b.left > 0);
    return bytes;
  },
};
