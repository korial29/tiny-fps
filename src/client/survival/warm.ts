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
import { fitOf, warmRider } from './crawler/rider';
import {
  WARM_AT as AT,
  WARM_AWAY,
  WARM_BLOW,
  WARM_FPS,
  WARM_HANDS,
  WARM_LIMP,
  WARM_RISE_HZ,
} from './data';
import { createHorde } from './horde';
import { offered } from './look';
import { talonsAt, twitching } from './rise/rise';

/** The crawler, the man and the zombie he becomes: ids no room gives. */
const [LEECH, MAN, RISER] = [-1, -2, -3];
const UP = AT.RISE + RISE + AT.UP;
const FRAMES = Math.ceil((UP + AT.BURST) * WARM_FPS);

/** The shares of a rise that close a hand as no share before did, its talons growing or grown. */
const grips = (): number[] => {
  const seen = new Set<string>();
  const n = RISE * WARM_RISE_HZ;
  return Array.from({ length: n }, (_, i) => i / n).filter(k => {
    const was = seen.size;
    for (const i of [0, 1]) {
      seen.add(`${i} ${Math.round(twitching(1, i, k) * 20)} ${talonsAt(k) < 1}`);
    }
    return seen.size > was;
  });
};

/**
 * One death of a `role`, a frame of it a call: true while there is more. Then the body's hands going
 * limp, a step of the curl (notch() in soldier/hands.ts) a call, and his zombie's through every step
 * its blow and its rise close them to, near and close: the few frames skip most, and each was built in
 * the frame that first showed it, 2 to 4 ms of the latch's and the rise's (2026-12-13). A woman's are
 * his grown smaller (hand() in body/glove.ts).
 */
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
  const closing: [id: number, hands: Partial<Runner>][] = [
    ...WARM_LIMP.map((c): [number, Partial<Runner>] => [MAN, { curls: [c, c] }]),
    ...WARM_BLOW.map((jab): [number, Partial<Runner>] => [RISER, { curls: [1, 1], jab }]),
    ...grips().map((rise): [number, Partial<Runner>] => [RISER, { curls: [1, 1], jab: 0, rise }]),
  ];
  const draw = (p: PlayerState, lod: number) =>
    arms.soldier(
      out,
      book.get(p.id)!,
      [1, 1, 1],
      lod,
      world.def.helmets,
      !!world.def.armor,
      pieces,
    );
  let n = 0;
  return () => {
    const shut = closing[n - FRAMES];
    if (shut) {
      const [id, hands] = shut;
      const p = { ...up, id, ...(id === MAN && { hp: 0, down: FRAMES }) };
      out.length = pieces.length = 0;
      arms.animate(book, [p], 1 / WARM_FPS, world, undefined, [], undefined, looks);
      Object.assign(book.get(id)!, hands);
      draw(p, 1);
      draw(p, 3);
      return ++n < FRAMES + closing.length;
    }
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
        const s = draw(p, away < CLOSE ? 3 : 0);
        horde.wears(p, s, book.get(p.id)!, pieces);
      }
    }
    horde.end(out, 1 / WARM_FPS);
    horde.solids(out);
    horde.ichor(out, eye);
    return ++n < FRAMES + closing.length;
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
    () => arms.keepHands(WARM_HANDS),
    () =>
      setKin([
        { id: LEECH, kind: KIND.CRAWLER },
        { id: RISER, kind: KIND.ZOMBIE, of: MAN },
      ]),
    ...[...new Set(offered(def).map(role => fitOf(role, !!def.helmets)))].map(
      fit => () => warmRider(fit),
    ),
    ...offered(def).map(role => rehearsal(world, role)),
    () => setKin([]),
  ];
};
