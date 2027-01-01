// The page's boards (moved out of main.ts, 2026-12-20): the sidebar, the score bar and the
// end screen, drawn afresh by show() (four times a second, and at each change of view), and the
// readout of the view and of the last frame's draws (perf-probe.ts), once a second.
import { newRec, probe } from '../perf-probe';
import { endScreen, scoreBar } from './board';
import { pitchOf } from './camera';
import type { Rts } from './camera';
import type { createControl } from './control/control';
import { TEAM_COLOR } from '../../src/shared/constants/core';
import { bountyOf } from '../../src/shared/tactics/bounty';
import { WIN_HOLD } from '../../src/shared/tactics/data';
import type { Shop } from '../../src/shared/tactics/force';
import { holds } from '../../src/shared/tactics/reinforce';
import { recruitCost } from '../../src/shared/tactics/recruit';
import type { Side } from './link/types';
import type { Page } from './page';
import { createPortraits } from './portraits';
import { createSidebar } from './sidebar';
import { jeepPrice } from './vehicles/garage';
import type { CarArt } from './vehicles/pictures';
import { JEEP } from '../../src/shared/tactics/vehicles/data';

export const createPanels = (o: {
  page: Page;
  side: Side;
  /** What our side buys in: its squads' kinds, and the vehicles on a map with motor pools. */
  shop: Shop;
  control: ReturnType<typeof createControl>;
  /** Whether the tactics view is on, and whether our seat or our word is still awaited (mount.ts). */
  on: () => boolean;
  waiting: () => boolean;
  /** The vehicles' pictures (vehicles/pictures.ts). */
  cars?: CarArt;
  /** What the end screen says follows it (board.ts endScreen()). */
  next?: string;
}) => {
  const tactics = o.side;
  const { kinds, vehicles: forSale } = o.shop;
  const sidebar = createSidebar(
    { ...o.page.side, strip: o.page.strip, bar: o.page.bar },
    createPortraits(),
    o.cars,
  );
  /** When the end screen came up (performance.now()), for its countdown. */
  let endSince = 0;
  const what = { move: 'move', attack: 'attack', hold: 'hold', follow: 'follow' } as const;
  /** Our vehicles' portraits, and the jeep's price now. */
  const motor = (team: number) => {
    const chosen = new Set(o.control.vehicles().map(v => v.slot));
    const all = tactics.vehicles();
    return {
      loading: tactics.loading(),
      price: jeepPrice(all, team, o.shop, holds(tactics.points(), team, 'generator')),
      cost: forSale![JEEP].cost,
      rides: all
        .filter(v => v.team === team)
        .map(v => ({
          slot: v.slot,
          kind: v.kind,
          state: v.state,
          hp: v.hp,
          left: v.left,
          doing: v.order ?? 'hold',
          selected: chosen.has(v.slot),
        })),
    };
  };
  return () => {
    const team = tactics.team();
    const sel = o.control.selected();
    const result = tactics.result();
    if (!result) {
      endSince = 0;
    } else if (!endSince) {
      endSince = performance.now();
    }
    // The consoles' edges in our side's colour (skin.ts).
    o.page.root.style.setProperty('--team', TEAM_COLOR[team]);
    const squads = tactics.squads().filter(s => s.team === team);
    const trainings = tactics.trainings();
    const cheaper = holds(tactics.points(), team, 'generator');
    const taken = squads.length + trainings.length;
    sidebar(
      // With nobody of ours up too: he still buys (the user, 2026-12-24).
      o.on() && !result && !o.waiting()
        ? {
            bank: tactics.bank()[team],
            income: tactics.income(team),
            bounty: bountyOf(tactics.held(), team),
            kinds: kinds.map((k, t) => ({
              ...k,
              // The generator's cut off, on the card as in the room (training.ts).
              cost: recruitCost(0, t, kinds, cheaper),
              price: recruitCost(taken, t, kinds, cheaper),
              training: trainings.find(j => j.kind === t),
            })),
            squads: squads.map(s => ({
              n: s.n,
              type: s.type,
              name: tactics.kindOf(s).name,
              role: s.role,
              up: tactics.up(s),
              of: s.ids.length,
              doing:
                s.command.kind === 'hold'
                  ? (s.command.why ?? 'hold')
                  : s.command.kind === 'move' && s.command.why === 'retreat'
                    ? 'retreat'
                    : what[s.command.kind],
              formation: s.formation,
              aggressive: s.aggressive,
              selected: sel.includes(s),
              coming: tactics.drops().find(d => d.team === team && d.n === s.n)?.left,
              high: tactics.high(s),
            })),
            selected: sel,
            patrolling: o.control.patrolling(),
            ...(forSale ? { motor: motor(team) } : {}),
          }
        : undefined,
    );
    scoreBar(
      o.page.score,
      !result && !o.waiting()
        ? {
            owners: tactics.points().map(p => p.owner),
            held: tactics.held(),
            goal: WIN_HOLD,
            up: tactics.sides(),
            of: tactics.strength(),
            bank: tactics.bank(),
            income: [0, 1].map(t => tactics.income(t)),
          }
        : undefined,
    );
    endScreen(o.page.end, result, team, endSince, tactics.held(), o.next);
  };
};

/**
 * The readout: the view, and the draws and vertices of the last frame drawn. perf-probe.ts opens a
 * GPU timer query for each frame it records: headless Chrome never resolves them, and a page
 * recording every frame died after 25 s. So it records 8 frames a second only. Call each second.
 */
export const createReadout = (info: HTMLElement, map: string, cam: Rts, on: () => boolean) => {
  let rec = newRec();
  let last8 = { draws: 0, verts: 0, cpu: 0 };
  let stop: ReturnType<typeof setTimeout> | undefined;
  return {
    tick() {
      const n = rec.draws.length;
      if (n) {
        const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
        last8 = { draws: rec.draws[n - 1], verts: rec.verts[n - 1], cpu: avg(rec.cpu) };
      }
      rec = newRec();
      probe.rec = rec;
      stop = setTimeout(() => (probe.rec = undefined), 130);
      const { draws, verts, cpu } = last8;
      const stats = `${draws} draws · ${(verts / 1000).toFixed(0)}k verts · ${cpu.toFixed(1)} ms js`;
      info.textContent = on()
        ? `${map} · tactics · ${cam.h.toFixed(0)} m up · pitch ${((pitchOf(cam) * 180) / Math.PI).toFixed(0)}° · ${stats} · Tab: hero`
        : `${map} · hero · ${stats} · Tab: tactics`;
    },
    stats: () => last8,
    /** Stops recording. */
    stop() {
      clearTimeout(stop);
      probe.rec = undefined;
    },
  };
};
