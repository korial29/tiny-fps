import { ROLE, roleOf } from '../../shared/kit';
import type { PlayerInfo } from '../../shared/types';
import type { Renderer } from '../render';
import type { build } from '../../shared/world';
import { createAnnouncer } from '../announce';
import { db } from '../sfx/audio';
import type { createAudio } from '../sfx/audio';
import { createBalls } from '../combat/balls';
import { createTracer } from '../beams';
import { createBody } from '../body/create';
import { createChase } from '../vehicle/chase';
import { createCombat, voiceOf } from '../combat';
import { createCrawl } from '../xeno/crawl';
import { createDoors } from '../doors/doors';
import { createEffects } from '../effects';
import { createFoley } from '../sfx/foley';
import { createGloryFx } from '../sfx/gloryfx';
import type { createHud } from '../hud/create';
import type { Controls } from '../input';
import { createKillCam } from '../killcam';
import { createMelee } from '../melee';
import { createButton } from '../station/button';
import { createTaunts, speakerOf } from '../taunt';
import { createWrecks } from '../vehicle/wreck';
import { createRadio } from './radio';

/** What the match's parts are made from. */
export interface PartsDeps {
  world: ReturnType<typeof build>;
  audio: ReturnType<typeof createAudio>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  /** The room's roster as last told. */
  roster: () => PlayerInfo[];
  /** The renderer's muzzle flash of a player. */
  muzzle: (id: number) => ReturnType<NonNullable<Renderer['muzzle']>>;
}

/** The match's effects, bodies, sounds and radio: made once, each reading the roster when asked. */
export const createParts = ({ world, audio, hud, ctl, roster, muzzle }: PartsDeps) => {
  const fx = createEffects();
  const announcer = createAnnouncer();
  /** Whether a player of the roster is a xenomorph: its own sounds (foley, combat, taunts). */
  const beast = (id: number) =>
    roleOf(roster().find(p => p.id == id)?.role, world.def) == ROLE.XENO;
  /** Whether a player fires the Hunter's harpoon. */
  const hunter = (id: number) =>
    roleOf(roster().find(p => p.id == id)?.role, world.def) == ROLE.HUNTER;
  /** Whether a player is a ninja: his own weapons throw steel and wood (the user, 2026-11-30). */
  const ninja = (id: number) =>
    roleOf(roster().find(p => p.id == id)?.role, world.def) == ROLE.NINJA;
  const foley = createFoley(audio, beast, world.def.water);
  /** A player's voice: his body's, a ninja's in Japanese. */
  const speaker = (id: number) => {
    const p = roster().find(q => q.id == id);
    return speakerOf(id, p?.body, roleOf(p?.role, world.def) == ROLE.NINJA);
  };
  const body = createBody(world);
  const crawl = createCrawl();
  const chase = createChase(world);
  const killcam = createKillCam(world);
  const tracer = createTracer();
  const balls = createBalls(world);
  const doors = createDoors(world);
  const button = world.def.station && createButton(world.def.station);
  const combat = createCombat(
    world,
    audio,
    hud,
    fx,
    tracer,
    ctl,
    balls,
    muzzle,
    id => voiceOf(id, roster().find(p => p.id == id)?.body),
    id => roster().find(p => p.id == id)?.body,
    beast,
    hunter,
    ninja,
    id => roster().find(p => p.id == id)?.team,
  );
  // A melee hit's scars, blood, sparks and sounds, and the own one's hit-stop, shake and zoom.
  const melee = createMelee(world, audio, tracer, fx, beast);
  const taunts = createTaunts(
    audio,
    speaker,
    id => roster().find(p => p.id == id)?.team,
    beast,
    hunter,
  );
  const gloryfx = createGloryFx(
    (id, at, gain, rate) => audio.play(id, at, db(gain), rate),
    id => voiceOf(id, roster().find(p => p.id == id)?.body),
    beast,
  );
  /** The radio's faces (radio.ts). */
  const radio = createRadio({ world, hud, taunts });
  const wrecks = createWrecks(world, { tracer, audio, fx });
  return {
    fx,
    announcer,
    beast,
    hunter,
    foley,
    speaker,
    body,
    crawl,
    chase,
    killcam,
    tracer,
    balls,
    doors,
    button,
    combat,
    melee,
    taunts,
    gloryfx,
    radio,
    wrecks,
  };
};
