// What survival's first crawler, first latch, first rise and first burst would build in their frame,
// built at load instead (play/entry.ts runs the steps behind the loading screen): the cry, then for
// each class of the map one death by a crawler drawn for nobody, from the leap to the zombie's end.
import { KITS, ROLE } from '../../shared/kit';
import { KIND, RISE } from '../../shared/survival/crawler/data';
import { GLORY_TICKS } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import type { World, WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import type { Draw } from '../render/store';
import type { Runner } from '../soldier/types';
import { CLOSE } from '../render/constants';
import { Verts } from '../verts';
import { arms } from '../weapons/kit';
import { crySamples } from './crawler/cry';
import { setKin } from './crawler/kin';
import { WARM_AT as AT, WARM_AWAY, WARM_FPS } from './data';
import { createHorde } from './horde';
import { offered } from './look';

/** The crawler, the man and the zombie he becomes: ids no room gives. */
const [LEECH, MAN, RISER] = [-1, -2, -3];
const UP = AT.RISE + RISE + AT.UP;
const FRAMES = Math.ceil((UP + AT.BURST) * WARM_FPS);

/** One death of a `role`, a frame of it a call: true while there is more. */
const rehearsal = (world: World, role: number) => {
  const horde = createHorde(world);
  const book = new Map<number, Runner>();
  const looks = new Map([
    [MAN, { role }],
    [RISER, { role }],
    [LEECH, { role: ROLE.XENO }],
  ]);
  const out = new Verts();
  const pieces: Draw[] = [];
  const up: PlayerState = {
    ...STILL,
    ...{ x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, ammo: 1, hp: KITS[role].hp },
  } as PlayerState;
  let n = 0;
  return () => {
    const away = WARM_AWAY[n % WARM_AWAY.length];
    const eye: Vec3 = [0, 1.6, -away];
    const t = n / WARM_FPS;
    const held = t >= AT.LATCH && t < AT.DEATH;
    const lock = Math.ceil((GLORY_TICKS * (AT.DEATH - t)) / (AT.DEATH - AT.LATCH));
    const dead = { hp: 0, down: FRAMES };
    const crowd: PlayerState[] = [
      { ...up, id: MAN, ...(held && { lock, foe: LEECH }), ...(t >= AT.DEATH && dead) },
      {
        ...up,
        id: LEECH,
        z: -0.5,
        yaw: Math.PI,
        ...(held && { lock, foe: MAN }),
        ...(t >= AT.LEAP && t < AT.LATCH && { mode: MODE.AIR, ground: false }),
        ...(t >= AT.DEATH && dead),
      },
    ];
    if (t >= AT.RISE) {
      const rise = Math.ceil(Math.max(0, AT.RISE + RISE - t) * TICK_HZ);
      crowd.push({ ...up, id: RISER, rise, ...(t >= UP && dead) });
    }
    out.length = pieces.length = 0;
    arms.animate(book, crowd, 1 / WARM_FPS, world, undefined, [], undefined, looks);
    horde.begin(crowd, undefined, eye);
    for (const p of crowd) {
      if (!horde.takes(out, p)) {
        const r = book.get(p.id)!;
        const s = arms.soldier(
          out,
          r,
          [1, 1, 1],
          away < CLOSE ? 3 : 0,
          world.def.helmets,
          !!world.def.armor,
          pieces,
        );
        horde.wears(out, p, s, r);
      }
    }
    horde.end(out, 1 / WARM_FPS);
    horde.solids(out);
    horde.ichor(out, eye);
    return ++n < FRAMES;
  };
};

/**
 * The steps that build it for the map `def`, one at a time, each again while it returns true. Before
 * the scene starts only: they write the room's kinds (kin.ts), which its first roster sets.
 */
export const warmBrood = (def: WorldDef): (() => boolean | void)[] => {
  // A floor is enough: what the bursts throw falls on it.
  const world = build({
    ...def,
    brushes: [{ min: [-9, -1, -9], max: [9, 0, 9], top: 0, side: 0 }],
  });
  return [
    () => void crySamples(),
    () =>
      setKin([
        { id: LEECH, kind: KIND.CRAWLER },
        { id: RISER, kind: KIND.ZOMBIE, of: MAN },
      ]),
    ...offered(def).map(role => rehearsal(world, role)),
    () => setKin([]),
  ];
};
