/** Ticks kept for the percentiles: 10 s at 60 Hz. */
const KEPT = 600;

/** What Room.stats() reports. Durations are in milliseconds. */
export interface RoomStats {
  /** Ticks measured since the room started (the ring keeps the last 600). */
  ticks: number;
  tickP50: number;
  tickP99: number;
  tickMax: number;
  /** How late the timer callbacks ran against their period: p99 and max. */
  lateP99: number;
  lateMax: number;
  /** Callbacks that replayed more than one tick (snapshots leave in a burst). */
  catchUps: number;
  /** Ticks cut off by the backlog drop (`acc %= dt`, or MAX_CATCH_UP reached). */
  dropped: number;
  /** Size of the last snapshot sent, in bytes. */
  snapBytes: number;
  humans: number;
  bots: number;
}

/**
 * Cheap counters of the host loop: two fixed ring buffers and a few integers, nothing allocated
 * per tick. Sorting happens in summary() only, when someone asks.
 */
export class TickStats {
  private durs = new Float64Array(KEPT);
  private lates = new Float64Array(KEPT);
  private nTick = 0;
  private nLate = 0;
  catchUps = 0;
  dropped = 0;
  snapBytes = 0;

  tick(ms: number): void {
    this.durs[this.nTick++ % KEPT] = ms;
  }

  /** One timer callback: how late it ran, how many ticks it replayed, how many it dropped. */
  callback(late: number, ran: number, dropped: number): void {
    this.lates[this.nLate++ % KEPT] = late;
    this.catchUps += ran > 1 ? 1 : 0;
    this.dropped += dropped;
  }

  summary(humans: number, bots: number): RoomStats {
    const d = this.durs.slice(0, Math.min(this.nTick, KEPT)).sort();
    const l = this.lates.slice(0, Math.min(this.nLate, KEPT)).sort();
    const at = (a: Float64Array, q: number) =>
      a[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;
    const r = (x: number) => Math.round(x * 100) / 100;
    return {
      ticks: this.nTick,
      tickP50: r(at(d, 0.5)),
      tickP99: r(at(d, 0.99)),
      tickMax: r(at(d, 1)),
      lateP99: r(at(l, 0.99)),
      lateMax: r(at(l, 1)),
      catchUps: this.catchUps,
      dropped: this.dropped,
      snapBytes: this.snapBytes,
      humans,
      bots,
    };
  }
}
