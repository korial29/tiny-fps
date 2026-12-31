// A conquest's moves: the player's turn, its fight, the enemy phase. Pure: every move returns a
// new Conquest, and the page saves it (store.ts).
import { generator, opener, routable } from '../../shared/gen/registry';
import { mapOf } from '../../shared/maps';
import { hash } from '../../shared/maths/hash';
import { FORT_MAP } from '../../shared/infiltration/data';
import { VIP_DOWNS } from '../../shared/vip/data';
import { ESCORT_TIME } from '../../shared/vip/data';
import { BOSS_DOWNS } from '../../shared/boss/data';
import { BOSSES } from '../../shared/boss/kinds';
import { ONLY_TIME } from '../../shared/assault/data';
import type { GameMode } from '../../shared/mode';
import type { Rules } from '../../shared/types';
import { won } from './outcome';
import {
  bossAt,
  BOTS,
  CAPITAL,
  capitalMode,
  CAPTURES,
  CHAMPION_RANKS,
  FACTIONS,
  FIELD,
  LOOK_STRIDE,
  LOOK_TRIES,
  FRAGS,
  MAIN,
  MATCH_TIME,
  NEIGHBOURS,
  NEUTRAL,
  OFFERS,
  POOLS,
  RANK_SPREAD,
  SKILLS,
  SURVIVE_WAVES,
  TERRITORIES,
  TIER_AT,
  ZONE_HOLD,
} from './data';
import { expand, event, give, held, modeFrom, stands } from './enemy';
import { nemesisRules } from './nemesis';
import { pick, sample } from './rand';
import { withStars } from './stars';
import type { Change, Conquest, Pending } from './types';

export { won };

const regionOf = (id: string): string => TERRITORIES.find(t => t.id == id)!.region;

/** The start: each faction owns its region's 3 territories, tranquility is neutral. */
const start = (): Record<string, number> => {
  const home = (region: string): number =>
    FACTIONS.find(f => regionOf(CAPITAL[f]) == region) ?? NEUTRAL;
  return Object.fromEntries(TERRITORIES.map(t => [t.id, home(t.region)]));
};

/**
 * The 2 or 3 territories next to the player's that he does not own. `avoid`, the territory of the
 * match just played, is left out unless nothing else is in reach: never two matches in a row on
 * the same map (the user, 2026-12-17).
 */
const offer = (c: Conquest, avoid?: string): string[] => {
  const near = new Set(held(c, c.role).flatMap(id => NEIGHBOURS[id]));
  const out = [...near].filter(id => c.owners[id] != c.role);
  const fresh = out.filter(id => id != avoid);
  return sample(c, fresh.length ? fresh : out, pick(c, OFFERS));
};

const nextTurn = (c: Conquest, avoid?: string) => {
  c.turn++;
  c.log.push([]);
  c.phase = 'pick';
  c.pending = undefined;
  c.offered = offer(c, avoid);
  c.forecast = event(c, avoid);
};

/** The conquest ends when the capital falls (over) or every territory is held (done). */
const settle = (c: Conquest): boolean => {
  if (c.owners[CAPITAL[c.role]] != c.role) {
    c.phase = 'over';
  } else if (held(c, c.role).length == TERRITORIES.length) {
    c.phase = 'done';
  } else {
    return false;
  }
  c.pending = undefined;
  c.forecast = undefined;
  c.offered = [];
  return true;
};

/**
 * A rival whose capital the player takes surrenders (the user, 2026-12-18: a faster conquest):
 * every territory it still holds goes to the player at once, and it is out of the conquest
 * (expand() skips a rival with no territory). Surrendered land is not "taken": no uprising there.
 */
const collapse = (c: Conquest, p: Pending) => {
  if (p.enemy === undefined || CAPITAL[p.enemy] != p.territory) {
    return;
  }
  for (const id of held(c, p.enemy)) {
    give(c, id, c.role, 'surrender');
  }
};

