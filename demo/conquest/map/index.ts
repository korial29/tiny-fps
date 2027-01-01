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
import { loadWorld } from './world';
import type { World } from './world';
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
} from './draw';
import { CAUSE_COLOURS } from './icons';
import { wordsOf } from '../war/orders';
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
import { onResize } from './resize';
import './map.css';

export interface ConquestMap {
  /** Shows a conquest as it stands: owners, targets, the palace; ends any replay. */
  update(c: Conquest): void;
  /** Replays a turn's changes up to the conquest last shown; resolves when it ends. */
  replay(log: readonly Change[]): Promise<void>;
  /** Lights a territory from outside the map (its card in the panel), or none. */
  point(id?: string): void;
  destroy(): void;
}

export interface MapOptions {
  /** A target picked, by its territory id. */
  onPick?: (id: string) => void;
  /** The territory under the pointer or the focus, or none. */
  onHover?: (id?: string) => void;
  /** The player's rank, for the foes' ranks on a target's tip; the saved profile's by default. */
  rank?: () => number;
}

const nameOf = (id: string): string =>
  id == PALACE ? "The dictator's palace" : (TERRITORIES.find(t => t.id == id)?.name ?? id);

/** The capitals: their crests are framed and larger. */
const CAPITALS = new Set(Object.values(CAPITAL));

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The most canvas pixels a map pixel takes: past it the browser scales the rest. */
const SCALE_MAX = 4;

