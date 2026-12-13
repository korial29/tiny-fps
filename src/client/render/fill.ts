import { fury, plate } from '../boons';
import { GLORY_HP } from '../../shared/constants/health';
import type { PlayerState, Rover } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Body } from '../body/types';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import { base, flag, teamRgb } from '../flag/flag';
import { isFfa, isNeutral } from '../survival/look';
import type { CtfScene } from '../flag/flag';
import type { Vec3 } from '../mesh';
import { hookIn } from '../ninja/wind';
import type { Prints } from './prints';
import { battery, cell, kit, racks, vest } from './props';
import { JOINT, turn } from '../rig';
import type { Quat } from '../rig';
import type { Pieces } from './store';
import { FULL } from '../tesla/constants';
import { Verts } from '../verts';
import type { Out } from '../verts';
import { CLOSE, NEAR, ROVER_MID, ROVER_NEAR, SHIP_MID, SHIP_NEAR } from './constants';
import type { Decor } from './scene';
import type { Session } from './state';
import type { Programs } from './programs';
import { createRgb } from './colour';
import { kit as models } from '../classes/kit';
import { arms } from '../weapons/kit';
import { KIND } from '../../shared/survival/crawler/data';
import { takenBy } from '../survival/rise/taken';
import { kindOf, printsFeet } from '../survival/crawler/kin';
import { crawler, headOf } from '../survival/crawler/model';
import { createBursts } from '../survival/burst/burst';
import { createSplashes } from '../survival/burst/splash';
import { HELMET_FIT, HUNTER_FIT } from '../survival/crawler/data';
import type { Fit } from '../survival/crawler/data';
import { ROLE } from '../../shared/kit';

/** The frame's vertices and pieces, written each frame into what the last one left (verts.ts, store.ts). */
export interface Fill {
  /** The frame's vertices as written. */
  v: Verts;
  /** The frame's pieces of the store (store.ts), drawn after its own vertices. */
  pieces: Pieces;
  /** The own body's pieces of the store (the Hunter's armour and harpoon), drawn with the body. */
  bodyPieces: Pieces;
  /** The frame's pieces and vertex ranges drawn with a glow: the glory kill's pulse (Gp) and the double damage's red (Fu), each 0 or 1. */
  glowPieces: ([gp: number, fu: number] | undefined)[];
  glowRanges: [a: number, b: number, gp: number, fu: number][];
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
    more: ((v: Out) => void) | undefined,
    now: number,
    dt: number,
    prints: Prints | undefined,
    /** The frame's view and projection. */
    vp: Float32Array,
  ) => void;
}

