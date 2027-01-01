import { setLanding } from '../gait/deck';
import { GLORY_HP } from '../../shared/constants/health';
import type { PlayerState, Rover } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import { vacant } from '../../shared/rover/vacant';
import type { World } from '../../shared/world';
import type { Body } from '../body/types';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import { base, flag, teamRgb, zoneRing } from '../flag/flag';
import { pointRings } from '../assault/objective/rings';
import { ESCORTS, EXTRACT_R } from '../../shared/vip/data';
import { hasFlags, isFfa } from '../survival/look';
import type { CtfScene } from '../flag/flag';
import type { Vec3 } from '../mesh';
import { hookIn } from '../ninja/wind';
import type { Prints } from './prints';
import { pickups } from './pickups';
import { JOINT, turn } from '../rig';
import type { Quat } from '../rig';
import type { Pieces } from './store';
import { FULL } from '../tesla/constants';
import { Verts } from '../verts';
import type { Out } from '../verts';
import { fought } from './buffers';
import { BOSS_TAIL, CLOSE, NEAR, ROVER_MID, ROVER_NEAR, SHIP_MID, SHIP_NEAR } from './constants';
import type { Decor } from './scene';
import type { Session } from './state';
import type { Programs } from './programs';
import { createRgb } from './colour';
import { kit as models } from '../classes/kit';
import { arms } from '../weapons/kit';
import { isChief } from '../guards/state';
import { printsFeet } from '../survival/crawler/kin';
import { brood, landed } from '../survival/kit';
import { dyedGold } from '../uprising/gold/gold';

/** The frame's vertices and pieces, written each frame into what the last one left (verts.ts, store.ts). */
export interface Fill {
  /** The frame's vertices as written. */
  v: Verts;
  /** The frame's pieces of the store (store.ts), drawn after its own vertices. */
  pieces: Pieces;
  /** The own body's pieces of the store (the Hunter's armour and harpoon), drawn with the body. */
  bodyPieces: Pieces;
  /** The map's own pieces that change in a match (Decor.weak): lit as the map, by its program, not as the bodies. */
  mapPieces: Pieces;
  /** The frame's pieces and vertex ranges drawn with a glow: the glory kill's pulse (Gp) and the double damage's red (Fu), each 0 or 1. */
  /** Each piece's power-up flash, fury and gold (the champion's, Session.gilded), when it has one. */
  glowPieces: (readonly [gp: number, fu: number, au: number] | undefined)[];
  glowRanges: [a: number, b: number, gp: number, fu: number, au: number][];
  /** Each player of the crowd's own vertices and pieces, SPAN numbers a player (prey/spans.ts). */
  spans: number[];
  /** The players drawn this frame: the others, and the own one when he is seen from outside. */
  crowd: PlayerState[];
  /** The colour of the own player, undefined when he has none. */
  own: string | undefined;
  /** Where the glowing things start in `v`: after the last thing that casts a shadow. */
  beamAt: number;
  /** Where the own body starts in `v`. */
  bodyAt: number;
  /** Writes the frame's vertices, those of the runners on `S.runners` posed by the time `dt`. */
  run: (
    eye: Vec3,
    fwd: Vec3,
    yaw: number,
    pitch: number,
    others: PlayerState[],
    colors: ReadonlyMap<number, string>,
    fx: Effects,
    body: Body | undefined,
    ctf: CtfScene | undefined,
    tracer: Tracer | undefined,
    rovers: Rover[],
    self: PlayerState | undefined,
    more: ((v: Out, pieces: Pieces) => void) | undefined,
    now: number,
    dt: number,
    prints: Prints | undefined,
    /** The frame's view and projection. */
    vp: Float32Array,
  ) => void;
}

/** Each mix of the power-up flash, the fury and the gold (glowPieces), made once: no array a frame. */
const LIT = Array.from({ length: 8 }, (_, b) => [b & 1, (b >> 1) & 1, b >> 2] as const);

