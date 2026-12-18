// The conquest's map as a component: the planet and its territories in their owners' colours, the
// targets offered this turn flashing (a click or Enter picks one), a turn's changes replayed in
// order, and each territory's name on hover or focus. Animated only while on screen; a still
// picture under prefers-reduced-motion.
import {
  CAPITAL,
  FACTION_COLOURS,
  FACTION_NAMES,
  NEUTRAL,
  PALACE,
  TERRITORIES,
} from '../../../src/client/conquest/data';
import { done, targets } from '../../../src/client/conquest/state';
import type { Change, Conquest } from '../../../src/client/conquest/types';
import { loadProfile } from '../../../src/client/profile/store';
import { rankOf } from '../../../src/shared/rank/ladder';
import { ambient } from './ambient';
import { FLASH_RATE, H, W } from './data';
import {
  crestTop,
  drawArrow,
  drawCrests,
  drawHighlight,
  drawIcon,
  drawLinks,
  drawPalace,
  layerOf,
  repaint,
  stillCanvas,
} from './draw';
import { CAUSE_COLOURS } from './icons';
import { targetLines } from './tip';
import {
  hurriedStart,
  lengthOf,
  ownersBefore,
  plan,
  progress,
  sourcesOf,
  spreadOf,
} from './replay';
import type { Step } from './replay';
import { forecastOf, threatOf } from './threat';
import type { Forecast, Threat } from './threat';
import { areas, IDS, indexOf, NONE, territoryAt } from './territories';
import './map.css';

export interface ConquestMap {
  /** Shows a conquest as it stands: owners, targets, the palace; ends any replay. */
  update(c: Conquest): void;
  /** Replays a turn's changes up to the conquest last shown; resolves when it ends. */
  replay(log: readonly Change[]): Promise<void>;
  destroy(): void;
}

export interface MapOptions {
  /** A target picked, by its territory id. */
  onPick?: (id: string) => void;
  /** The player's rank, for the foes' ranks on a target's tip; the saved profile's by default. */
  rank?: () => number;
}

const nameOf = (id: string): string =>
  id == PALACE ? "The dictator's palace" : (TERRITORIES.find(t => t.id == id)?.name ?? id);

/** The capitals: their crests are framed and larger. */
const CAPITALS = new Set(Object.values(CAPITAL));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The canvas's size on screen: whole device pixels a map pixel when that fills enough of the room. */
const fit = (room: number): number => {
  const k = Math.floor((room * devicePixelRatio) / W);
  const whole = (k * W) / devicePixelRatio;
  return k >= 1 && whole >= room * 0.75 ? whole : room;
};

