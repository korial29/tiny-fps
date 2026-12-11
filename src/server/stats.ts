import { monitorEventLoopDelay } from 'node:perf_hooks';
import type { RoomStats } from '../shared/room/tickstats';
import type { RoomEntry } from './list';

/** The process as `GET /stats` reports it. Delays are in milliseconds. */
export interface ProcessStats {
  uptime: number;
  loopP50: number;
  loopP99: number;
  loopMax: number;
  /** CPU share (user + system) since the previous reading, 1 = one full core. */
  cpu: number;
  rss: number;
}

export interface ServerStats {
  process: ProcessStats;
  rooms: ({ id: string } & RoomStats)[];
}

/** The histogram's timer period; monitorEventLoopDelay reports its delay on top of it. */
const RESOLUTION = 10;

const ms = (ns: number): number => Math.max(0, Math.round(ns / 1e4) / 100 - RESOLUTION);

/** Event-loop delay and CPU share of this process; each read() covers the time since the last one. */
export const processMeter = (): { read: () => ProcessStats; stop: () => void } => {
  const delay = monitorEventLoopDelay({ resolution: RESOLUTION });
  delay.enable();
  let usage = process.cpuUsage();
  let at = performance.now();
  return {
    read: () => {
      const now = performance.now();
      const used = process.cpuUsage(usage);
      const cpu = (used.user + used.system) / 1000 / Math.max(1, now - at);
      usage = process.cpuUsage();
      at = now;
      const out = {
        uptime: Math.round(process.uptime()),
        loopP50: ms(delay.percentile(50)),
        loopP99: ms(delay.percentile(99)),
        loopMax: ms(delay.max),
        cpu: Math.round(cpu * 1000) / 1000,
        rss: process.memoryUsage.rss(),
      };
      delay.reset();
      return out;
    },
    stop: () => delay.disable(),
  };
};

/** The stats of every room that has someone in it, and of the process. */
export const serverStats = (
  rooms: ReadonlyMap<string, RoomEntry>,
  meter: { read: () => ProcessStats },
): ServerStats => ({
  process: meter.read(),
  rooms: [...rooms].map(([id, { room }]) => ({ id, ...room.stats() })),
});

/** One compact log line per room, then the process: what Render's log shows without the endpoint. */
export const statsLines = (s: ServerStats): string[] =>
  s.rooms
    .map(
      r =>
        `[stats] ${r.id} h${r.humans}+b${r.bots} tick p50 ${r.tickP50} p99 ${r.tickP99} max ${r.tickMax} ms, late p99 ${r.lateP99} max ${r.lateMax} ms, catchups ${r.catchUps}, dropped ${r.dropped}, snap ${r.snapBytes} B`,
    )
    .concat(
      s.rooms.length
        ? `[stats] process loop p50 ${s.process.loopP50} p99 ${s.process.loopP99} max ${s.process.loopMax} ms, cpu ${Math.round(s.process.cpu * 100)}%, rss ${Math.round(s.process.rss / 1048576)} MB`
        : [],
    );
