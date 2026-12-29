// The match in the page's own tab (multiplayer lot 5's host socket, moved out of mount.ts in lot 7,
// 2026-12-21): the room and its tactics layer run here, the game's inputs and our tactics messages
// go to the room as a remote page's do, and the room's frames come back in a microtask. Our team's
// MSG_TACTICS frame stops here (the layer itself is our side), kept for the checks.
import { SQUAD_TYPES } from '../../../src/shared/tactics/data';
import { createMatch } from '../../../src/shared/tactics/match';
import type { TacticsOptions } from '../../../src/shared/tactics/match';
import { typesOf } from '../../../src/shared/tactics/squads';
import { vehiclesOf } from '../../../src/shared/tactics/view';
import type { Conn, SocketLike } from '../../../src/shared/types';
import { MSG_TACTICS } from '../../../src/shared/protocol/constants';
import { decodeTactics } from '../../../src/shared/protocol/tactics';
import type { TacticsFrame, TacticsText } from '../../../src/shared/protocol/tactics';
import type { Side, TacticsLink } from './types';

export const hostLink = (opts: TacticsOptions = {}): TacticsLink => {
  const m = createMatch(opts);
  const { room, tactics } = m;
  let frame: TacticsFrame | undefined;
  const deliver = (data: string | ArrayBuffer) => {
    if (typeof data !== 'string' && new Uint8Array(data)[0] === MSG_TACTICS) {
      frame = decodeTactics(data) ?? frame;
      return;
    }
    socket.onmessage?.({ data });
  };
  const conn: Conn = { send: data => queueMicrotask(() => deliver(data)) };
  const socket: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: data => room.receive(conn, data),
    close: () => room.stop(),
  };
  /** The layer, with each side's fighters in its squads (the score bar's). */
  const side: Side = {
    ...tactics,
    types: () => typesOf(tactics.squads()),
    vehicles: () => vehiclesOf(tactics, tactics.team()),
    loading: () => tactics.vehicleLoading(tactics.team()),
    strength: () =>
      [0, 1].map(t =>
        tactics
          .squads()
          .filter(s => s.team === t)
          .reduce((n, s) => n + s.ids.length, 0),
      ),
  };
  return {
    map: m.map,
    def: m.def,
    ...(opts.mapSeed === undefined ? {} : { mapSeed: opts.mapSeed }),
    world: room.world,
    buildings: m.buildings,
    site: m.site,
    shop: m.player,
    foe: opts.enemy?.kinds ?? SQUAD_TYPES,
    side,
    socket,
    send: (msg: TacticsText) => socket.send(JSON.stringify(msg)),
    orderTo: id => room.orders.get(id)?.to,
    me: () => m.human()?.state,
    look: () => {},
    open() {
      room.connect(conn);
      m.start();
      // The game's join goes once it set its handlers (tinyFps() runs before this tick).
      setTimeout(() => socket.onopen?.());
    },
    seated: () => !!m.human(),
    seat() {
      // Held till our page says it is ready, at once.
      m.seat();
      tactics.setup(m.human()!.info.id);
    },
    held: () => m.held(),
    asks: false,
    wait: () => undefined,
    full: () => undefined,
    onEnd: cb => m.on('end', cb),
    destroy: () => m.destroy(),
    debug: {
      /** The tactics layer, the room, and our team's last MSG_TACTICS frame from the room. */
      layer: tactics,
      room,
      frame: () => frame,
      players: () => room.players().length,
    },
  };
};