export const createConquestMap = (
  host: HTMLElement,
  conquest: Conquest,
  { onPick, rank = () => rankOf(loadProfile().xp) }: MapOptions = {},
): ConquestMap => {
  const a = areas();
  const root = document.createElement('div');
  root.className = 'cq-map';
  root.innerHTML =
    '<div class="cq-frame"><canvas></canvas><div class="cq-pins"></div><p class="cq-tip" hidden></p><p class="cq-warn" hidden></p></div>';
  host.append(root);
  const frame = root.querySelector<HTMLElement>('.cq-frame')!;
  const canvas = root.querySelector('canvas')!;
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  const tip = root.querySelector<HTMLElement>('.cq-tip')!;
  const warn = root.querySelector<HTMLElement>('.cq-warn')!;
  const layer = layerOf();

  let c = conquest;
  let owners: Record<string, number> = {};
  let offered = new Set<number>();
  let hover = NONE;
  /** The defence waiting, flashing on the map once no replay plays. */
  let threat: Threat | undefined;
  /** The event announced for the enemy phase, a warning while the player picks. */
  let forecast: Forecast | undefined;
  let steps: Step[] = [];
  let t0 = performance.now();
  let replayT0 = 0;
  let finish: (() => void) | undefined;
  /** Each step's spread, made when it starts; `done` once its territory shows the new owner. */
  const spreads = new Map<Step, { dist: Int32Array; max: number; done: boolean }>();

  const paintAll = (o: Record<string, number>) => {
    owners = { ...o };
    IDS.forEach((id, i) => repaint(layer, i, id == PALACE ? NEUTRAL : (owners[id] ?? NEUTRAL)));
  };

  // A focusable pin on each territory: the name for a keyboard or a screen reader, Enter picks.
  const pins = IDS.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cq-pin';
    b.style.left = `${((a.anchors[i].x + 0.5) / W) * 100}%`;
    b.style.top = `${((a.anchors[i].y + 0.5) / H) * 100}%`;
    b.addEventListener('focus', () => show(i));
    b.addEventListener('blur', () => show(NONE));
    b.addEventListener('click', () => pick(i));
    root.querySelector('.cq-pins')!.append(b);
    return b;
  });

  const ownerText = (i: number): string => {
    const id = IDS[i];
    if (id == PALACE) {
      return done(c) ? 'open' : 'locked';
    }
    const o = owners[id] ?? NEUTRAL;
    return o == NEUTRAL ? 'neutral' : FACTION_NAMES[o];
  };

  const label = () =>
    pins.forEach((b, i) => {
      const target = offered.has(i);
      b.setAttribute('aria-label', `${nameOf(IDS[i])}, ${ownerText(i)}${target ? ', target' : ''}`);
      b.classList.toggle('cq-target', target);
    });

  const show = (i: number) => {
    hover = i;
    canvas.style.cursor = offered.has(i) ? 'pointer' : '';
    if (i == NONE) {
      tip.hidden = true;
    } else {
      const p = a.anchors[i];
      const head = `${nameOf(IDS[i])} · ${ownerText(i)}${offered.has(i) ? ' · attack' : ''}${forecast?.index == i ? ` · ${forecast.text.toLowerCase()}` : ''}`;
      tip.textContent = offered.has(i)
        ? [head, ...targetLines(c, IDS[i], rank())].join('\n')
        : head;
      tip.style.left = `${(p.x / W) * 100}%`;
      tip.style.top = `${(p.y / H) * 100}%`;
      // Kept inside the frame: shifted off the sides, under the point near the top.
      const dx = p.x < W * 0.2 ? -10 : p.x > W * 0.8 ? -90 : -50;
      tip.style.transform = `translate(${dx}%, ${p.y < H * 0.2 ? '16px' : 'calc(-100% - 16px)'})`;
      tip.hidden = false;
    }
    kick();
  };

  /**
   * A click, Enter or Space during a replay ends it at once, in its final colours (the user,
   * 2026-12-18: a faster conquest): the clock jumps past the last step, so the frame that follows
   * completes every spread and resolves the replay as if it had played out.
   */
  const hurry = (): boolean => {
    if (!finish || !steps.length) {
      return false;
    }
    replayT0 = hurriedStart(steps, performance.now());
    kick();
    return true;
  };
  const onKey = (e: KeyboardEvent) => {
    if ((e.code == 'Enter' || e.code == 'Space' || e.code == 'NumpadEnter') && hurry()) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  document.addEventListener('keydown', onKey, true);

  const pick = (i: number) => {
    if (hurry()) {
      return;
    }
    if (offered.has(i) && !steps.some(s => !spreads.get(s)?.done)) {
      onPick?.(IDS[i]);
    }
  };

  const at = (e: PointerEvent | MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return territoryAt(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H);
  };
  canvas.addEventListener('pointermove', e => {
    const i = at(e);
    if (i != hover) {
      show(i);
    }
  });
  canvas.addEventListener('pointerleave', () => show(NONE));
  canvas.addEventListener('click', e => pick(at(e)));

  /** Brings the replay's spreads up to `t`: each started step's colour out to its front. */
  const advance = (t: number, still: boolean) => {
    for (const s of steps) {
      const k = still ? 1 : progress(s, t).spread;
      if (k <= 0) {
        continue;
      }
      let sp = spreads.get(s);
      if (sp?.done) {
        continue;
      }
      if (!sp) {
        sp = { ...spreadOf(a, s.index, sourcesOf(a, s.index, s.attackers)), done: false };
        spreads.set(s, sp);
      }
      const { from, to, territory } = s.change;
      if (k >= 1) {
        sp.done = true;
        owners[territory] = to;
        repaint(layer, s.index, to);
      } else {
        const front = k * (sp.max + 1);
        const dist = sp.dist;
        repaint(layer, s.index, q => (dist[q] >= 0 && dist[q] <= front ? to : from));
      }
    }
    if (finish && steps.every(s => spreads.get(s)?.done) && (still || t >= lengthOf(steps))) {
      const f = finish;
      finish = undefined;
      label();
      f();
    }
  };

  const draw = (now: number) => {
    const still = reduced();
    const t = still ? 0 : (now - t0) / 1000;
    advance(still ? 0 : (now - replayT0) / 1000, still);
    g.drawImage(stillCanvas(), 0, 0);
    if (!still) {
      ambient(g, t);
    }
    g.drawImage(layer.canvas, 0, 0);
    drawLinks(g, still ? 0 : t);
    const blink = still || Math.floor(t * FLASH_RATE * 2) % 2 == 0;
    const playing = !!finish;
    drawPalace(g, done(c), blink ? 0.9 : 0.35);
    if (!playing) {
      offered.forEach(i => drawHighlight(g, i, blink ? 0.95 : 0.3));
    }
    if (threat && !playing) {
      // The defence waiting: the attack's arrow and the threatened territory, flashing together.
      drawHighlight(g, threat.index, blink ? 0.95 : 0.3);
      if (blink) {
        drawArrow(g, threat.from, threat.to, 1, threat.colour);
      }
    }
    if (forecast && !playing) {
      // A warning, not a threat: the same arrow at half strength, blinking slower.
      drawHighlight(g, forecast.index, Math.floor(t * FLASH_RATE) % 2 == 0 ? 0.5 : 0.1);
      if (still || Math.floor(t * FLASH_RATE) % 2 == 0) {
        g.globalAlpha = 0.5;
        drawArrow(g, forecast.from, forecast.to, 1, forecast.colour);
        g.globalAlpha = 1;
      }
    }
    if (hover != NONE && !offered.has(hover)) {
      drawHighlight(g, hover, 0.35);
    }
    drawCrests(g, owners);
    const rt = (now - replayT0) / 1000;
    for (const s of steps) {
      const p = still ? { arrow: 1, spread: 1 } : progress(s, rt);
      if (rt < s.start && !still) {
        continue;
      }
      // An arrow shows while its step plays; the icon stays till the next update.
      if (s.arrow && (still || rt < s.end + 0.6)) {
        const by = s.change.to == NEUTRAL ? undefined : FACTION_COLOURS[s.change.to];
        drawArrow(g, s.arrow.from, s.arrow.to, p.arrow, by?.main ?? CAUSE_COLOURS[s.change.cause]);
      }
      const at = a.anchors[s.index];
      // Over the owner's crest, if any: above it.
      const crested = s.change.to != NEUTRAL || s.change.from != NEUTRAL;
      const capital = CAPITALS.has(s.change.territory);
      drawIcon(g, s.change.cause, { x: at.x, y: at.y - (crested ? crestTop(capital) + 6 : 0) });
    }
  };

  // Frames run only while the map is on screen and the page shown, and not at all when still.
  let raf = 0;
  let visible = true;
  const loop = (now: number) => {
    raf = 0;
    draw(now);
    if (visible && !document.hidden && !reduced()) {
      raf = requestAnimationFrame(loop);
    }
  };
  const kick = () => {
    if (!raf) {
      raf = requestAnimationFrame(loop);
    }
  };
  const seen = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) {
      kick();
    }
  });
  seen.observe(canvas);
  const onVisibility = () => kick();
  document.addEventListener('visibilitychange', onVisibility);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', kick);

  const resize = new ResizeObserver(() => {
    const w = fit(root.clientWidth);
    frame.style.width = `${w}px`;
  });
  resize.observe(root);

  const end = () => {
    steps = [];
    spreads.clear();
    finish?.();
    finish = undefined;
  };

  const map: ConquestMap = {
    update(next) {
      end();
      c = next;
      paintAll(c.owners);
      offered = new Set(targets(c).map(indexOf));
      threat = threatOf(a, c);
      forecast = forecastOf(a, c);
      warn.textContent = forecast?.text ?? '';
      warn.hidden = !forecast;
      label();
      show(hover);
    },
    replay(log) {
      end();
      paintAll(ownersBefore(c.owners, log));
      steps = plan(a, log, c.owners, c.role);
      replayT0 = performance.now();
      const p = new Promise<void>(resolve => (finish = resolve));
      kick();
      if (!steps.length) {
        end();
      }
      return p;
    },
    destroy() {
      end();
      cancelAnimationFrame(raf);
      seen.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('keydown', onKey, true);
      motion.removeEventListener('change', kick);
      root.remove();
    },
  };
  map.update(conquest);
  t0 = performance.now();
  return map;
};
