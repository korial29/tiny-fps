import { expect, it, vi } from 'vitest';
import { ATTACK } from '../../shared/halberd';
import type * as Kits from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import { decodeSnapshot } from '../../shared/protocol/decode';
import { encodeInput } from '../../shared/protocol/input';
import { Room } from '../../shared/room';
import { KEY } from '../../shared/types';
import type { Conn } from '../../shared/types';
import { createPredictor } from './predict';
import { STEP, world } from '../../../test/predict';

const chief = vi.hoisted((): { flow?: number } => ({}));
// Every kit a guard's: nobody plays one, but the rules must run the same on both sides.
vi.mock('../../shared/kit', async original => {
  const kit = await original<typeof Kits>();
  const own = { katana: true, halberd: true, racks: false } as const;
  // Their chief's too (Kit.flow), in the second.
  return {
    ...kit,
    kitOf: (...a: Parameters<typeof kit.kitOf>) => ({ ...kit.kitOf(...a), ...own, ...chief }),
  };
});

const { BACK, BLADE, FIRE, FORWARD, LEFT, RIGHT } = KEY;

it.each([
  ['', undefined, 75],
  [', the chief chaining them', 12, 50],
] as const)(
  "agrees exactly with the room through the halberd's thrusts and swings, the look turning all along%s",
  (_, flow, every) => {
    chief.flow = flow;
    const room = new Room({}, ROOFTOPS);
    const conn: Conn & { bins: ArrayBuffer[] } = {
      bins: [],
      send: d => typeof d !== 'string' && conn.bins.push(d),
    };
    room.connect(conn);
    room.receive(conn, JSON.stringify({ t: 'join', name: 'me' }));
    const me = room['peers'].get(conn)!.state;
    Object.assign(me, { x: 10, y: 10, z: 72, vx: 0, vy: 0, vz: 0, blade: true, wield: true });
    room.tick();
    const pred = createPredictor(world);
    pred.you(0, 0);
    let fed = 0;
    const feed = (k: number) => {
      for (; fed < conn.bins.length; fed++) {
        pred.snapshot(decodeSnapshot(conn.bins[fed])!, k * STEP);
      }
    };
    feed(0);
    const attacks = new Set<number>();
    let [checked, set] = [0, 0];
    let [was, cut] = [0, 0];
    for (let k = 1; k <= 300; k++) {
      // A thrust, then a swing, on the move all along (not off the roof).
      const side = k % (2 * every) < every || k % every > 15 ? 0 : k < 150 ? RIGHT : LEFT;
      const keys = BLADE | (k % 60 < 30 ? FORWARD : BACK) | side | (k % every === 5 ? FIRE : 0);
      const yaw = 0.4 * Math.sin(k / 9);
      const input = pred.step({ keys, yaw, pitch: 0.2 * Math.sin(k / 7) }, k * STEP);
      room.receive(conn, encodeInput(input));
      room.tick();
      const guess = pred.me(1);
      const host = decodeSnapshot(conn.bins.at(-1)!)!.players.find(p => p.id === 0);
      if (guess && host?.ack === input.seq) {
        checked++;
        expect(host.y).toBe(10);
        // Cut short: a new attack before the last one had run out.
        cut += +(was > 1 && (host.swing ?? 0) > was);
        was = host.swing ?? 0;
        if (host.swing) {
          attacks.add(host.cut!);
          set += +(Math.abs(host.yaw - ((input.yaw + 2 * Math.PI) % (2 * Math.PI))) > 1e-3);
        }
        for (const f of ['x', 'z', 'vx', 'vz', 'swing', 'cut'] as const) {
          expect(guess[f] ?? 0, `${f} at step ${k}`).toBe(host[f] ?? 0);
        }
      }
      feed(k);
    }
    expect(checked).toBeGreaterThan(60);
    expect(attacks).toEqual(new Set([ATTACK.THRUST, ATTACK.SWING]));
    // The aim of its thrusts was set in some of them.
    expect(set).toBeGreaterThan(3);
    expect(cut > 2).toBe(!!flow);
  },
);
