// A server's tactics room over a WebSocket (multiplayer lot 7, 2026-12-21; src/server/tactics.ts):
// commander against commander. The game plays through the socket as in any server room; this link
// sits between them, keeps the frames meant for the tactics page (MSG_TACTICS, the match's end) and
// reads the roster for our seat, the room's wait and the runners' teams. Our side is made of them
// (side.ts); our orders go as the host tab's do (tactics/hook.ts reads them for our seat). The room
// was met first (meet.ts): the map is the one it told, and our join says that we drew the same.
import { END_SCREEN } from '../../../src/shared/constants/core';
import { build } from '../../../src/shared/world';
import { MSG_TACTICS } from '../../../src/shared/protocol/constants';
import { decodeTactics } from '../../../src/shared/protocol/tactics';
import type { TacticsText } from '../../../src/shared/protocol/tactics';
import { parseText } from '../../../src/shared/protocol/text';
import type { ClientText, ServerText } from '../../../src/shared/protocol/text';
import { SHOP } from '../../../src/shared/tactics/force';
import { OTHER_WORLD } from '../../../src/shared/tactics/open';
import { createEnd, endOf } from '../../../src/shared/tactics/result';
import { stocked } from '../../../src/shared/tactics/vehicles/shop';
import type { SocketLike } from '../../../src/shared/types';
import type { Met } from './meet';
import { remoteSide } from './side';
import type { TacticsLink } from './types';

/** The link to the room met (meet.ts): the page plays the map they agreed on. */
export const socketLink = ({ ws, map, open: seed, print, played }: Met): TacticsLink => {
  const { def, buildings, site } = played;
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
  /** The room went before the game listened (open()). */
  let shut = false;
  ws.onmessage = null;
  ws.onclose = () => (shut = true);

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
        if (m.tactics?.open !== undefined && m.tactics.open !== seed) {
          // The room plays another map than the one it told: we play no further on ours.
          full = OTHER_WORLD;
          return;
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

  /** Our game's join with the print of the map we drew: the room takes no page that drew another. */
  const signed = (data: string | ArrayBuffer) => {
    const m = typeof data === 'string' ? parseText<ClientText>(data) : null;
    return m?.t === 'join' ? JSON.stringify({ ...m, world: print } satisfies ClientText) : data;
  };

  const socket: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: data => ws.send(signed(data)),
    close: () => ws.close(),
  };

  return {
    map,
    def,
    world,
    buildings,
    site,
    shop,
    // A server's room arms both sides alike.
    foe: shop.kinds,
    side: r.side,
    socket,
    send: (msg: TacticsText) => socket.send(JSON.stringify(msg)),
    orderTo: () => undefined,
    me: () => (you === undefined ? undefined : r.body(you)),
    look: r.look,
    open() {
      ws.onclose = () => socket.onclose?.();
      ws.onmessage = e => hear(e.data);
      // The game's join goes once it set its handlers, as the host's (host.ts).
      setTimeout(() => (shut ? socket.onclose : socket.onopen)?.());
    },
    seated: () => seat !== undefined,
    seat: () => {},
    held: () => held,
    asks: true,
    wait: () =>
      wait === undefined
        ? undefined
        : Math.max(0, Math.ceil(wait.s - (performance.now() - wait.at) / 1000)),
    full: () => full,
    onEnd: cb => end.on(cb),
    destroy() {
      clearTimeout(endTimer);
      ws.onmessage = ws.onclose = ws.onopen = null;
      ws.close();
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
