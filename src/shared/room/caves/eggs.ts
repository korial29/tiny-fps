// The wall of eggs across the nest's way out (CavesDef.wall, caves/wall.ts; the user, 2026-12-29), a weak spot each
// (weak/): what his shots, his blasts and his blows take from them, and the end of the nest's brood with the last. The
// host's alone: his page has them from the snapshot. Any weapon of any class hurts them, bare hands included.
import { CUTS } from '../../constants/blade';
import {
  DISK,
  DISK_HP,
  DISK_RETURN,
  HARPOON,
  NADE,
  NADE_HP,
  NADE_R,
  PLASMA_HP,
  RIFLE_HITS,
} from '../../constants/guns';
import { PUNCHES } from '../../constants/health';
import { swingOf } from '../../blade';
import { has, plus, walled } from '../../caves/state';
import { FLAK_HP } from '../../flak/constants';
import { flakOf } from '../../flak/shells';
import { BOMB_HP, ninjaKind } from '../../ninja/constants';
import { radiusOf } from '../../plasma';
import type { Flying } from '../../plasma';
import type { ServerText } from '../../protocol/text';
import { ROCKET_BLAST, ROCKET_HP } from '../../rocket/constants';
import { rocketOf } from '../../rocket/shells';
import type { Room } from '../../room';
import { gapTo, setWeak, shotAt, swingAt, whileOpen } from '../../weak';
import { BLOWS } from '../../weak/data';
import type { Player } from '../shared';
import { pierceHp } from '../wounds';
import { alive, broodOf } from './body';

type Vec3 = [number, number, number];

/** The least a bare hand takes: a jab is half a point on a body, and the wall is long to break without a weapon. */
const FIST = 1;

/** The egg `k` loses `hp`, struck by `man`; every page is told, with where, for what flies off it and the sound. */
const crack = (room: Room, man: Player, k: number, hp: number): void => {
  const { hurt } = room.ctf.caves!;
  const { blows, open, weak } = room.world.weak![k];
  if (open || hp <= 0) {
    return;
  }
  hurt[k] = Math.min(BLOWS.egg, (hurt[k] ?? 0) + hp);
  man.state.hits = (man.state.hits + 1) & 255;
  const n = Math.floor(hurt[k] + 1e-6);
  if (n === blows) {
    return;
  }
  const gone = n >= BLOWS.egg;
  setWeak(room.world, k, n, gone);
  const at = [0, 1, 2].map(a => (weak.min[a] + weak.max[a]) / 2) as Vec3;
  const text = JSON.stringify({
    t: 'weak',
    k,
    kind: weak.kind,
    at,
    ...(gone && { open: true as const }),
  } satisfies ServerText);
  room.players().forEach(p => p.conn.send(text));
};

/** The blow the player `p` has just struck with: on the egg it meets, the nearest. */
export const gash = (room: Room, p: Player): void => {
  if (p.bot || p.state.down || room.ctf.over || !room.world.weak) {
    return;
  }
  const k = swingAt(room.world, p.state, room.kit(p));
  if (k >= 0) {
    const { wield, blade, fists, cut } = p.state;
    const hp =
      wield || (blade && !fists)
        ? swingOf(p.state).hp * room.kit(p).blade
        : Math.max(FIST, PUNCHES[cut ?? 0]?.hp ?? 0);
    crack(room, p, k, hp);
  }
};

/** What a ball that is no blast takes from an egg: as from one of the brood (room/shots.ts). */
const worth = (room: Room, b: Flying, by: Player): number =>
  b.arc
    ? CUTS[b.arc].hp
    : b.power === 0
      ? 1 / RIFLE_HITS
      : b.power === HARPOON
        ? BLOWS.egg
        : b.power === DISK || b.power === DISK_RETURN
          ? DISK_HP
          : ninjaKind(b.power)
            ? pierceHp(b.power!, room.wounds)
            : flakOf(b)
              ? FLAK_HP
              : (b.hp ?? (b.power ?? 1) * PLASMA_HP * (room.kit(by).pistol || 1));

/** The discs already on their way back: one turns where it hits, without a burst. */
const turning = new WeakSet<Flying>();

/** After the tick's flights: the eggs his shots ended on, and those his blasts reach, less the further. */
export const pelt = (room: Room): void => {
  const w = room.world;
  if (!room.balls.length || !w.weak?.some(e => !e.open)) {
    return;
  }
  for (const b of room.balls) {
    const by = room.players().find(p => p.info.id === b.by);
    if (!by || by.bot || b.smoke) {
      continue;
    }
    for (const at of b.met ?? []) {
      crackAt(room, by, b, at);
    }
    b.met = undefined;
    const at: Vec3 = [b.x, b.y, b.z];
    if (b.power === NADE || rocketOf(b)) {
      if (b.burst) {
        const rocket = b.power !== NADE;
        const most = rocket ? ROCKET_HP : room.kit(by).ninja ? BOMB_HP : NADE_HP;
        const wide = rocket ? ROCKET_BLAST : NADE_R;
        // No egg shields another: the blast goes through the lot.
        const gaps = whileOpen(w, () => w.weak!.map((_, k) => gapTo(w, at, k)));
        gaps.forEach((d, k) => crack(room, by, k, Math.ceil(most * (1 - d / wide))));
      }
    } else if (b.burst || (b.power === DISK_RETURN && !turning.has(b))) {
      crackAt(room, by, b, at);
    }
    if (b.power === DISK_RETURN) {
      turning.add(b);
    }
  }
};

/** The ball `b` met something at `at`: the egg there, if it is one. */
const crackAt = (room: Room, by: Player, b: Flying, at: Vec3): void => {
  const k = shotAt(room.world, at, radiusOf(b));
  if (k >= 0) {
    crack(room, by, k, worth(room, b, by));
  }
};

/**
 * Once the wall is down, nothing of its part's brood is left: those up fall where they stand, nobody's kill, those who
 * were to rise lie on, and those yet to come never do, after a death of his either.
 */
export const quell = (room: Room): void => {
  const { state } = room.ctf.caves!;
  const { wall, ambushes } = state.def;
  if (!wall || walled(state) || state.part !== wall.part) {
    return;
  }
  ambushes.forEach((a, i) => {
    if (a.part <= wall.part && !has(state.done, i)) {
      state.done = plus(state.done, i);
    }
  });
  for (const p of broodOf(room).filter(alive)) {
    p.grave = undefined;
    if (!p.state.down) {
      room.harm(p, Infinity);
    }
  }
};
