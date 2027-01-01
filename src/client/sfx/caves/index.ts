// The caves heard (docs/CAVES.md "Sound"; the user, 2026-12-28), in the caves' own chunk (caves/caves.ts): what they sound like
// round him, the brood on the rock and the warning before one drops, the scenes and the ship. No music (the user, 2026-12-29).
// Everything is made as the match loads (ahead()), nothing as it is first heard. Numbers in data.ts and mix.ts.
import { SCENE_TICKS } from '../../../shared/caves/data';
import type { CavesWire } from '../../../shared/caves/state';
import type { CavesDef } from '../../../shared/caves/types';
import { TICK_HZ } from '../../../shared/constants/core';
import { MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { PLACES } from '../../caves/cast/threat';
import { isChief } from '../../guards/state';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { createHalberds } from '../halberd';
import { chiefAhead, createChief } from '../halberd/chief';
import { goneSamples } from '../halberd/chief/gone';
import { fadeOf } from '../presence';
import { SOUND } from '../sounds';
import { createSince } from '../../caves/ship/arrival';
import { createBeds, skyAt } from './beds';
import { feetOn } from './feet';
import { CROSSING, FIGHT, OVERHEAD, PLAYED, TOLD, WARN_DB } from './mix';
import type { Heard } from './mix';
import { CAVES_SOUNDS, cavesSamples } from './render';
import { partsOf } from './scenes';
import { createShip } from './ship';
import type { Whose } from './ship';

/** What the caves' sounds are played from, a frame. */
export interface Heed {
  /** The last snapshot's caves. */
  now: CavesWire | undefined;
  me: PlayerState | undefined;
  others: readonly PlayerState[];
  /** Where the picture is seen from and its yaw: a cinematic's camera while `film`. */
  eye: Vec3;
  yaw: number;
  film: boolean;
  /** The scene that plays, seconds from its start on the page's own clock (caves/scene.ts). */
  scene?: { kind: string; t: number };
  whose: Whose;
  /** Milliseconds. */
  time: number;
}

export interface Den {
  /** What is made as the match loads, a piece a step (render/tasks.ts stepwise()). */
  ahead(): (() => void)[];
  /** `audio` for the sounds of his own moves (sfx/foley.ts): the rock answers them. */
  feet(audio: Audio): Audio;
  /** Each frame, once its view is known. */
  frame(h: Heed): void;
}

/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;
/** A cue this late, seconds, is not played: the page was away. */
const LATE = 0.3;

export const createDen = (
  { scenes, ship: berth }: Pick<CavesDef, 'scenes' | 'ship'>,
  audio: Pick<Audio, 'bank' | 'play' | 'loop' | 'listen' | 'stage' | 'load' | 'line'>,
  random: () => number = Math.random,
): Den => {
  // The music's bus taken and left silent: the map's own is neither made nor played.
  audio.stage(() => {});
  /** Where the guards' chief is: he gets away from wherever the last blow found him. */
  let chief: Vec3 = [...PLACES[0].at];
  const parts = partsOf({ scenes }, () => chief);
  const beds = createBeds(audio, random);
  const ship = createShip(audio, berth);
  const halberds = createHalberds(audio, random, createChief(audio, random));
  let on: { kind: string; t: number; stops: (() => void)[]; hush?: () => void } | undefined;
  let diving = false;
  /** The seconds since his side called him to the ship: it comes down by them, as it is drawn. */
  const since = createSince();
  /** Where he last was. */
  let own: Vec3 = [0, 0, 0];
  let fought = -Infinity;
  /** The next claws overhead, seconds, and who was heard last. */
  let cross = 0;
  let crossed = -1;

  const near = (id: number, at: Vec3, eye: Vec3, heard: Heard, db: number, rate: number) => {
    const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
    const level = fadeOf(heard, d, NEAR);
    return level > -Infinity ? audio.play(id, at, db + level, rate) : undefined;
  };
  const stray = (by: number) => 1 + by * (2 * random() - 1);

  const scene = ({ scene: now, eye, yaw, whose }: Heed) => {
    if (on && on.kind !== now?.kind) {
      // Nobody speaks past his scene, cut short or not.
      on.hush?.();
      // Cut short by a key: what it was saying ends with it.
      const whole = (SCENE_TICKS as Readonly<Record<string, number>>)[on.kind] / TICK_HZ;
      if (on.t < whole - LATE) {
        on.stops.forEach(stop => stop());
        ship.cut();
      }
      on = undefined;
    }
    if (!now) {
      return;
    }
    on ??= { kind: now.kind, t: -1, stops: [] };
    if (now.kind === 'leave') {
      ship.leaves(now.t, eye, yaw, whose);
    }
    const part = parts[now.kind];
    if (part) {
      for (const [at, id, who, db, rate] of part.cues) {
        if (at > on.t && at <= now.t && now.t - at < LATE) {
          const stop = near(id, part.at(who, now.t), eye, PLAYED, db, rate);
          if (stop) {
            on.stops.push(stop);
          }
        }
      }
      const { far, said } = part;
      if (far && far.at > on.t && far.at <= now.t && now.t - far.at < LATE) {
        const stop = audio.play(far.id, far.from);
        if (stop) {
          on.stops.push(stop);
        }
      }
      if (said && said.at > on.t && said.at <= now.t && now.t - said.at < LATE) {
        const [x, y, z] = part.at(said.who, now.t);
        const at: Vec3 = [x, y + said.tall, z];
        on.hush = audio.line(said.sprite, said.clip, at, said.db) || undefined;
      }
    }
    on.t = Math.max(on.t, now.t);
  };

  /** One about to drop on him, told once a drop. */
  const warn = ({ now, others, eye }: Heed) => {
    const dive = !!now && now.dive > 0;
    if (dive && !diving) {
      const p = others.find(o => o.id === now.diver);
      if (p) {
        near(SOUND.CAVES_WARN, [p.x, p.y + 1, p.z], eye, TOLD, WARN_DB, stray(0.05));
      }
    }
    diving = dive;
  };

  /** The brood that crosses the ceiling: one heard at a time, never the same twice while there is another. */
  const overhead = ({ others, eye }: Heed, t: number) => {
    if (t < cross) {
      return;
    }
    const all = others.filter(
      p =>
        !p.down &&
        p.mode === MODE.CLING &&
        p.wall === SIDE.CEILING &&
        Math.hypot(p.vx, p.vz) > CROSSING.speed,
    );
    const who = all.length > 1 ? all.filter(p => p.id !== crossed) : all;
    if (who.length) {
      const p = who[Math.floor(random() * who.length)];
      crossed = p.id;
      cross = t + CROSSING.every + CROSSING.more * random();
      const at: Vec3 = [p.x, p.y + 1, p.z];
      near(SOUND.CAVES_CLAWS, at, eye, OVERHEAD, CROSSING.db, stray(0.18));
      if (random() < CROSSING.grit) {
        near(SOUND.CAVES_GRIT, [p.x, eye[1] - 1.4, p.z], eye, OVERHEAD, CROSSING.sand, stray(0.15));
      }
    }
  };

  const fighting = ({ me, others }: Heed, t: number): boolean => {
    const near2 = FIGHT.near ** 2;
    if (
      me &&
      !me.down &&
      others.some(
        p =>
          !p.down &&
          p.vx ** 2 + p.vy ** 2 + p.vz ** 2 > FIGHT.speed ** 2 &&
          (p.x - me.x) ** 2 + (FIGHT.tall * (p.y - me.y)) ** 2 + (p.z - me.z) ** 2 < near2,
      )
    ) {
      fought = t;
    }
    return t - fought < FIGHT.hold;
  };

  return {
    ahead: () => [
      // Fetched and decoded off this thread: minutes before it is said.
      () => void Object.values(parts).forEach(p => p?.said && void audio.load(p.said.sprite)),
      ...CAVES_SOUNDS.map(id => () => audio.bank(id, cavesSamples(id))),
      ...halberds.ahead(),
      ...chiefAhead(audio),
      () => audio.bank(SOUND.CHIEF_VANISH, goneSamples()),
    ],
    feet: to => feetOn(to, () => own),
    frame(h) {
      if (h.me) {
        own = [h.me.x, h.me.y, h.me.z];
      }
      const him = h.others.find(p => isChief(p.id) && !p.down);
      if (him) {
        chief = [him.x, him.y, him.z];
      }
      const t = h.time / 1000;
      if (h.film) {
        audio.listen(h.eye, h.yaw);
      }
      const sky = skyAt(h.eye);
      const fight = fighting(h, t);
      scene(h);
      warn(h);
      // Not under the chief's words, nor any scene.
      halberds.frame(h.me, h.others, h.eye, h.film || !!h.scene);
      if (!h.film) {
        overhead(h, t);
      }
      if (h.scene?.kind !== 'leave') {
        ship.waits(h.eye, sky, h.whose, since(h.now, t));
      }
      beds(t, h.eye, !fight && !h.scene);
    },
  };
};