export const createFill = (world: World, d: Decor, S: Session, P: Programs): Fill => {
  /** The map's rovers' own look (Landfall's buggy), else the moon's. */
  const look = d.car;
  /** Each rover's wheels: the angle they have rolled to, and where the rover was last frame. */
  const spins: number[] = [];
  const was: [number, number][] = [];
  const dust = arms.createDust();
  // Seraphfall's embers and feathers (seraph-sky/motes.ts), which its chunk brings.
  const motes = d.motes?.(world.def);
  const rgb = createRgb();
  // Only the city has traffic (city/traffic.ts), which Highline's chunk brings.
  const drive = (world.def.scenery ? undefined : d.traffic?.(world.def)) ?? (() => {});
  // Survival's crawlers bursting as they die (survival/burst/).
  const [bursts, splashes] = [createBursts(), createSplashes()];
  const F: Fill = {
    v: new Verts(),
    pieces: [],
    bodyPieces: [],
    glowPieces: [],
    glowRanges: [],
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
      const { v, pieces, bodyPieces, glowPieces, glowRanges } = F;
      const { runners } = S;
      // The own player, seen from outside his head, is one of the crowd.
      const crowd = self ? [...others, self] : others;
      F.crowd = crowd;
      // A picture's runner moves on by its own time (poseDt); the scene's drops and dust wait.
      const step = S.posing ? S.poseDt : dt;
      arms.animate(runners, crowd, step, world, tracer, rovers, S.builds, S.looks, body?.me);
      // Each footfall since the last frame, of the others and of the own body, into the soil.
      if (prints && !S.posing) {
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
      // A deathmatch has no flag base either.
      (isFfa() ? [] : (ctf?.bases ?? [])).forEach((at, team) => base(v, at, teamRgb(team), now));
      racks(
        v,
        ctf?.racks,
        ctf?.blades,
        now,
        ctf?.rails,
        ctf?.rifles,
        pieces,
        ctf?.rackSet,
        ctf?.flaks,
        ctf?.rockets,
      );
      ctf?.packs?.forEach(at => kit(v, at, now));
      ctf?.ammo?.forEach(at => cell(v, at, now, ctf.rackSet));
      ctf?.cells?.forEach(at => battery(v, at, now, ctf.rackSet));
      ctf?.vests?.forEach(at => vest(v, at, now, pieces));
      ctf?.furies?.forEach(at => fury(v, at, now));
      ctf?.plates?.forEach(at => plate(v, at, now, pieces));
      more?.(v);
      // The rovers, then the ships: of each kind the first half of the map's are red's, the others
      // blue's. The wheels turn by the way the rover went along its nose since the last frame.
      const cars = rovers.filter(r => !r.ship);
      const ships = rovers.filter(r => r.ship);
      cars.forEach((r, i) => {
        spins[i] = (spins[i] ?? 0) + (was[i] ? arms.rolled(...was[i], r) : 0);
        was[i] = [r.x, r.z];
        const d = Math.hypot(r.x - eye[0], r.y - eye[1], r.z - eye[2]);
        arms.rover(
          v,
          r,
          world,
          spins[i],
          teamRgb(+(i >= cars.length / 2)),
          d < ROVER_NEAR ? 2 : +(d < ROVER_MID),
          i,
          look,
        );
      });
      ships.forEach((r, i) => {
        const d = Math.hypot(r.x - eye[0], r.y - eye[1], r.z - eye[2]);
        arms.craft(
          v,
          r,
          teamRgb(+(i >= ships.length / 2)),
          now,
          d < SHIP_NEAR ? 2 : +(d < SHIP_MID),
          cars.length + i,
        );
      });
      // The dust off their wheels is smoke: it casts nothing wherever it is in the list.
      dust.update(cars, world, dt, eye);
      dust.draw(v);
      motes?.(v, eye, fwd, now);
      // A carried flag is strapped to its carrier's chest.
      const chests = new Map<number, [Vec3, Quat]>();
      const own = colors.get(body?.id ?? self?.id ?? -1);
      F.own = own;
      glowRanges.length = 0;
      glowPieces.length = 0;
      // Each head as the rig posed it this frame, and the crawlers latched on one: drawn after
      // the crowd, on the head their victim's body has (grip.ts).
      const heads = new Map<number, [Vec3, Quat, Fit | undefined]>();
      const latched: [PlayerState, PlayerState, number][] = [];
      for (const p of crowd) {
        // Survival's crawler, the Husk in place of the xenomorph (survival/crawler/), on its
        // victim's face while it is latched; the body a zombie rose from is not drawn twice.
        const kind = kindOf(p.id);
        if (kind === KIND.CRAWLER) {
          // Burst as it died (bursts below): nothing of it lies there.
          if (p.down) {
            continue;
          }
          const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
          // Latched: on its victim's face, the own player's too, seen from outside then
          // (play/victim/death.ts): on him by his own lock, which he knows before the others'
          // states, drawn a little in the past, bring the crawler's.
          const mine = !!self?.lock && self.foe === p.id;
          const prey = mine ? self : p.lock ? crowd.find(q => q.id === p.foe) : undefined;
          const lod = d < CLOSE ? 2 : +(d < NEAR);
          if (prey?.down) {
            // Its victim is dead: it stays on his head, drawn with the body below.
            continue;
          }
          if (prey) {
            latched.push([mine ? { ...p, lock: self.lock } : p, prey, lod]);
            continue;
          }
          crawler(v, p, lod, undefined, false, performance.now() / 1000);
          continue;
        }
        // Nor once that zombie is put down.
        if (takenBy(p, crowd) !== undefined) {
          continue;
        }
        const flash =
          !S.posing && S.keen && !p.down && !p.lock && p.hp <= GLORY_HP && colors.get(p.id) !== own;
        const start = v.length;
        const firstPiece = pieces.length;
        const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
        const s = arms.soldier(
          v,
          runners.get(p.id)!,
          rgb(colors.get(p.id) ?? '#888'),
          d < CLOSE ? 3 : +(d < NEAR),
          world.def.helmets,
          !!world.def.armor,
          pieces,
        );
        if (s) {
          // The Hunter's own bones are his stature's (hunterAt, soldier/hunter.ts, through the weapons' chunk), his turns the rig's.
          const role = runners.get(p.id)!.look?.role;
          const hunter = role === ROLE.HUNTER;
          const at = hunter ? arms.hunterAt[JOINT.HEAD] : s.pos[JOINT.HEAD];
          const helmet = world.def.helmets && role !== ROLE.NINJA && role !== ROLE.XENO;
          heads.set(p.id, [
            [...at],
            s.rot[JOINT.HEAD],
            hunter ? HUNTER_FIT : helmet ? HELMET_FIT : undefined,
          ]);
        }
        if (kind === KIND.ZOMBIE ? !p.down : p.down && runners.get(p.id)!.empty) {
          // Its crawler seated on its head, holding it as it held the man's face: on the body it
          // killed too, from the kill to the rise (the user, 2026-12-13: he watches it all).
          const [at, q, fit] = heads.get(p.id) ?? [];
          const head = { ...headOf(p), joint: at && q && ([at, q] as [Vec3, Quat]), fit };
          crawler(v, p, d < CLOSE ? 2 : +(d < NEAR), head, true, performance.now() / 1000);
        }
        if (flash || p.fury) {
          const lit: [number, number] = [+flash, +!!p.fury];
          if (v.length > start) {
            glowRanges.push([start, v.length, ...lit]);
          }
          for (let i = firstPiece; i < pieces.length; i++) {
            glowPieces[i] = lit;
          }
        }
        if (s) {
          // A space suit's pack is on the back: the flag is strapped on the pack, further back.
          const [c, q] = [s.pos[JOINT.CHEST], s.rot[JOINT.CHEST]];
          const back = world.def.helmets ? turn(q, [0, 0, arms.PACK.r[2] * 2]) : [0, 0, 0];
          chests.set(p.id, [[c[0] + back[0], c[1] + back[1], c[2] + back[2]], q]);
        }
      }
      splashes.update(step);
      bursts.frame(crowd, heads, at => splashes.burst(at, world));
      for (const [p, prey, lod] of latched) {
        const [at, q, fit] = heads.get(prey.id) ?? [];
        const head = { ...headOf(prey), joint: at && q && ([at, q] as [Vec3, Quat]), fit };
        crawler(v, p, lod, head, false, performance.now() / 1000);
      }
      // Survival has no flag: they stay home, unseen.
      (isNeutral() ? [] : (ctf?.flags ?? [])).forEach(f =>
        flag(v, f, teamRgb(f.team), now, f.by && chests.get(f.by.id)),
      );
      tracer?.solids(v);
      splashes.solids(v);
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
      splashes.ichor(v, eye);
      tracer?.draw(v, eye);
      let full = FULL;
      for (const p of crowd) {
        const r = runners.get(p.id);
        if (r?.shock) {
          const d = Math.hypot(p.x - eye[0], p.z - eye[2]);
          const lod = full-- > 0 ? (d < CLOSE ? 3 : +(d < NEAR)) : 0;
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
