// What each player of the roster is drawn in (Renderer.wear()). Behind the loading screen all of it
// is built at once. In a match under way a woman, a Hunter or a ninja who joins, or a player who
// takes their body or class, needed up to two seconds of builds in one task, which froze everyone's
// frame (2026-12-27): they are built here a slice a frame, and until then he keeps the look he had,
// a newcomer standing in the map's own man, already built. Drawing only: his hits, his weapons and
// his moves are the class's from the first tick.
import { ROLE } from '../../../shared/kit';
import type { World } from '../../../shared/world';
import { dreadOf } from '../../dread/state';
import { isDictator } from '../../dictator/state';
import { jarlOf } from '../../jarl/state';
import type { Look } from '../../soldier/types';
import { kazeOf } from '../../kaze/state';
import { arms } from '../../weapons/kit';
import { createRgb } from '../colour';
import { VISION } from '../programs';
import type { Programs } from '../programs';
import { outfit, ownSteps, through } from '../shots';
import type { Step } from '../shots';
import type { Session } from '../state';
import { later } from '../tasks';
import { filled, used } from '../store';
import { BUDGET, NOBODY, PLAIN_RANK, SENT } from './data';

/** The own player of the roster, and what to do once he can be drawn in his look (Body.wear()). */
export interface Own {
  id: number;
  worn: () => void;
}

/** A player as the roster wants him drawn; no `look`: his id's own. */
interface Want {
  id: number;
  build: number;
  look?: Look;
  /** His colour, CSS: none, nothing of his own is fitted. */
  color?: string;
}

/** A boss is drawn by his id, in pieces of his own, whatever his look: nobody stands in for him. */
const boss = (id: number) => isDictator(id) || !!jarlOf(id) || !!dreadOf(id) || !!kazeOf(id);

const keyOf = ({ id, build, look, color }: Want) =>
  `${id} ${build} ${color} ${look?.role} ${look?.rank} ${look?.tone} ${look?.hair} ${!!look?.gold}`;
/** What the own body wears of a look: its pieces do not depend on the skin or the hair. */
const ownKeyOf = ({ build, look, color }: Want) => `${build} ${color} ${look?.role} ${look?.rank}`;

