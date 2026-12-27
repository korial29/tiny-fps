// For the tests: a glory kill out of the room itself, drawn tick by tick.
import { ROLE } from '../../../shared/kit';
import { ROOFTOPS } from '../../../shared/map';
import { Room } from '../../../shared/room';
import { KEY, MODE } from '../../../shared/types';
import type { Conn, Input, PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import type { solve } from '../../rig';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';

/** The two's skeletons as drawn on a tick of the kill. */
export interface Frame {
  killer: ReturnType<typeof solve>;
  prey: ReturnType<typeof solve>;
}

interface Player {
  info: { name: string; id: number };
  state: PlayerState;
  bank: number;
}

/**
 * A `role`'s glory kill of a marine (the ninja's with his katana): its first `ticks`, from E on. The
 * katana's is drawn as a boss's, who alone is still executed so: a man is run through (glory/skewer/).
 */
export const played = (role: number, ticks: number): Frame[] => {
  const room = new Room({}, ROOFTOPS);
  [role, ROLE.MARINE].forEach((r, i) => {
    const c: Conn = { send: () => true };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: `p${i}`, role: r }));
  });
  const inner = room as unknown as { players(): Player[]; apply(p: Player, i: Input): void };
  const [k, m] = [0, 1].map(i => inner.players().find(p => p.info.name == `p${i}`)!);
  const katana = role == ROLE.NINJA;
  Object.assign(k.state, { x: 20, y: 10, z: 51.2, yaw: 0, mode: MODE.GROUND, stun: 0 });
  Object.assign(m.state, { x: 20, y: 10, z: 49, yaw: Math.PI, mode: MODE.GROUND, stun: 0, hp: 1 });
  if (role != ROLE.XENO) {
    Object.assign(k.state, katana ? { blade: true } : { ammo: 20, mag: 10 });
  }
  const world = build(ROOFTOPS);
  const book = new Map<number, Runner>();
  const looks = new Map([
    [k.info.id, { role }],
    [m.info.id, { role: ROLE.MARINE }],
  ]);
  const held = katana ? KEY.BLADE : 0;
  return Array.from({ length: ticks + 1 }, (_, t) => {
    k.bank = m.bank = 999;
    const was = k.state.lock;
    inner.apply(k, { seq: t + 1, keys: held | (t ? 0 : KEY.USE), yaw: 0, pitch: 0 });
    if (t && (!was || k.state.lock || m.state.lock)) {
      inner.apply(m, { seq: t + 1, keys: 0, yaw: Math.PI, pitch: 0 });
    }
    const now = [k, m].map(p => ({ ...structuredClone(p.state), id: p.info.id }));
    now[1].shrine = katana;
    animate(book, now, 1 / 60, world, undefined, [], undefined, looks);
    const [killer, prey] = [k, m].map(p => {
      const r = book.get(p.info.id)!;
      return (r.s = stance(r).s);
    });
    return { killer, prey };
  });
};
