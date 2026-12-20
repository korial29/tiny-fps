// The room's snapshot (moved out of Room.tick, 2026-12-20, so that a held room sends it too:
// Room.held): every SNAP_EVERY ticks, the players' states kept for the rewind (MAX_REWIND ticks
// back) and one buffer to every peer. No DOM, no Node API.
import { MAX_REWIND, SNAP_EVERY } from '../constants/core';
import { encodeSnapshot } from '../protocol/encode';
import type { Room } from '../room';
import type { Player } from './shared';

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
    // One buffer for everyone: transports must not mutate it.
    const snap = encodeSnapshot(
      {
        tick: now,
        players: players.map(p => p.state),
        ...this.ctf.wire(),
        packs: this.gone.reduce((m, t, k) => (t ? m : m + 2 ** k), 0),
        balls: this.balls,
        rovers: this.rovers,
        doors: this.world.doors?.map(d => d.open),
        station: this.world.def.station && this.station.wire(),
      },
      players,
    );
    players.forEach(p => p.conn.send(snap));
    // Every snapshot reaches every peer (WebSocket, BroadcastChannel): a burst is sent once.
    this.balls = this.balls.filter(b => !b.burst && b.left > 0);
    return snap.byteLength;
  },
};