export const createWardrobe = (S: Session, world: World, P: Programs) => {
  const { helmets = false, armor = false } = world.def;
  /** The map's own man, whom a newcomer stands in as. */
  const man = helmets ? ROLE.ASTRONAUT : ROLE.MARINE;
  const rgb = createRgb();
  /**
   * What is built: the bodies' skins (outfit()), the Hunter's pieces, each runner's own (fitting()), the
   * own body's. Every class is fitted (the user, 2026-12-18): no piece of anyone in the roster is
   * built in a match frame.
   */
  const bodies = new Set([0]);
  let hunter = false;
  const fitted = new Set<string>();
  const owned = new Set<string>();
  /** The roster's word, and what is drawn of it meanwhile. */
  let wants = new Map<number, Want>();
  const worn = new Map<number, Want>();
  let roster: [Session['builds'], Session['looks']] = [S.builds, S.looks];
  let own: Own | undefined;
  /** A frame of the match was drawn. */
  let started = false;
  let stopped = false;
  /** The builds left, and the one under way, with its key. */
  let todo: Want[] = [];
  /** Those built whose swap waits for them to be up again (held()). */
  let waiting: number[] = [];
  /** A picture asked for (posable()) before its pieces are built. */
  let wish: Want | undefined;
  let job: { key: string; g: Generator<undefined, void, undefined> } | undefined;
  let queued = false;
  /** How long the last piece took, ms. */
  let last = 0;

  const isOwn = (w: Want) => w.id === own?.id;
  /** The bodies' skins, and all that the class shares: built once for everyone. */
  const kindReady = ({ build, look }: Want) =>
    bodies.has(build) && (hunter || look?.role !== ROLE.HUNTER);
  /** A look the renderer's warm-up builds whole but for some half a millisecond of a colour: the map's man with no rank's plates, the xeno. */
  const plain = ({ build, look }: Want) =>
    !build &&
    ((look?.role ?? man) === man
      ? (look?.rank ?? PLAIN_RANK) === PLAIN_RANK
      : look?.role === ROLE.XENO);
  /** His own pieces are still to be built (fitting()). */
  const unfitted = (w: Want) => !!w.color && !!w.look && !fitted.has(keyOf(w));
  const ready = (w: Want) =>
    boss(w.id) ||
    ((plain(w) || (kindReady(w) && !unfitted(w))) && (!isOwn(w) || owned.has(ownKeyOf(w))));

  /** Every build `w` still needs, a slice at each step. */
  function* builds(w: Want, mine: boolean): Generator<undefined, void, undefined> {
    const { id, build, look, color } = w;
    const run = function* (steps: Step[]) {
      for (const step of steps) {
        while (step()) {
          yield;
        }
        yield;
      }
    };
    if (!bodies.has(build)) {
      yield* run(outfit(build));
      bodies.add(build);
    }
    if (look?.role === ROLE.HUNTER && !hunter) {
      yield* run(arms.hunterSteps());
      hunter = true;
      // Those already there, whom his kills will tear apart.
      for (const o of wants.values()) {
        yield* run(arms.tornSteps(o.build, o.look, helmets, armor));
      }
    }
    if (hunter) {
      yield* run(arms.tornSteps(build, look, helmets, armor));
    }
    if (look && color && unfitted(w)) {
      yield* run(arms.fitting(id, build, look, rgb(color), helmets, armor));
      fitted.add(keyOf(w));
    }
    if (mine && !owned.has(ownKeyOf(w))) {
      if (look?.role !== ROLE.XENO && look?.role !== ROLE.HUNTER) {
        yield* run(ownSteps(build, world.def));
      }
      yield* run(arms.ownFitting(world, build, look ?? {}, rgb(color ?? '#888')));
      owned.add(ownKeyOf(w));
    }
  }

  const standIn = (w: Want): Want => {
    const { id, build, look, color } = w;
    const rank = look?.rank === undefined ? {} : { rank: PLAIN_RANK };
    // Her haircuts are not his: the man of her id has his own.
    const hair = build ? undefined : look?.hair;
    return { id, build: 0, color, look: { role: man, tone: look?.tone, hair, ...rank } };
  };

  /** A runner down, locked or executed is not changed under the eyes of those who watch: his body falls as it was. */
  const held = (id: number) => {
    const p = S.runners.get(id)?.p;
    return !!p && !!(p.down || p.lock || p.exec);
  };

  /** Gives the renderer each look that is ready, and the others what they are drawn in until then. */
  const settle = (late: boolean) => {
    const [later, fits]: [Want[], Want[]] = [[], []];
    waiting = [];
    let whole = true;
    for (const id of worn.keys()) {
      if (!wants.has(id)) {
        worn.delete(id);
      }
    }
    for (const w of wants.values()) {
      const was = worn.get(w.id);
      if (!ready(w)) {
        later.push(w);
      } else if (unfitted(w)) {
        fits.push(w);
      }
      if (was === w) {
        continue;
      }
      if (ready(w)) {
        if (!late || !was || !held(w.id)) {
          worn.set(w.id, w);
          if (isOwn(w)) {
            own!.worn();
          }
          continue;
        }
        waiting.push(w.id);
      }
      whole = false;
      if (!was) {
        worn.set(w.id, standIn(w));
      }
    }
    // The own player first: he waits for his own hands. Those already drawn in their look last.
    todo = [...later.filter(isOwn), ...later.filter(w => !isOwn(w)), ...fits];
    if (whole) {
      [S.builds, S.looks] = roster;
      return;
    }
    const drawn = [...worn.values()];
    S.builds = new Map(drawn.map(w => [w.id, w.build]));
    S.looks = new Map(drawn.flatMap(w => (w.look ? [[w.id, w.look] as const] : [])));
  };

  /** The man who stands in (standIn()), built in each of the teams' `colors` while the match loads. */
  const standIns = (colors: ReadonlyMap<number, string> | undefined, ranked: boolean) => {
    const look = { role: man, ...(ranked && { rank: PLAIN_RANK }) };
    for (const color of new Set(colors?.values())) {
      const key = `stand-in ${color} ${ranked}`;
      if (!fitted.has(key)) {
        fitted.add(key);
        arms.fitting(NOBODY, 0, look, rgb(color), helmets, armor).forEach(through);
      }
    }
  };

  /** The next build: the picture the player waits for, else the roster's in its order. */
  const next = () => {
    if (wish && kindReady(wish) && fitted.has(keyOf(wish))) {
      wish = undefined;
    }
    const w = wish ?? todo[0];
    if (!w) {
      job = undefined;
      return undefined;
    }
    const mine = !wish && isOwn(w);
    const key = `${keyOf(w)} ${mine}`;
    // Another's build left half way: its pieces are kept, and it goes through them at once.
    if (job?.key !== key) {
      job = { key, g: builds(w, mine) };
    }
    return job;
  };

  const slice = () => {
    queued = false;
    const from = performance.now();
    const had = used + filled;
    let now = from;
    while (!stopped && now - from + last < BUDGET && used + filled - had < SENT) {
      const j = next();
      if (!j) {
        break;
      }
      const at = now;
      if (j.g.next().done) {
        job = undefined;
        settle(true);
      }
      now = performance.now();
      last = now - at;
    }
    // A long piece holds back those behind it for one frame, not for good.
    last = Math.min(last, BUDGET / 2);
  };

  return {
    /** The roster: each player's build, look and colour. With `mine` (a match), what a player who joins later needs is built a slice a frame; else at once. */
    wear(
      b: Session['builds'],
      l: Session['looks'],
      colors?: ReadonlyMap<number, string>,
      mine?: Own,
    ) {
      own = mine;
      roster = [b, l];
      const ids = new Set([...b.keys(), ...l.keys()]);
      const before = wants;
      wants = new Map(
        Array.from(ids, id => {
          const w = { id, build: b.get(id) ?? 0, look: l.get(id), color: colors?.get(id) };
          // The same player again keeps his place: what he is drawn in stays his.
          const was = before.get(id);
          return [id, was && keyOf(was) === keyOf(w) ? was : w];
        }),
      );
      const sees = [...l.values()].some(k => k.role === ROLE.XENO || k.role === ROLE.HUNTER);
      if (own && !wants.has(own.id)) {
        own.worn();
      }
      if (started && own) {
        const me = wants.get(own.id);
        // His own word is given again at each roster: his team's colour, his rank.
        if (me && worn.get(me.id) === me) {
          own.worn();
        }
        settle(false);
        if (sees) {
          P.primeLater(VISION);
        }
        return;
      }
      for (const w of wants.values()) {
        // The own body's are the caller's to build (render/shots.ts warmSteps()).
        for (const g = builds(w, false); !g.next().done;) {}
      }
      const me = own && wants.get(own.id);
      if (me) {
        owned.add(ownKeyOf(me));
        standIns(
          colors,
          [...l.values()].some(k => k.rank !== undefined),
        );
      }
      if (sees) {
        // The programs of their vision, linked now rather than on the frame it is switched on.
        P.prime(VISION);
      }
      settle(false);
    },
    /** A frame of the match (not a picture's): a slice of what is left to build comes after it. */
    frame() {
      started = true;
      if (stopped || S.lost) {
        return;
      }
      P.behind();
      if (waiting.length && !waiting.every(held)) {
        settle(true);
      }
      if (!queued && (todo.length || wish)) {
        queued = true;
        later(slice);
      }
    },
    /** Whether a picture of player `id` in this look builds nothing long: always but in a match, where its builds are then queued. */
    posable(id: number, build: number, color: string, look?: Look, face = false): boolean {
      if (!started || !own) {
        return true;
      }
      const w = { id, build, color, look: look ?? {} };
      // Of a face alone, another haircut or skin is no build.
      if (plain(w) || (kindReady(w) && (face || fitted.has(keyOf(w))))) {
        return true;
      }
      wish = w;
      return false;
    },
    stop() {
      stopped = true;
      todo = [];
      waiting = [];
      job = wish = undefined;
    },
  };
};