/** A new conquest: the start position, the first turn's targets. `seed` makes the game repeatable. */
export const begin = (
  role: number,
  skill: number,
  seed: number = (Math.random() * 4294967296) | 0,
): Conquest => {
  if (!FACTIONS.includes(role)) {
    throw new Error(`no conquest faction ${role}`);
  }
  if (!Number.isInteger(skill) || skill < 0 || skill >= SKILLS) {
    throw new Error(`no bot level ${skill}`);
  }
  seed |= 0;
  const c: Conquest = {
    role,
    skill,
    seed,
    rng: seed,
    turn: 0,
    phase: 'pick',
    offered: [],
    owners: start(),
    taken: {},
    streak: 0,
    log: [[]],
  };
  c.offered = offer(c);
  c.forecast = event(c);
  return c;
};

/** The conquest is lost: the capital fell. */
export const over = (c: Conquest): boolean => c.phase == 'over';

/** Every territory held: the dictator's palace opens. */
export const done = (c: Conquest): boolean => c.phase == 'done';

/** The faction holding a territory, or NEUTRAL. */
export const factionOf = (c: Conquest, id: string): number => c.owners[id] ?? NEUTRAL;

/** The targets to pick from this turn, none while a match is pending or when it is over. */
export const targets = (c: Conquest): string[] => (c.phase == 'pick' ? c.offered : []);

/** Picks a target: its attack is the pending match. An id not offered changes nothing. */
export const attack = (c: Conquest, id: string): Conquest => {
  if (!targets(c).includes(id)) {
    return c;
  }
  const enemy = c.owners[id];
  const next = structuredClone(c);
  const pending: Pending =
    enemy == NEUTRAL
      ? { territory: id, kind: 'attack', mode: modeFrom(next, POOLS.neutral, id) }
      : {
          territory: id,
          kind: 'attack',
          mode: CAPITAL[enemy] == id ? capitalMode(id) : modeFrom(next, POOLS.rival, id),
          enemy,
        };
  return { ...next, phase: 'fight', offered: [], pending };
};

/** The result of the pending match (`stars`: the mask it earned, stars.ts), then the enemy phase after an attack or the next turn after a defence. */
export const record = (c0: Conquest, win: boolean, stars = 0): Conquest => {
  const p = c0.pending;
  if (c0.phase != 'fight' || !p) {
    return c0;
  }
  const c = structuredClone(withStars(c0, p.territory, stars));
  const look = lookOf(c0, p);
  if (look !== undefined) {
    c.looks = { ...c.looks, [regionOf(p.territory)]: look };
  }
  c.pending = undefined;
  c.lastMode = p.mode;
  // Wins in a row: the next match's XP bonus (STREAK_XP). A defeat remembers the streak it ended.
  c.broke = win ? 0 : c.streak;
  c.streak = win ? c.streak + 1 : 0;
  if (p.kind == 'attack') {
    if (win) {
      give(c, p.territory, c.role, 'attack');
      c.taken[p.territory] = c.turn;
      collapse(c, p);
      if (settle(c)) {
        return c;
      }
    }
    expand(c);
    // The announced event strikes if it still stands; none then. A save without one draws it now.
    const forecast = c0.forecast
      ? stands(c, c0.forecast, p.territory)
        ? { ...c0.forecast }
        : undefined
      : event(c, p.territory);
    const ev = forecast && routedOr(c, forecast);
    c.forecast = undefined;
    if (ev) {
      c.phase = 'fight';
      c.pending = ev;
    } else {
      nextTurn(c);
    }
    return c;
  }
  if (!win) {
    give(
      c,
      p.territory,
      p.kind == 'counter' ? p.enemy! : NEUTRAL,
      p.kind == 'counter' ? 'defence' : p.kind,
    );
    if (settle(c)) {
      return c;
    }
  }
  nextTurn(c, p.territory);
  return c;
};

/** The changes of the turn the map should show: the one being played, or the one just finished. */
export const lastLog = (c: Conquest): Change[] =>
  (c.phase == 'pick' ? c.log[c.turn - 1] : c.log[c.turn]) ?? [];

/** The tier of the offensive's rival: 0 to TIER_AT.length - 1 by the territories the player holds. */
export const tierOf = (c: Conquest): number => {
  const n = held(c, c.role).length;
  return TIER_AT.reduce((t, at, i) => (n >= at ? i : t), 0);
};

/** The faction played against in the pending match (a rival's class), undefined for the others. */
export const enemyOf = (c: Conquest): number | undefined => c.pending?.enemy;

