// What flies and what marks the floor in the Jarl's fight, as it is drawn (docs/JARL.md; the user,
// 2026-12-25): the mark he lands on and the sand he throws up, his throw's line, the axe's trail
// and the spot under it, the rings of his howl, the red his claws drink, the shock wave of his RISE.
// The den's chunk brings it (Decor.storm, landfall.ts): no other map loads it or runs a line of it.
// Everything is laid out with the renderer, nothing is made in a frame. The axe itself is his model's (jarl/flight.ts).
import { SHOCK_R } from '../../../shared/boss/acts';
import { HOWL, LEAP_R, THROW } from '../../../shared/boss/jarl/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { aloft } from '../../jarl/state';
import type { Vec3 } from '../../mesh';
import { jarlId } from '../../survival/look';
import type { Out } from '../../verts';
import { WAVE } from '../storm/data';
import { createTrack as createShock } from '../storm/track';
import { drawWave } from '../storm/wave';
import { DUST, HOWLING, HOWLS, LANDING, LANDING_PAST, LANE, RISING, SIDES, TRAIL } from './data';
import { createTrail, drawLane, drawShade } from './lane';
import { drawDust, drawMark } from './mark';
import { createPatch } from './patch';
import { drawStreak } from './streak';
import { createTrack, ran, touches } from './track';
import type { Told } from './track';

/** His throw is told so long, seconds: its line has run out in LANE.runs of it. */
const RUNS = (THROW.wind / TICK_HZ) * LANE.runs;

/** A match's drawer in `world`: each frame, at the drawn clock `now` (s), from the latest snapshot. It casts no shadow. */
export const createRaid = (world: World) => {
  const track = createTrack();
  // The RISE's wave leaves as the Dictator's does: the storm's own reading of it.
  const shock = createShock();
  const trail = createTrail();
  const [disc, fell, risen, heard] = [
    createPatch(SIDES),
    createPatch(WAVE.sides),
    createPatch(WAVE.sides),
    createPatch(WAVE.sides),
  ];
  let landed = -Infinity;
  /** The mark laid out, the wave's and the howl's moments likewise. */
  let [mx, mz, wave, howl] = [NaN, NaN, -Infinity, -Infinity];
  /** How far his throw goes before a wall. */
  let long = 0;
  let flew = -Infinity;

  return (out: Out, eye: Vec3, now: number, s: Told | undefined): void => {
    const fresh = track.see(s, jarlId(), now);
    shock.see(s, jarlId(), now);
    const { mark, lands, throws } = track;
    if (fresh && throws.on) {
      const { x, y, z, yaw } = throws;
      long = ray(world, [x, y + THROW.hand, z], [-Math.sin(yaw), 0, -Math.cos(yaw)], THROW.range);
    }
    // The mark, and full till his feet as drawn are on it.
    const waits = lands.since < Infinity;
    if (waits && touches(lands, aloft.ground, now)) {
      fell.lay(lands.x, lands.z, LEAP_R + LANDING_PAST);
      [landed, lands.since] = [now, Infinity];
    } else if (waits) {
      drawMark(out, disc, 1, 0, eye);
    }
    if (mark.on && lands.since === Infinity) {
      if (mark.x !== mx || mark.z !== mz) {
        [mx, mz] = [mark.x, mark.z];
        disc.lay(mx, mz, LEAP_R);
      }
      drawMark(out, disc, ran(mark, now), mark.due - now, eye);
    }
    if (now - landed < DUST.life) {
      const [age, far] = [now - landed, LEAP_R + LANDING_PAST];
      drawWave(out, fell.x, fell.y, fell.z, age, LANDING, far, fell.up);
      drawDust(out, fell, now - landed);
    }
    if (shock.wave.at !== wave) {
      wave = shock.wave.at;
      risen.lay(shock.wave.x, shock.wave.z, SHOCK_R);
    }
    drawWave(out, risen.x, risen.y, risen.z, now - wave, RISING, SHOCK_R, risen.up);
    if (track.howl.at !== howl) {
      howl = track.howl.at;
      heard.lay(track.howl.x, track.howl.z, HOWL.r);
    }
    for (let k = 0; k < HOWLS.n; k++) {
      const age = now - howl - k * HOWLS.gap;
      drawWave(out, heard.x, heard.y, heard.z, age, HOWLING, HOWL.r, heard.up);
    }
    if (throws.on) {
      const { x, z, yaw } = throws;
      const to = long * Math.min(1, (now - throws.since) / RUNS);
      drawLane(out, x, z, -Math.sin(yaw), -Math.cos(yaw), LANE.from, to, LANE.rgb, eye);
    }
    axe(out, eye, now, s);
    for (const f of track.feeds) {
      drawStreak(out, f, aloft.chest, eye, now);
    }
  };

  /** The axe's spot on the sand, what is left of its way, and its trail. */
  function axe(out: Out, eye: Vec3, now: number, s: Told | undefined): void {
    if (!aloft.on || !s?.boss?.jarl) {
      trail.draw(out, now, eye);
      return;
    }
    if (now - flew > TRAIL.life) {
      trail.clear();
    }
    flew = now;
    const [x, , z] = aloft.at;
    const { throws } = track;
    trail.add(aloft.at, aloft.q, now);
    trail.draw(out, now, eye);
    drawShade(out, x, z, 1);
    const to = aloft.chest;
    if (aloft.back) {
      // Home, wherever he is by now: from him to it, so that the dashes keep still.
      const d = Math.hypot(x - to[0], z - to[2]) || 1;
      drawLane(out, to[0], to[2], (x - to[0]) / d, (z - to[2]) / d, LANE.from, d, LANE.out, eye);
    } else {
      const { yaw } = throws;
      const [dx, dz] = [-Math.sin(yaw), -Math.cos(yaw)];
      const gone = (x - throws.x) * dx + (z - throws.z) * dz;
      drawLane(out, throws.x, throws.z, dx, dz, Math.max(0, gone), long, LANE.out, eye);
    }
  }
};
