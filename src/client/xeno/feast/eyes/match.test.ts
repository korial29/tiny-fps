// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { IDLE } from '../../../../../test/teams';
import { TEAM_COLOR } from '../../../../shared/constants/core';
import { EXEC, GLORY_TICKS } from '../../../../shared/constants/health';
import { ROLE } from '../../../../shared/kit';
import { HIGHLINE } from '../../../../shared/map';
import { STILL, spawn } from '../../../../shared/physics';
import { encodeSnapshot } from '../../../../shared/protocol/encode';
import { TEAM } from '../../../../shared/types';
import type { SocketLike } from '../../../../shared/types';
import { build } from '../../../../shared/world';
import { glory } from '../../../glory/kit';
import { tinyFps } from '../../../index';
import { decor } from '../../../render';
import type * as Render from '../../../render';

type Drawn = Parameters<Render.Renderer['frame']>;

const seen = vi.hoisted(() => ({ last: undefined as unknown, vision: false }));
// A renderer that keeps what a frame is drawn from: no WebGL in jsdom.
vi.mock('../../../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
  createRenderer: () =>
    new Proxy({} as Record<string, unknown>, {
      get: (_, key) =>
        key === 'then'
          ? undefined
          : key === 'frame'
            ? (...args: unknown[]) => ((seen.last = args), true)
            : key === 'vision'
              ? (on: boolean) => void (seen.vision = on)
              : key === 'portrait' || key === 'face'
                ? () => true
                : () => undefined,
    }),
}));

describe('the xeno’s glory kill in a match', () => {
  beforeAll(async () => void (await decor(HIGHLINE)));

  it.each([
    ['its prey', ROLE.XENO, GLORY_TICKS, 0, true],
    ['the Jarl', ROLE.XENO, GLORY_TICKS, 0, true],
    ['the Jarl in the fists', ROLE.MARINE, EXEC.TICKS, EXEC.KILLER, true],
    ['the Jarl without the kills’ chunk', ROLE.MARINE, EXEC.TICKS, EXEC.KILLER, false],
  ] as const)(
    'is drawn from the killer’s head over %s, never from outside',
    (who, role, ticks, exec, loaded) => {
      const beast = role === ROLE.XENO;
      const giant = who !== 'its prey';
      const code = { ...glory };
      if (!loaded) {
        Object.keys(glory).forEach(k => delete glory[k as keyof typeof glory]);
      }
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
      document.exitPointerLock = () => {};
      vi.useFakeTimers({
        toFake: [
          'setTimeout',
          'clearTimeout',
          'requestAnimationFrame',
          'cancelAnimationFrame',
          'performance',
        ],
      });
      const sock = { binaryType: '', send: () => {}, close: () => {} } as unknown as SocketLike;
      const host = document.createElement('div');
      document.body.append(host);
      const game = tinyFps(host, { name: 'Ann', socket: sock });
      sock.onopen!();
      const players = [
        { id: 0, name: 'Ann', team: TEAM.RED, color: TEAM_COLOR[0], role },
        { id: 1, name: 'Bob', team: TEAM.BLUE, color: TEAM_COLOR[1], role: ROLE.MARINE },
      ];
      sock.onmessage!({ data: JSON.stringify({ t: 'roster', you: 0, players }) });
      const street = build(HIGHLINE);
      const at = spawn(0, street, 0, 0);
      let tick = 2;
      const snap = (lock: number) => {
        const two = [0, 1].map(id => ({
          ...at,
          ...STILL,
          ...{ id, ack: 0xffff, by: 0, lock, foe: 1 - id, yaw: id ? Math.PI : 0 },
          z: at.z - id,
          ...(lock && exec && { exec: id ? EXEC.VICTIM : exec }),
          ...(id && giant && { giant }),
          ammo: id || !beast ? 30 : -1,
        }));
        sock.onmessage!({ data: encodeSnapshot({ tick: (tick += 2), players: two, ...IDLE }) });
        vi.advanceTimersByTime(33);
      };
      for (let i = 0; i < 60; i++) {
        snap(0);
      }
      const before = seen.last as Drawn;
      expect(before[7]).toBeDefined();
      expect(before[11]).toBeUndefined();
      for (let e = 0; e < 60; e += 2) {
        snap(ticks - e);
      }
      const [eye, , pitch, , , , , body, , , , self] = seen.last as Drawn;
      // On him, looking at his face: not the kill camera, metres aside.
      expect(Math.hypot(eye[0] - at.x, eye[2] - at.z)).toBeLessThan(1.3);
      if (loaded) {
        expect(Math.abs(pitch)).toBeLessThan(0.9);
        expect(body).toBeDefined();
      }
      if (beast) {
        expect(self?.id).toBe(0);
        expect(seen.vision).toBe(true);
      }
      Object.assign(glory, code);
      game.destroy();
      host.remove();
      vi.useRealTimers();
      vi.restoreAllMocks();
    },
  );
});
