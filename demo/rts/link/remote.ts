// A server's tactics room over a WebSocket (multiplayer lot 7, 2026-12-21; src/server/tactics.ts):
// commander against commander. The game plays through the socket as in any server room; this link
// sits between them, keeps the frames meant for the tactics page (MSG_TACTICS, the match's end) and
// reads the roster for our seat, the room's wait and the runners' teams. Our side is made of them
// (side.ts); our orders go as the host tab's do (tactics/hook.ts reads them for our seat).
import { END_SCREEN } from '../../../src/shared/constants/core';
import { build } from '../../../src/shared/world';
import { mapKey } from '../../../src/shared/maps';
import { MSG_TACTICS } from '../../../src/shared/protocol/constants';
import { decodeTactics } from '../../../src/shared/protocol/tactics';
import type { TacticsText } from '../../../src/shared/protocol/tactics';
import { parseText } from '../../../src/shared/protocol/text';
import type { ServerText } from '../../../src/shared/protocol/text';
import { SHOP } from '../../../src/shared/tactics/force';
import { tacticsDef } from '../../../src/shared/tactics/match';
import { createEnd, endOf } from '../../../src/shared/tactics/result';
import { stocked } from '../../../src/shared/tactics/vehicles/shop';
import type { SocketLike } from '../../../src/shared/types';
import { remoteSide } from './side';
import type { TacticsLink } from './types';

export interface RemoteOptions {
  /** The room's address (rooms.ts createUrl() or joinUrl()). */
  url: string;
  /** The room's map, as the server's list or the creator's choice tells it. */
  map: string;
  /** The seed of its generated variant, when it plays one. */
  mapSeed?: number;
  /** Opens the socket: a WebSocket by default (a stand-in in the tests). */
  connect?: (url: string) => SocketLike;
}

const webSocket = (url: string): SocketLike => {
  const ws = new WebSocket(url);
  ws.binaryType = 'arraybuffer';
  return ws as unknown as SocketLike;
};

export const socketLink = (o: RemoteOptions): TacticsLink => {
  const map = mapKey(o.map);
  const { def, buildings, site } = tacticsDef(map, o.mapSeed);
  const world = build(def);
  // The jeeps are for sale on a map with motor pools, as the server's room sells them.
  const shop = stocked(SHOP, def);
  let you: number | undefined;
  let seat: number | undefined;
  let held = true;
  /** The wait the roster told, and when (performance.now()). */
  let wait: { s: number; at: number } | undefined;
  let full: string | undefined;
  const teams = new Map<number, number>();
  const r = remoteSide({
    map,
    world,
    shop,
    team: () => seat ?? 0,
    hero: () => (seat === undefined ? undefined : you),
    teamOf: id => teams.get(id),
  });
  const end = createEnd();
  let endTimer: ReturnType<typeof setTimeout> | undefined;
  let ws: SocketLike | undefined;

  /** What the room says to us: the tactics page's own, then everything on to the game. */
  const hear = (data: string | ArrayBuffer) => {
    if (typeof data !== 'string') {
      if (new Uint8Array(data)[0] === MSG_TACTICS) {
        const f = decodeTactics(data);
        if (f && seat !== undefined) {
          r.frame(f);
        }
        return;
      }
    } else {
      const m = parseText<ServerText>(data);
      if (m?.t === 'tactics') {
        if (seat !== undefined) {
          r.end(m.end);
          end.fire(endOf(m.end, seat, r.heroDowns()));
          clearTimeout(endTimer);
          endTimer = setTimeout(() => r.end(undefined), END_SCREEN * 1000);
        }
        return;
      }
      if (m?.t === 'roster') {
        you = m.you;
        teams.clear();
        for (const p of m.players) {
          teams.set(p.id, p.team);
        }
        seat = m.tactics?.seat;
        held = !!m.tactics?.held;
        wait =
          m.tactics?.wait === undefined ? undefined : { s: m.tactics.wait, at: performance.now() };
      } else if (m?.t === 'full') {
        full = m.why ?? 'The room is full';
      }
    }
    socket.onmessage?.({ data });
  };

  const socket: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: data => ws?.send(data),
    close: () => ws?.close(),
  };

  return {
    map,
    def,
    ...(o.mapSeed === undefined ? {} : { mapSeed: o.mapSeed }),
    world,
    buildings,
    site,
    shop,
    side: r.side,
    socket,
    send: (msg: TacticsText) => socket.send(JSON.stringify(msg)),
    orderTo: () => undefined,
    me: () => (you === undefined ? undefined : r.body(you)),
    look: r.look,
    open() {
      ws = (o.connect ?? webSocket)(o.url);
      ws.onopen = () => socket.onopen?.();
      ws.onclose = () => socket.onclose?.();
      ws.onmessage = e => hear(e.data);
    },
    seated: () => seat !== undefined,
    seat: () => {},
    held: () => held,
    wait: () =>
      wait === undefined
        ? undefined
        : Math.max(0, Math.ceil(wait.s - (performance.now() - wait.at) / 1000)),
    full: () => full,
    onEnd: cb => end.on(cb),
    destroy() {
      clearTimeout(endTimer);
      if (ws) {
        ws.onmessage = ws.onclose = ws.onopen = null;
        ws.close();
      }
    },
    debug: {
      /** Our seat, the room's hold and our team's last frame, for the checks. */
      seat: () => seat,
      held: () => held,
      frame: () => r.side,
      players: () => teams.size,
    },
  };
};