export const createFill = (world: World, d: Decor, S: Session, P: Programs): Fill => {
  /** The map's rovers' own look (Landfall's buggy), else the moon's. */
  const look = d.car;
  /** Each rover's wheels: the angle they have rolled to, and where the rover was last frame. */
  const spins: number[] = [];
  const was: ([number, number] | undefined)[] = [];
  const dust = arms.createDust();
  const burns = arms.createBurns();
  /** The night's fort: its guards' bodies stay, the garrison finds them (shared/infiltration/match.ts) and the player must see where they lie (the user, 2026-12-31). */
  const fort = world.def.scenery === 'fort';
  // Seraphfall's embers and feathers (seraph-sky/motes.ts), which its chunk brings.
  const motes = d.motes?.(world.def);
  // The landing's barges (assault/barge/), which its map's chunk brings.
  const sail = d.barges?.(world.def);
  // The Dictator's lightning (boss/storm/), which the palace's chunk brings; the Jarl's marks (boss/jarl/), his den's; the Dreadnought's (boss/dread/), its yard's; Kazehime's winds (boss/kaze/), her nave's.
  const storm = d.storm?.(world);
  // His shell of stones and his balls of energy (boss/shell/), which it brings too.
  const shell = d.shell?.(world);
  const rgb = createRgb();
  // Only the city has traffic (city/traffic.ts), which Highline's chunk brings.
  const drive = (world.def.scenery ? undefined : d.traffic?.(world.def)) ?? (() => {});
  // Survival's crawlers and zombies (survival/horde.ts), once their chunk is in: none elsewhere.
  const hordeOf = landed(() => brood.createHorde?.(world));
  const v = new Verts();
  if (fought(world.def)) {
    // As much as the GPU's (BOSS_TAIL): no frame of a boss's fight copies the last ones' vertices over.
    v.room(BOSS_TAIL / 4);
  }
  const F: Fill = {
    v,
    pieces: [],
    bodyPieces: [],
    mapPieces: [],
    glowPieces: [],
    glowRanges: [],
    spans: [],
    crowd: [],
    own: undefined,
    beamAt: 0,
    bodyAt: 0,
    run: (
      eye,
      fwd,
      yaw,
      pitch,
      others,
      colors,
      fx,
      body,
      ctf,
      tracer,
      rovers,
      self,
      more,
      now,
      dt,
      prints,
      vp,
    ) => {
      const { v, pieces, bodyPieces, glowPieces, glowRanges, spans } = F;
      const { runners } = S;
      // The own player, seen from outside his head, is one of the crowd.
      // With his own body in view too he is posed, for whom he has hold of, and not drawn.
      const cast = self ? [...others, self] : others;
      const crowd = body ? others : cast;
      F.crowd = crowd;
      // A picture's runner moves on by its own time (poseDt); the scene's drops and dust wait.
      const step = S.posing ? S.poseDt : dt;
      // The landing's clock, which tells the runners riding a barge (gait/deck.ts).
      setLanding(ctf?.landing, ctf?.lanes);
      arms.animate(runners, cast, step, world, tracer, rovers, S.builds, S.looks, body?.me);
      if (!S.posing && !S.trying) {
        const mine = self ?? body?.me;
        burns.step(runners, cast, step, mine, fort ? id => id !== mine?.id : undefined);
      }
      // Each footfall since the last frame, of the others and of the own body, into the soil.
      if (prints && !S.posing && !S.trying) {
        for (const [id, r] of runners) {
          if (printsFeet(id)) {
            prints.feed(r.gait.plant);
          }
        }
        if (body) {
          prints.feed(body.plant);
        }
      }
      drive(v, eye, fwd, Date.now() / 1000, pieces);
      // The spent batteries and capsules falling to the floor.
      arms.fall(dt);
      arms.drawDrops(v);
      // A deathmatch has no flag base either, nor the caves (the user, 2026-12-29: a white ring where he wakes).
      (isFfa() || world.def.caves ? [] : (ctf?.bases ?? [])).forEach((at, team) =>
        base(v, at, teamRgb(team), now),
      );
      if (ctf?.zone) {
        zoneRing(v, ctf.zone.at, ctf.zone.holder, teamRgb, now);
      }
      if (ctf?.points?.length) {
        pointRings(v, world, ctf.points, teamRgb, now);
      }
      if (ctf?.extract) {
        zoneRing(v, ctf.extract, ESCORTS, teamRgb, now, EXTRACT_R);
      }
      pickups(v, ctf, now, pieces);
      more?.(v, pieces);
      // The rovers, then the ships: of each kind the first half of the map's are red's, the others
      // blue's. The wheels turn by the way the rover went along its nose since the last frame.
      const cars = rovers.filter(r => !r.ship);
      const ships = rovers.filter(r => r.ship);
      cars.forEach((r, i) => {
        if (vacant(r)) {
          was[i] = undefined;
          return;
        }
        const last = was[i];
        spins[i] = (spins[i] ?? 0) + (last ? arms.rolled(...last, r) : 0);
        was[i] = [r.x, r.z];
        const d = Math.hypot(r.x - eye[0], r.y - eye[1], r.z - eye[2]);
        arms.rover(
          v,
          r,
          world,
          spins[i],
          teamRgb(+(i >= cars.length / 2)),
          d < ROVER_NEAR * S.reach ? 2 : +(d < ROVER_MID * S.reach),
          i,
          look,
        );
      });
      ships.forEach((r, i) => {
        if (vacant(r)) {
          return;
        }
        const d = Math.hypot(r.x - eye[0], r.y - eye[1], r.z - eye[2]);
        arms.craft(
          v,
          r,
          teamRgb(+(i >= ships.length / 2)),
          now,
          d < SHIP_NEAR * S.reach ? 2 : +(d < SHIP_MID * S.reach),
          cars.length + i,
        );
      });
      // The dust off their wheels is smoke: it casts nothing wherever it is in the list.
      dust.update(cars, world, dt, eye);
      dust.draw(v);
      motes?.(v, eye, fwd, now);
      sail?.(v, eye, fwd, ctf?.landing, now, pieces, ctf?.lanes, ctf?.holder, ctf?.leader);
      d.held?.(pieces, ctf?.holder);
      if (!S.posing) {
        d.laid?.(v, pieces, eye, now, ctf?.caves, ctf?.rackSet);
      }
      d.search?.pieces(pieces, ctf?.pools);
      d.weak?.pieces(F.mapPieces, S.posing ? undefined : ctf?.weak, eye, now);
      if (shell && !S.posing) {
        shell.solids(pieces, now, ctf?.duel);
      }
      // A carried flag is strapped to its carrier's chest.
      const chests = new Map<number, [Vec3, Quat]>();
      const own = colors.get(body?.id ?? self?.id ?? -1);
      F.own = own;
      glowRanges.length = 0;
      glowPieces.length = 0;
      spans.length = 0;
      const horde = hordeOf();
      horde?.begin(crowd, self, eye);
      for (const p of crowd) {
        // A crawler, drawn here in place of the xeno it plays as, or the body a zombie rose
        // from. Without the chunk it shows as that xeno: no one is killed by what he can't see.
        const start = v.length;
        const firstPiece = pieces.length;
        if (horde?.takes(v, p)) {
          spans.push(p.id, start, v.length, firstPiece, pieces.length);
          continue;
        }
        const flash =
          !S.posing &&
          S.keen &&
          !p.down &&
          !p.lock &&
          p.hp <= GLORY_HP &&
          colors.get(p.id) !== own &&
          // No glory kill takes him in the caves (the user, 2026-12-31).
          !(world.caves && isChief(p.id));
        const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
        const r = runners.get(p.id)!;
        r.away = d;
        const s = arms.soldier(
          v,
          r,
          rgb(colors.get(p.id) ?? '#888'),
          d < CLOSE * S.reach ? 3 : +(d < NEAR * S.reach),
          world.def.helmets,
          !!world.def.armor,
          pieces,
        );
        horde?.wears(p, s, runners.get(p.id)!, pieces);
        spans.push(p.id, start, v.length, firstPiece, pieces.length);
        const gold = S.gilded.has(p.id) && !dyedGold(r.look);
        if (flash || p.fury || gold) {
          // A champion's armour pieces alone in gold (Draw.g, the user, 2026-12-19); the whole of
          // a xeno, who wears none, else nothing of it would show it. A Hunter's bands of
          // armour are drawn in the stream: their floats are his runner's `gilt` (hunterRig()).
          const r = runners.get(p.id)!;
          const role = r.look?.role;
          const whole = gold && role === ROLE.XENO;
          const bare = LIT[+flash | (+!!p.fury << 1) | (+whole << 2)];
          const lit = LIT[+flash | (+!!p.fury << 1) | (+gold << 2)];
          const glows = flash || p.fury || whole;
          let at = start;
          if (gold && role === ROLE.HUNTER && r.gilt) {
            for (let i = 0; i < r.gilt.length; i += 2) {
              const [a, b] = [r.gilt[i], r.gilt[i + 1]];
              if (glows && a > at) {
                glowRanges.push([at, a, ...bare]);
              }
              if (b > a) {
                glowRanges.push([a, b, ...lit]);
              }
              at = b;
            }
          }
          if (v.length > at && glows) {
            glowRanges.push([at, v.length, ...bare]);
          }
          for (let i = firstPiece; i < pieces.length; i++) {
            glowPieces[i] = pieces[i].g ? lit : bare;
          }
        }
        if (s) {
          // A space suit's pack is on the back: the flag is strapped on the pack, further back.
          const [c, q] = [s.pos[JOINT.CHEST], s.rot[JOINT.CHEST]];
          const back = world.def.helmets ? turn(q, [0, 0, arms.PACK.r[2] * 2]) : [0, 0, 0];
          chests.set(p.id, [[c[0] + back[0], c[1] + back[1], c[2] + back[2]], q]);
        }
      }
      horde?.end(v, step);
      // Survival, deathmatch and king of the hill have no flag: they stay home, unseen.
      (hasFlags() ? (ctf?.flags ?? []) : []).forEach(f =>
        flag(v, f, teamRgb(f.team), now, f.by && chests.get(f.by.id)),
      );
      tracer?.solids(v);
      horde?.solids(v);
      // The own hands trail the look (Effects.hand): the body is posed with it, the sickle too.
      // The menus' and the demo pages' lenses carry no hands: they hold still.
      const [hy, hp, hr] = fx.hand ?? [0, 0, 0];
      body?.whirl(v, eye, yaw + hy, pitch + hp);
      for (const p of crowd) {
        const { hook, reel } = runners.get(p.id)!;
        if (hook && hookIn(p)) {
          models.ninja.whirling(v, p, reel, hook.swing, eye, false, world);
        }
      }
      // What glows casts nothing: it comes after the last thing that casts a shadow.
      F.beamAt = v.length;
      horde?.ichor(v, eye);
      tracer?.draw(v, eye);
      // A portrait's frame has no match to read.
      if (storm && !S.posing) {
        storm(v, eye, now, ctf?.duel, pieces);
      }
      if (shell && !S.posing) {
        shell.glows(v, eye);
      }
      if (!S.posing) {
        d.weak?.glow(v, now);
      }
      let full = FULL;
      for (const p of crowd) {
        const r = runners.get(p.id);
        if (r?.shock) {
          const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
          const lod = full-- > 0 ? (d < CLOSE * S.reach ? 3 : +(d < NEAR * S.reach)) : 0;
          arms.electrocute(v, eye, r, lod);
        }
        r?.trail.draw(v);
        if (r?.hook && hookIn(p)) {
          models.ninja.streak(v, p, r.reel);
        }
      }
      body?.whirl(v, eye, yaw + hy, pitch + hp, true);
      F.bodyAt = v.length;
      bodyPieces.length = 0;
      body?.chain(tracer?.chain(body.id));
      body?.draw(
        v,
        eye,
        yaw + hy,
        pitch + hp,
        fx.roll + hr,
        rgb(colors.get(body.id) ?? '#888'),
        bodyPieces,
        vp,
      );
      if (body) {
        // Where its hands are: their skin's grain is drawn on them (VERT's `Hh`).
        P.uni('uniformMatrix4fv', 'Hh', false, body.palms);
      }
    },
  };
  return F;
};
