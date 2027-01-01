// The Jarl's fight on the shots page (Fly.raid): the snapshots a room would send of his acts one
// after another, played on the page's clock, so that the match's own path draws them: his model by his acts
// (src/client/jarl/), what flies and marks the floor by Decor.storm (src/client/boss/jarl/). The page's first
// fighter (Config.squad) is he, drawn INTERP_DELAY behind the last snapshot as a match draws him.
import { ACT, PHASE } from '../src/shared/boss/data';
import { INTERP_DELAY, TICK_HZ } from '../src/shared/constants/core';
import type { BossState, JarlState, PlayerState } from '../src/shared/types';
import type * as State from '../src/client/jarl/state';
import type * as Intro from '../src/client/boss/intro/intro';
import type * as Rules from '../src/shared/boss/jarl/data';
import { setBoss } from '../src/client/survival/look';
import type { Fly } from './shots-types';

// A tree from before him (a --ref) has none of these: its picture is the empty beach.
const [state] = Object.values(
  import.meta.glob<typeof State>('../src/client/jarl/state.ts', { eager: true }),
);
const [rules] = Object.values(
  import.meta.glob<typeof Rules>('../src/shared/boss/jarl/data.ts', { eager: true }),
);

const [intro] = Object.values(
  import.meta.glob<typeof Intro>('../src/client/boss/intro/intro.ts', { eager: true }),
);

type Raid = NonNullable<Fly['raid']>;

/** The act he is in at `t` s, its first tick's time and the seconds it lasts. */
const actAt = (r: Raid, t: number) => r.acts.filter(a => a[0] <= t).at(-1) ?? r.acts[0];

/** Where he is at `t` s: on his spot, on his way through the air, then where he landed. */
const placeAt = (r: Raid, t: number): [x: number, y: number, z: number, ground: boolean] => {
  let [x, z] = [r.him[0], r.him[2]];
  const y = r.him[1];
  let n = 0;
  for (const [from, act, long] of r.acts) {
    if (act !== ACT.LEAP || t < from) {
      continue;
    }
    const u = Math.min(1, (t - from) / long);
    const [tx, tz] = r.marks![n++];
    [x, z] = [x + (tx - x) * u, z + (tz - z) * u];
    if (u < 1) {
      return [x, y + rules.LEAP.up * 4 * u * (1 - u), z, false];
    }
  }
  return [x, y, z, true];
};

/** His own state at `t` s: the axe on its way, the mark of the leap told. */
const wordAt = (r: Raid, t: number, y: number, yaw: number): JarlState => {
  const { THROW } = rules;
  const j: JarlState = { back: false, fed: 0 };
  const [from, act] = actAt(r, t);
  if (act === ACT.BARE) {
    const run = Math.floor((t - from) * TICK_HZ + 1) * (THROW.pace / TICK_HZ);
    const out = r.out ?? THROW.range;
    const d = run < out ? run : Math.max(0, 2 * out - run);
    const [x, , z] = placeAt(r, t);
    const at = { x: x - Math.sin(yaw) * d, y: y + THROW.hand, z: z - Math.cos(yaw) * d };
    if (run < 2 * out) {
      j.axe = { ...at, yaw, back: run >= out };
    }
  }
  const leaps = r.acts.filter(a => a[1] === ACT.LEAP);
  leaps.forEach(([at, , long], n) => {
    const wind = r.acts.find(a => a[1] === ACT.LEAP_WIND && Math.abs(a[0] + a[2] - at) < 1e-6);
    if (wind && t >= wind[0] && t < at + long) {
      const [x, z] = r.marks![n];
      j.mark = { x, y, z, t: Math.round((at + long - t) * TICK_HZ) };
    }
  });
  for (const cut of r.cuts ?? []) {
    j.fed += t >= cut ? rules.FEED : 0;
  }
  return j;
};

/** Where his cinematic is seen from, `elapsed` s after the reset; none but with `film`. */
export const filmAt = (raid: Fly['raid'], elapsed: number) =>
  raid?.film ? intro?.viewAt(elapsed) : undefined;

/** The snapshot of the fight at `now` ms, `elapsed` s after the reset, as CtfScene.duel; none without `raid`. */
export const raidOf = (
  raid: Fly['raid'],
  squad: PlayerState[],
  now: number,
  elapsed: number,
): object | undefined => {
  if (!raid || !squad.length || !state || !rules) {
    return undefined;
  }
  const [him, ...reds] = squad;
  const yaw = (raid.yaw * Math.PI) / 180;
  // A snapshot each second tick, as the room sends them; one object for the frames that show it.
  const tick = 2 * Math.floor((now * TICK_HZ) / 2000);
  const at = Math.max(0, elapsed - (now / 1000 - tick / TICK_HZ));
  if (last?.tick !== (tick & 0xffff) || last.raid !== raid) {
    const [from, act, long] = actAt(raid, at);
    const left = Math.max(0, Math.round((from + long - at) * TICK_HZ));
    const [x, y, z, ground] = placeAt(raid, at);
    const cuts = (raid.cuts ?? []).filter(t => at >= t).length;
    const boss: BossState = {
      ...{ phase: raid.rage ? PHASE.RAGE : PHASE.HUNT, wave: 0, left: 0, hp: 200, act },
      ...{ t: 4 * Math.ceil(left / 4), foe: -1, strikes: [], stones: 0, bursts: [] },
      jarl: wordAt(raid, at, raid.him[1], yaw),
    };
    last = {
      ...{ raid, tick: tick & 0xffff, over: false, boss },
      players: [
        { ...him, x, y, z, yaw, ground },
        ...reds.map((p, i) => ({ ...p, hp: i ? p.hp : 8 - cuts })),
      ],
    };
    setBoss(him.id);
    state.tellJarl(him.id, boss);
  }
  const [x, y, z, ground] = placeAt(raid, Math.max(0, elapsed - INTERP_DELAY / 1000));
  Object.assign(him, { x, y, z, yaw, ground, wield: false, giant: true });
  return last;
};
let last:
  | { raid: Raid; tick: number; over: boolean; boss: BossState; players: PlayerState[] }
  | undefined;
