// The caves heard (docs/CAVES.md "Sound"; the user, 2026-12-28), in the caves' own chunk (caves/caves.ts): what they sound like
// round him, the brood on the rock and the warning before one drops, the scenes, the ship, and the music. Everything is
// made as the match loads (ahead()), nothing as it is first heard. Numbers in data.ts and mix.ts.
import { SCENE_TICKS } from '../../../shared/caves/data';
import type { CavesWire } from '../../../shared/caves/state';
import type { CavesDef } from '../../../shared/caves/types';
import { TICK_HZ } from '../../../shared/constants/core';
import { MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import type { Audio } from '../audio';
import { perform } from '../conquest/tracker';
import { fadeOf } from '../presence';
import { SOUND } from '../sounds';
import { createBeds, skyAt } from './beds';
import { CALM, CROSSING, FIGHT, OVERHEAD, PLAYED, TOLD, WARN_DB } from './mix';
import type { Heard, Tune } from './mix';
import { createPlayer, recorded } from './player';
import type { Player } from './player';
import { CAVES_SOUNDS, cavesSamples } from './render';
import { partsOf } from './scenes';
import { createShip } from './ship';
import type { Whose } from './ship';
import { DAYLIGHT, HOLLOW, SWARM } from './songs';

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
  /** Each frame, once its view is known. */
  frame(h: Heed): void;
}

/** Metres a placed sound is at its level within (audio.ts NEAR). */
const NEAR = 2;
/** A cue this late, seconds, is not played: the page was away. */
const LATE = 0.3;

export const createDen = (
  { scenes, ship: berth }: Pick<CavesDef, 'scenes' | 'ship'>,
  audio: Pick<Audio, 'bank' | 'play' | 'loop' | 'listen' | 'stage'>,
  random: () => number = Math.random,
): Den => {
  const songs: Partial<Record<Tune, AudioBuffer>> = {};
  let out: [ctx: AudioContext, bus: GainNode] | undefined;
  let player: Player | undefined;
  audio.stage((ctx, bus) => (out = [ctx, bus]));
  const parts = partsOf({ scenes });
  const beds = createBeds(audio, random);
  const ship = createShip(audio, berth);
  let on: { kind: string; t: number; stops: (() => void)[] } | undefined;
  let diving = false;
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

  const music = (h: Heed, t: number, fight: boolean, sky: number) => {
    const { calm, fight: swarm, day } = songs;
    if (!player && out && calm && swarm && day) {
      player = createPlayer(...out, { calm, fight: swarm, day });
    }
    const open = sky > 0.5 || h.scene?.kind === 'leave';
    const breath = t % (CALM.heard + CALM.still) < CALM.heard ? 1 : 0;
    player?.to({
      calm: open ? 0 : fight ? CALM.fight : h.scene ? CALM.scene : breath,
      fight: fight && !h.film ? 1 : 0,
      // Let go as the ship goes off.
      day: open && !(h.scene?.kind === 'leave' && h.scene.t > 4) ? (fight ? 0.4 : 1) : 0,
    });
  };

  return {
    ahead: () => [
      ...CAVES_SOUNDS.map(id => () => audio.bank(id, cavesSamples(id))),
      ...(
        [
          ['calm', HOLLOW],
          ['fight', SWARM],
          ['day', DAYLIGHT],
        ] as const
      ).map(
        ([tune, song]) =>
          () =>
            void (songs[tune] ??= recorded(perform(song))),
      ),
    ],
    frame(h) {
      const t = h.time / 1000;
      if (h.film) {
        audio.listen(h.eye, h.yaw);
      }
      const sky = skyAt(h.eye);
      const fight = fighting(h, t);
      scene(h);
      warn(h);
      if (!h.film) {
        overhead(h, t);
      }
      if (h.scene?.kind !== 'leave') {
        ship.waits(h.eye, sky, h.whose);
      }
      beds(t, h.eye, !fight && !h.scene);
      music(h, t, fight, sky);
    },
  };
};