/** The seed a lesser territory's map starts from: drawn from the conquest's, the turn and the territory. */
const baseSeed = (c: Conquest, p: Pending): number =>
  Math.floor(
    hash(
      c.turn,
      TERRITORIES.findIndex(t => t.id == p.territory),
      c.seed,
    ) * 4294967296,
  );

/**
 * Whether the match plays a map drawn from a seed: a lesser territory's variant (gen/), and the
 * offensive's open map (gen/open/; the user, 2026-12-23), on a capital too. The landing has its own beach, whatever the land.
 */
const seeded = (p: Pending): boolean =>
  p.mode == 'offensive' || (p.mode != 'assault' && !infiltrated(p) && !MAIN.has(p.territory));

/**
 * Assassination is played as the night infiltration (the user, 2026-12-28): on the fort, the
 * territory's map unused; its seed draws the officer's post and the rounds, no map.
 */
export const infiltrated = (p: Pending): boolean => p.mode == 'assassination';

/** What draws that map; none until the generators' chunk is in. */
const drawerOf = (p: Pending) => (p.mode == 'offensive' ? opener() : generator());

/**
 * The seed of that map: the base seed, moved by LOOK_STRIDE until the map drawn
 * from it has not the look of the last one played in the region (the user, 2026-12-18). Each match
 * has its own seed and a reloaded page plays the same one. Without the generators' chunk loaded
 * (registry.ts) the base seed stands: the page loads it, then asks again.
 */
/** Looks already drawn, by kind of map, region and seed: a generated map is costly and its look never changes. */
const looks = new Map<string, string | undefined>();
/** Bounds the memo: a conquest plays a few dozen maps, a long session a few hundred. */
const LOOKS_KEPT = 512;

/** The look of the map `draw` makes for `region` from `seed`, memoised. */
const lookAt = (
  open: boolean,
  draw: NonNullable<ReturnType<typeof generator>>,
  region: string,
  seed: number,
): string | undefined => {
  const key = `${open ? 'open:' : ''}${region}:${seed}`;
  if (looks.has(key)) {
    return looks.get(key);
  }
  const look = draw(region, seed)?.look;
  if (looks.size >= LOOKS_KEPT) {
    looks.delete(looks.keys().next().value!);
  }
  looks.set(key, look);
  return look;
};

const seedOf = (c: Conquest, p: Pending): number => {
  const seed = baseSeed(c, p);
  const region = regionOf(p.territory);
  const last = c.looks?.[region];
  const draw = drawerOf(p);
  if (last === undefined || !draw) {
    return seed;
  }
  for (let k = 0; k < LOOK_TRIES; k++) {
    const at = (seed + k * LOOK_STRIDE) >>> 0;
    const look = lookAt(p.mode == 'offensive', draw, region, at);
    if (look === undefined || look != last) {
      return at;
    }
  }
  return seed;
};

/** The look of the generated map the pending match plays, when the chunk is in. */
const lookOf = (c: Conquest, p: Pending): string | undefined => {
  const draw = drawerOf(p);
  return !seeded(p) || !draw
    ? undefined
    : lookAt(p.mode == 'offensive', draw, regionOf(p.territory), seedOf(c, p));
};

/** RANK_SPREAD shuffled for this turn's match, the same again on a reloaded page. */
export const spreadOf = (c: Conquest): number[] =>
  RANK_SPREAD.map((o, i) => [o, hash(c.turn, i, c.seed)] as const)
    .sort((a, b) => a[1] - b[1])
    .map(([o]) => o);

/** An attack on a rival's capital: taking it, the rival surrenders. */
export const isCapital = (p: Pending): boolean =>
  p.kind == 'attack' && p.enemy !== undefined && CAPITAL[p.enemy] == p.territory;

/**
 * `p` with its mode settled for the map it plays: an uprising's escort needs a nav route between the
 * flag stands on the territory's map (the generated variant of its seed, else the hand-made one),
 * and plays deathmatch where there is none (data.ts POOLS). Called when the Pending is made, with
 * the state it will be played from, so a reloaded page replays the same match.
 */
const routedOr = (c: Conquest, p: Pending): Pending => {
  if (p.mode != 'escort') {
    return p;
  }
  const region = regionOf(p.territory);
  return routable(mapOf(region, p.mode, seeded(p) && generator() ? seedOf(c, p) : undefined))
    ? p
    : { ...p, mode: 'deathmatch' };
};

