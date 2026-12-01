// What a shot of the flak shotgun throws (the user, 2026-12-01): one barrel's shards or both
// barrels' pellets, from the eye in a cone round the look. Pure: the host and the shooter's client
// make the same balls from the same state. No DOM, no Node API.
import {
  FLAK_CONE,
  FLAK_PELLET,
  FLAK_PELLETS,
  FLAK_RANGE,
  FLAK_SHARD,
  FLAK_SHARDS,
  PELLET_CONE,
  PELLET_RANGE,
} from './constants';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import type { PlayerState } from '../types';

/** The golden angle, radians: the turn between two neighbours of a sunflower's pattern. */
const GOLDEN = 2.399963229728653;

/**
 * Where each of `n` balls goes off the look, yaw and pitch in radians: a sunflower's pattern that
 * fills the disc of `cone` radians evenly, turned by `seed` (the shot's `shots` count) so two shots
 * do not leave the same gaps. The same on the host and every client.
 */
export const spread = (n: number, cone: number, seed: number): [number, number][] =>
  Array.from({ length: n }, (_, k) => {
    const r = cone * Math.sqrt((k + 0.5) / n);
    const a = k * GOLDEN + seed * 0.9;
    return [r * Math.cos(a), r * Math.sin(a)];
  });

/**
 * `n` balls of the kind `power` that `p` has just fired (`p` the state after the step that fired):
 * from his eye along the look turned by spread(), `left` metres to go each. The step counted them
 * all in `shots` (flak/trigger.ts): their ids run up to it, the last one's `shots` itself.
 */
const volley = (
  p: PlayerState,
  team: number,
  n: number,
  power: number,
  cone: number,
  left: number,
): Flying[] =>
  spread(n, cone, p.shots).map(([dy, dp], k) => {
    const [yaw, pitch] = [p.yaw + dy, p.pitch + dp];
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    return {
      ...launch({ ...p, rifled: false }, team),
      id: (p.shots - n + 1 + k) & 255,
      dx: -sy * cp,
      dy: sp,
      dz: -cy * cp,
      power,
      left,
      bounces: 0,
    };
  });

/** The FLAK_SHARDS shards of one barrel `p` has just fired (STRIKE.FLAK). */
export const shards = (p: PlayerState, team = 0): Flying[] =>
  volley(p, team, FLAK_SHARDS, FLAK_SHARD, FLAK_CONE, FLAK_RANGE);

/** The pellets of the barrels `p` has just fired at once (STRIKE.BUCK): FLAK_PELLETS a shell, his `power`. */
export const pellets = (p: PlayerState, team = 0): Flying[] =>
  volley(p, team, FLAK_PELLETS * (p.power ?? 1), FLAK_PELLET, PELLET_CONE, PELLET_RANGE);

/** Whether `b` is the flak shotgun's: a shard or a pellet. */
export const flakOf = (b: { power?: number; arc?: number }): boolean =>
  !b.arc && (b.power === FLAK_SHARD || b.power === FLAK_PELLET);
