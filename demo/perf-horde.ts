// The perf page's survival room (perf.ts, ?mode=survival; scripts/perf/ --target crawler, zombie and
// the runners they are measured against): the wave is as many xenomorphs as the spot holds, all of the
// kind it asks for, and no bot fights, so that nothing but the held runners changes between two runs.
import type * as Crawlers from '../src/shared/survival/crawler/data';
import type * as Latch from '../src/shared/survival/crawler/latch';
import type * as Survival from '../src/client/survival/kit';
import { ROLE } from '../src/shared/kit';
import type { Room } from '../src/shared/room';
import type { Player } from '../src/shared/room/shared';
import { XENOS } from '../src/shared/survival';
import { had } from './had';
import { probe } from './perf-probe';

const { KIND, RISE_PHASES = [0, 0, 0] } = had(
  import.meta.glob<typeof Crawlers>('../src/shared/survival/crawler/data.ts', { eager: true }),
);
const { latch } = had(
  import.meta.glob<typeof Latch>('../src/shared/survival/crawler/latch.ts', { eager: true }),
);
const { loadBrood, broodReady } = had(
  import.meta.glob<typeof Survival>('../src/client/survival/kit.ts', { eager: true }),
);

/** The bots asked of the survival room: one ally beside the own player (room/bots.ts allies()), the latch's victim. */
export const HORDE_BOTS = 4;

/** A runner the page stands before the camera: `kind` a survival creature's (KIND's key). */
export interface Runner {
  role?: number;
  kind?: 'CRAWLER' | 'ZOMBIE';
  d: number;
  side: number;
  swing: number;
  /**
   * Facing the eye and attacking on and on (the user's report, 2026-12-18): `saber`, the katana, a cut
   * across from the left, then from the right, then down from above (Seraphfall's `hot` spot); `fire`,
   * the class's weapon in hand, FIRE held 20 ticks and let go 10 (a gun charges and fires, claws swipe).
   */
  attack?: 'saber' | 'fire';
}

const settle = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Survival's chunk in: the match that follows warms it up before it starts (play/entry.ts). */
export const loadHorde = async (): Promise<void> => {
  await loadBrood?.();
  if (!broodReady?.()) {
    throw new Error("survival's chunk is not in: the creatures would not be drawn");
  }
};

/** Takes the bot's mind: it presses nothing and looks where it is turned. */
const still = (p: Player) => {
  p.bot!.think = () => ({ seq: 0, keys: 0, yaw: p.state.yaw, pitch: 0 });
};

/** The room's wave made of `runners`, a xenomorph bot each: the bots in, with their kinds, in order. */
export const muster = (room: Room, runners: readonly Runner[]): Player[] => {
  const horde = () => room.players().filter(p => p.bot && p.info.team === XENOS);
  // A zombie never leaves its wave: plain ones first (room/bots.ts muster()).
  horde().forEach(p => delete p.info.kind);
  // No wave comes or goes by itself.
  room.lull = 1e9;
  room.horde = runners.length;
  room.fill();
  const crew = horde();
  crew.forEach((p, i) => {
    const kind = runners[i].kind;
    if (kind) {
      p.info.kind = KIND![kind];
    }
    // Its leap is the room's, not its mind's (survival/crawler/latch.ts).
    p.leap = undefined;
    p.cool = Infinity;
  });
  room
    .players()
    .filter(p => p.bot)
    .forEach(still);
  return crew;
};

/** What the events need of the page. */
export interface Stage {
  room: Room;
  /** Stands the wave's `runners` before the camera. */
  arrange(runners: Runner[]): Player[];
  /** Holds the player `id` there too. */
  stand(id: number, r: Runner): void;
  /** Leaves the player `id` to the room. */
  release(id: number): void;
}

/**
 * The creatures' one-off events, in one recording: a crawler shot (`burst`), another latching onto the
 * ally's face (`latch`), then, at the end of that death, the zombie's `rise` from his body and its
 * talons' growth (`talons`, the second phase). The others are drawn some 100 ms in the past, so each is
 * a stretch of time after the mark, not the frame of it.
 */
export const hordeEvents = async ({ room, arrange, stand, release }: Stage): Promise<void> => {
  const crawler = { role: ROLE.XENO, kind: 'CRAWLER', swing: 0 } as const;
  const [shot, leech] = arrange([
    { ...crawler, d: 3, side: -1 },
    { ...crawler, d: 2.5, side: 0.6 },
  ]);
  const ally = room.players().find(p => p.bot && p.info.team !== XENOS)!;
  stand(ally.info.id, { d: 3, side: 0.6, swing: 0 });
  const me = room.players().find(p => !p.bot);
  await settle(1500);
  release(shot.info.id);
  probe.mark('burst', 600);
  room.harm(shot, Infinity, me);
  await settle(1500);
  release(leech.info.id);
  release(ally.info.id);
  probe.mark('latch', 400);
  latch!(room, leech, ally);
  // The kill, the body, then its rise: the room's own (duel.ts, survival/crawler/zombie.ts).
  const end = performance.now() + 15_000;
  while (!leech.state.rise) {
    if (performance.now() > end) {
      throw new Error('no zombie rose from the latch');
    }
    await settle(4);
  }
  // Its new mind, taken too.
  still(leech);
  const [lies, grows, stands] = RISE_PHASES.map(s => s * 1000);
  probe.mark('rise', lies + grows + stands + 200);
  await settle(lies);
  probe.mark('talons', grows + 200);
  await settle(grows + stands + 500);
};