/** The score that wins a match, by mode (survival has waves instead). */
const LIMITS: Record<GameMode, number> = {
  ctf: CAPTURES,
  deathmatch: FRAGS,
  survival: 0,
  zone: ZONE_HOLD,
  // The infiltration's own rules set its score and clock (shared/room.ts).
  assassination: 0,
  escort: VIP_DOWNS,
  boss: BOSS_DOWNS,
  // The landing ends on its round, not on a score (assault/).
  assault: 0,
  // Tactics end on their points, and the conquest plays them as its offensive (offensive/).
  tactics: 0,
};

/** The clock of the modes whose own rules set one (the others play MATCH_TIME). */
const TIMES: Partial<Record<GameMode, number>> = {
  escort: ESCORT_TIME,
  // Each capital's boss sets his own (rulesOf()).
  boss: 0,
  assault: ONLY_TIME,
};

/** The capital's boss and his clock. */
const bossRules = (territory: string): Partial<Rules> => {
  const boss = bossAt(territory)!;
  return { boss, timeLimit: BOSSES[boss].time };
};

/** The room's rules for the pending match: the territory's region held, its mode, its bots, the level, the waves of a raid. */
export const rulesOf = (c: Conquest): Partial<Rules> | undefined => {
  const p = c.phase == 'fight' ? c.pending : undefined;
  // The offensive's room plays capture the flag (src/shared/tactics/match.ts): its map and its open map's seed
  // are the ones the tactics take (offensive/army.ts), the rest only tells the briefing.
  const mode: GameMode = p?.mode == 'offensive' ? 'ctf' : (p?.mode ?? 'ctf');
  return (
    p && {
      map: regionOf(p.territory),
      ...(seeded(p) ? { seed: seedOf(c, p) } : {}),
      ...(infiltrated(p)
        ? { map: FORT_MAP, seed: baseSeed(c, p), infiltration: true as const }
        : {}),
      lockMap: true,
      mode,
      bots: BOTS[mode],
      maxPlayers: FIELD,
      botSkill: c.skill,
      botRoles: botRolesOf(c, p),
      // The progression's rules, the officer's escort among them, in every conquest match: ranks, XP
      // and the rank's weapons are conquest's alone (the user, 2026-12-16).
      ranked: true,
      botRankSpread: spreadOf(c),
      // A rival's capital is guarded by its champion (room/champion.ts), or by its boss (capitalMode()).
      ...(isCapital(p) && mode != 'boss' ? { champion: CHAMPION_RANKS } : {}),
      // A counter-attack on Landfall's capital: the rival lands first, the player defends.
      ...(p.kind == 'counter' && p.mode == 'assault' ? { landFirst: 1 } : {}),
      // One round of 5 minutes, won or lost (the user, 2026-12-24); Battle and multiplayer keep two.
      ...(mode == 'assault' ? { landOnce: true as const } : {}),
      // The foe that downed him most comes back when his class can be among the bots (nemesis.ts).
      ...(infiltrated(p) ? {} : nemesisRules(c, botRolesOf(c, p)?.foes)),
      ...(mode == 'survival'
        ? { waves: SURVIVE_WAVES }
        : infiltrated(p)
          ? {}
          : {
              scoreLimit: LIMITS[mode],
              timeLimit: TIMES[mode] ?? MATCH_TIME,
            }),
      ...(mode == 'boss' ? bossRules(p.territory) : {}),
    }
  );
};

/**
 * The bots' classes for a match: the player's allies play his faction; a rival's bots its own;
 * mercenaries (a neutral territory) the two rivals' classes, rebels all three factions'. A raid's and
 * a boss fight's foes are their mode's own.
 */
const botRolesOf = (c: Conquest, p: Pending): Rules['botRoles'] => {
  const rivals = FACTIONS.filter(f => f != c.role);
  const foes = p.enemy !== undefined ? [p.enemy] : p.kind == 'uprising' ? [...FACTIONS] : rivals;
  return { mates: c.role, ...(p.mode == 'survival' || p.mode == 'boss' ? {} : { foes }) };
};