export const createConquestMap = (
  host: HTMLElement,
  conquest: Conquest,
  { onPick, onHover, rank = () => rankOf(loadProfile().xp) }: MapOptions = {},
): ConquestMap => {
  const a = areas();
  const root = document.createElement('div');
  root.className = 'cq-map';
  root.innerHTML =
    '<div class="cq-frame"><canvas></canvas><div class="cq-pins"></div><div class="cq-names" aria-hidden="true"></div><p class="cq-tip" hidden></p><p class="cq-said" aria-live="polite" hidden></p></div>';
  host.append(root);
  const frame = root.querySelector<HTMLElement>('.cq-frame')!;
  const canvas = root.querySelector('canvas')!;
  const g = canvas.getContext('2d')!;
  const tip = root.querySelector<HTMLElement>('.cq-tip')!;
  const caption = root.querySelector<HTMLElement>('.cq-said')!;
  const layer = layerOf();
  /** The picture under it all, once its chunk is in: the colours show on the dark till then. */
  let world: World | undefined;
  /** The picture in, or not to come: a replay waits for it, to be seen on it. */
  let settled = false;

  let c = conquest;
  let owners: Record<string, number> = {};
  let offered = new Set<number>();
  let hover = NONE;
  /** Lit from outside: its card in the panel. */
  let pointed = NONE;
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

  // Each territory's name under its crest: an HTML text, sharp at any size of the map.
  const names = IDS.map((id, i) => {
    const el = document.createElement('span');
    el.textContent = id == PALACE ? 'Palace' : nameOf(id);
    el.dataset.id = id;
    el.style.left = `${(a.anchors[i].x / W) * 100}%`;
    el.style.top = `${((a.anchors[i].y + crestTop(CAPITALS.has(id))) / H) * 100}%`;
    root.querySelector('.cq-names')!.append(el);
    return el;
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
      names[i].classList.toggle('target', target);
      names[i].classList.toggle('danger', i == (threat ?? forecast)?.index);
    });

  const show = (i: number) => {
    hover = i;
    onHover?.(i == NONE ? undefined : IDS[i]);
    canvas.style.cursor = offered.has(i) ? 'pointer' : '';
    if (i == NONE) {
      tip.hidden = true;
    } else {
      const p = a.anchors[i];
      const head = `${nameOf(IDS[i])} · ${ownerText(i)}${offered.has(i) ? ' · attack' : ''}`;
      tip.textContent = offered.has(i)
        ? [head, ...targetLines(c, IDS[i], rank())].join('\n')
        : forecast?.index == i
          ? `${head}\n${forecast.text}`
          : head;
      tip.style.left = `${(p.x / W) * 100}%`;
      tip.style.top = `${(p.y / H) * 100}%`;
      // Kept inside the frame: shifted off the sides, under the point near the top.
      const dx = p.x < W * 0.2 ? -10 : p.x > W * 0.8 ? -90 : -50;
      tip.style.transform = `translate(${dx}%, ${p.y < H * 0.2 ? '4.6cqw' : 'calc(-100% - 3.2cqw)'})`;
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
    settled = true;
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
    const rt = settled ? (now - replayT0) / 1000 : -1;
    advance(still ? 0 : rt, still);
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.imageSmoothingEnabled = false;
    if (world) {
      g.drawImage(world.canvas, 0, 0);
      if (!still) {
        ambient(g, world, t);
      }
    } else {
      g.clearRect(0, 0, W, H);
    }
    g.drawImage(layer.canvas, 0, 0);
    drawLinks(g, still ? 0 : t, pointed == NONE ? hover : pointed);
    // A slow breath rather than a blink, over a picture this rich; the signs hop on it.
    const beat = still ? 1 : 0.5 + 0.5 * Math.sin(t * FLASH_RATE * Math.PI * 2);
    const playing = !!finish;
    const danger = threat ?? forecast;
    drawPalace(g, done(c), 0.35 + 0.55 * beat);
    if (!playing) {
      offered.forEach(i => drawHighlight(g, i, i == hover || i == pointed ? 1 : 0.35 + 0.4 * beat));
      if (danger) {
        // The defence waiting, or the one announced: its land in its own colour, its arrow under way.
        drawHighlight(g, danger.index, (threat ? 0.5 : 0.25) + 0.45 * beat, danger.colour);
        const way = still ? 1 : Math.min(1, ((t * 0.7) % 1.6) + 0.15);
        g.globalAlpha = threat ? 1 : 0.85;
        drawArrow(g, danger.from, danger.to, way, danger.colour);
        g.globalAlpha = 1;
      }
    }
    if (hover != NONE && !offered.has(hover)) {
      drawHighlight(g, hover, 0.35);
    }
    drawCrests(g, owners);
    if (!playing) {
      const over = (i: number) => {
        const p = a.anchors[i];
        const top = owners[IDS[i]] == NEUTRAL ? 0 : crestTop(CAPITALS.has(IDS[i])) + 12;
        return { x: p.x, y: p.y - top - (still ? 0 : Math.round(beat * 3)) };
      };
      offered.forEach(i => drawIcon(g, 'attack', over(i)));
      if (danger) {
        drawIcon(g, danger.sign, over(danger.index));
      }
    }
    if (playing) {
      const at = still ? steps.at(-1) : steps.filter(s => rt >= s.start).at(-1);
      const text = at ? wordsOf(at.change, c.role) : '';
      if (caption.textContent != text) {
        caption.textContent = text;
        caption.style.setProperty('--cause', at ? CAUSE_COLOURS[at.change.cause] : '');
      }
    }
    caption.hidden = !playing;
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
      drawIcon(g, s.change.cause, { x: at.x, y: at.y - (crested ? crestTop(capital) + 12 : 0) });
    }
  };

  // Frames run only while the map is on screen and the page shown, and not at all when still.
  let scale = 1;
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

  const unsize = onResize(root, () => {
    // The canvas a whole number of pixels to a map pixel, at least the screen's: the browser then only
    // brings it down, so a map at 1.5 pixels a pixel has even ones, neither ragged nor blurred.
    const k = (frame.clientWidth * devicePixelRatio) / W;
    scale = Math.max(1, Math.min(SCALE_MAX, Math.ceil(k - 0.01)));
    canvas.width = W * scale;
    canvas.height = H * scale;
    kick();
  });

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
    point(id) {
      pointed = id === undefined ? NONE : indexOf(id);
      kick();
    },
    destroy() {
      end();
      cancelAnimationFrame(raf);
      seen.disconnect();
      unsize();
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('keydown', onKey, true);
      motion.removeEventListener('change', kick);
      root.remove();
    },
  };
  const settle = (w?: World) => {
    world = w;
    if (!settled) {
      settled = true;
      replayT0 = performance.now();
    }
    kick();
  };
  loadWorld().then(settle, () => settle());
  map.update(conquest);
  t0 = performance.now();
  return map;
};
