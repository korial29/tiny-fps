// The crawler's and the zombie's kits, both built on the xeno's (kit.ts): its claws and tail,
// its acid for the crawler. The room gives them to its bots (room/waves.ts fierce()); no person plays
// them, so no predictor runs them.
import { JUMP_SPEED, RUN_SPEED, SWIM_SPEED } from '../../constants/core';
import { SPRINT_SPEED } from '../../constants/movement';
import type { Kit } from '../../kit';
import type { PlayerInfo } from '../../types';
import {
  CRAWLER_FROM,
  CRAWLER_HP,
  CRAWLER_PACE,
  CRAWLER_SHARE,
  KIND,
  ZOMBIE_HP,
  ZOMBIE_SPEED,
} from './data';

/** The crawler's kit from the xeno's `xeno`, its speeds times the wave's `pace`. */
export const crawlerKit = (xeno: Kit, pace = 1): Kit => ({
  ...xeno,
  run: RUN_SPEED * CRAWLER_PACE * pace,
  sprint: SPRINT_SPEED * CRAWLER_PACE * pace,
  accel: CRAWLER_PACE * pace,
  hp: CRAWLER_HP,
  girth: 0,
  crawler: true,
});

/**
 * The zombie's kit from the xeno's `xeno`: its claws and tail, at ZOMBIE_SPEED whether it
 * runs, sprints or jumps, a low jump, a man's health. No double jump, and no dash nor wall-run
 * (`zombie`, read by the physics).
 */
export const zombieKit = (xeno: Kit): Kit => ({
  ...xeno,
  run: ZOMBIE_SPEED,
  sprint: ZOMBIE_SPEED,
  accel: 0.5,
  jump: JUMP_SPEED * 0.7,
  double: 0,
  dashes: 0,
  dash: ZOMBIE_SPEED,
  swim: SWIM_SPEED * 0.5,
  hp: ZOMBIE_HP,
  girth: 0,
  zombie: true,
});

/** The crawlers among the `size` xenos of wave `n` (from 1): none before CRAWLER_FROM. */
export const crawlersOf = (n: number, size: number): number =>
  n < CRAWLER_FROM ? 0 : Math.round(size / CRAWLER_SHARE);

export const isCrawler = (info: Pick<PlayerInfo, 'kind'>): boolean => info.kind === KIND.CRAWLER;
export const isZombie = (info: Pick<PlayerInfo, 'kind'>): boolean => info.kind === KIND.ZOMBIE;
export const isGuard = (info: Pick<PlayerInfo, 'kind'>): boolean => info.kind === KIND.GUARD;

/**
 * A crawler, a zombie or a guard bleeds no acid: no burn on the fist that strikes it, no pool, no splash. A
 * zombie's body is a man's; a crawler hurts only by its leaps and its latch (the playtest,
 * 2026-12-12: in a crawler wave, their acid killed men at 1 HP outside the latch).
 */
export const acidless = (info: Pick<PlayerInfo, 'kind'>): boolean =>
  isCrawler(info) || isZombie(info) || isGuard(info);
