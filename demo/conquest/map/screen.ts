// The campaign's progress as an overworld map (the user, 2026-12-16): the map, a caption naming
// the node under the pointer or the focus, and under it a panel with the lives, the class and the
// level, each stage's wins and attempts, and Continue or Abandon (asked twice).
import { STAGES } from '../../../src/client/campaign/data';
import { tally } from '../../../src/client/campaign/state';
import type { Campaign } from '../../../src/client/campaign/state';
import { MAPS } from '../../../src/shared/maps';
import { TRAITS } from '../../../src/client/hud/lobby';
import { LEVELS } from '../../lobby/labels';
import { esc } from '../../campaign/frame';
import { hearts, modeName } from '../../campaign/play';
import { H, NODES, W } from './data';
import { drawScene, sceneOf } from './draw';
import { nodeStates, walkOf, walkTime } from './logic';
import { LEGS } from './data';
import './map.css';

const tallyText = (c: Campaign, i: number) => {
  const t = tally(c, i);
  return `${t.won} won · ${t.played} ${t.played == 1 ? 'attempt' : 'attempts'}`;
};

/** What the caption says of node `i`. */
const captionOf = (c: Campaign, i: number): string => {
  if (i >= STAGES.length) {
    return 'The dictator’s palace · Final battle · Locked, to come';
  }
  const s = STAGES[i];
  const state = nodeStates(c)[i];
  const word = state == 'won' ? 'Won' : state == 'current' ? 'Next' : 'Locked';
  return `${i + 1}. ${MAPS[s.map].name} · ${modeName(s)} · ${word} · ${tallyText(c, i)}`;
};

export interface MapOptions {
  /** A stage was just won: the hero walks from it to the next one. */
  justWon?: boolean;
  next: () => void;
  abandon: () => void;
}

/**
 * The size the map shows at: a whole number of device pixels a map pixel, as wide as fits. Where
 * that leaves a quarter of the room empty (a phone), it fills the room: on a phone's dense screen
 * every map pixel still gets one device pixel or more.
 */
const fit = (canvas: HTMLCanvasElement, room: number) => {
  const dpr = devicePixelRatio || 1;
  const k = Math.floor((room * dpr) / W);
  const whole = (k * W) / dpr;
  const width = k >= 1 && whole >= room * 0.75 ? whole : room;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${(width * H) / W}px`;
};

export const mapScreen = (root: HTMLElement, c: Campaign, o: MapOptions) => {
  const states = nodeStates(c);
  const rows = STAGES.map(
    (s, i) =>
      `<li class="${states[i]}"><b>${states[i] == 'won' ? '✓' : i + 1}</b><span><strong>${esc(MAPS[s.map].name!)}</strong>` +
      `<small>${modeName(s)}</small><small>${tallyText(c, i)}</small></span></li>`,
  ).join('');
  const nodes = NODES.map(
    (n, i) =>
      `<button type="button" class="node" data-i="${i}" style="left:${(n.x / W) * 100}%;top:${(n.y / H) * 100}%" ` +
      `aria-label="${esc(captionOf(c, i))}"></button>`,
  ).join('');
  root.innerHTML =
    `<div class="overworld"><div class="map-box"><div class="map-frame"><canvas width="${W}" height="${H}" aria-hidden="true"></canvas>${nodes}</div>` +
    `<p class="map-caption" aria-live="polite"></p></div>` +
    `<aside class="map-panel"><div class="who">${hearts(c.lives)}<span>${TRAITS[c.role].name} · ${LEVELS[c.skill]} bots</span></div>` +
    `<ol class="tallies">${rows}<li class="boss"><b>★</b><span><strong>The dictator</strong><small>Final battle</small><small>To come</small></span></li></ol>` +
    `<div class="actions"><button type="button" class="primary" data-go>Continue</button>` +
    `<button type="button" data-abandon>Abandon…</button></div>` +
    `<div class="confirm" hidden role="alertdialog" aria-label="Abandon the campaign"><p>Abandon this campaign? Your progress, your class and your lives are lost.</p>` +
    `<button type="button" class="danger" data-yes>Yes, abandon</button><button type="button" data-no>Keep playing</button></div></aside></div>`;
  const ask = root.querySelector<HTMLElement>('.confirm')!;
  root.querySelector('[data-go]')!.addEventListener('click', o.next);
  root.querySelector('[data-abandon]')!.addEventListener('click', () => (ask.hidden = false));
  root.querySelector('[data-no]')!.addEventListener('click', () => (ask.hidden = true));
  root.querySelector('[data-yes]')!.addEventListener('click', o.abandon);

  const caption = root.querySelector<HTMLElement>('.map-caption')!;
  const rest = () => (caption.textContent = captionOf(c, c.stage));
  rest();
  for (const b of root.querySelectorAll<HTMLButtonElement>('.node')) {
    const i = Number(b.dataset.i);
    const say = () => (caption.textContent = captionOf(c, i));
    b.addEventListener('pointerenter', say);
    b.addEventListener('focus', say);
    b.addEventListener('pointerleave', rest);
    b.addEventListener('blur', rest);
    // The node to play goes on, as Continue.
    if (i == c.stage) {
      b.addEventListener('click', o.next);
    }
  }

  const canvas = root.querySelector('canvas')!;
  const box = root.querySelector<HTMLElement>('.map-box')!;
  // The frame's 2 px border on each side stays inside the box.
  const resize = new ResizeObserver(() => fit(canvas, box.clientWidth - 4));
  resize.observe(box);
  const g = canvas.getContext('2d');
  if (!g) {
    return;
  }
  // Reduced motion: one still picture, the hero already on his node.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const walk = still ? undefined : walkOf(c, !!o.justWon);
  const scene = sceneOf(c, walk);
  if (still) {
    drawScene(g, scene, 0, true);
    return;
  }
  // The frames run while the map is on the page and shown, and stop for good once it is not:
  // another screen replaced it, or a match hid the menu.
  let start: number | undefined;
  const tick = (now: number) => {
    if (!canvas.isConnected || canvas.closest('[hidden]')) {
      resize.disconnect();
      return;
    }
    start ??= now;
    drawScene(g, scene, (now - start) / 1000);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  if (walk !== undefined) {
    caption.textContent = `${captionOf(c, walk)} → on to ${MAPS[STAGES[c.stage].map].name}`;
    setTimeout(rest, walkTime(LEGS[walk]) * 1000);
  }
};
