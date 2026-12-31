import { SOUND } from '../sfx/sounds';
import { WEAPON } from './input';
import type { Controls } from './input';
import type { PlayerState } from '../../shared/types';
import type { Renderer } from '../render';
import type { createAudio } from '../sfx/audio';
import type { createHud } from '../hud/create';
import { GUN_FOV, SCOPE_FOV, SCOPE_IN } from './constants';

/** What the Hunter's visions need: the match's parts they read and drive. */
export interface VisionDeps {
  audio: ReturnType<typeof createAudio>;
  hud: ReturnType<typeof createHud>;
  ctl: Controls;
  /** A player's team, from the roster. */
  team: (id: number) => number | undefined;
  /** Whether a player of the roster is a xeno. */
  beast: (id: number) => boolean;
  /** Whether a player fires the Hunter's harpoon. */
  hunter: (id: number) => boolean;
}

/**
 * The Hunter's special views (thermal, alien scan) and his harpoon's scope, with their sounds
 * (the user, 2026-11-23): the heartbeat and the static under a vision, the cannon's hum.
 */
export const createVision = ({ audio, hud, ctl, team, beast, hunter }: VisionDeps) => {
  /** The zoom of the harpoon's or the crossbow's scope or the yumi's sight, 0 out to 1 in. */
  let scope = 0;
  /** Whose zoom it is, kept while it eases out: a bunker's gun's, with no overlay, or the scope's. */
  let gun = false;
  /**
   * The Hunter's view of the last frame, for the flash of a switch; and, under a special view, the
   * heart and the failing radio (the user, 2026-11-23).
   */
  let viewed = 0;
  const [heart, hiss] = [audio.loop(SOUND.HEARTBEAT), audio.loop(SOUND.STATIC)];
  /** The shoulder cannon's hum while it tracks a foe, before the lock. */
  const seek = audio.loop(SOUND.HUNTER_SEEK);
  return {
    get scope() {
      return scope;
    },
    /** The scope is far enough in to show its overlay and to draw the view without the body. */
    get scoped() {
      return scope > 0.5 && !gun;
    },
    /** The field of view's change at full zoom, degrees. */
    get fov() {
      return gun ? GUN_FOV : SCOPE_FOV;
    },
    /** The Hunter's vision of this frame: 0 none, 1 thermal, 2 alien scan; the renderer shows it. */
    frame(rd: Renderer | undefined, others: PlayerState[], youTeam: number) {
      const hunterMode = ctl.hunter ? ctl.vision : 0;
      const hunterTargets = others.filter(
        p =>
          team(p.id) !== youTeam &&
          !p.down &&
          // Thermal shows the humans (marines, ninjas, astronauts), the alien scan the xenos
          // (the user, 2026-11-23); neither shows another Hunter.
          (hunterMode === 1 ? !beast(p.id) && !hunter(p.id) : hunterMode === 2 && beast(p.id)),
      );
      // The thermal view shows the xenos cold, all in blue (the user, 2026-11-23).
      const cold =
        hunterMode === 1
          ? others.filter(p => team(p.id) !== youTeam && !p.down && beast(p.id))
          : [];
      rd?.hunterVision(hunterMode, hunterTargets, cold);
      return hunterMode;
    },
    /** The scope's zoom and the visions' sounds, once the view is known (`third`: seen from outside). */
    scoping(
      hunterMode: number,
      me: PlayerState | undefined,
      third: boolean,
      driving: boolean,
      dt: number,
      tracking: boolean,
      mounted = false,
    ) {
      // On a bunker's gun the right button or G zooms, for every class (the user, 2026-12-23).
      ctl.mounted = mounted && !!me && !me.down && !third;
      // The Hunter's harpoon and the ninja's yumi (the user, 2026-12-01): the gun's slot of their own
      // arsenal; the ninja's crossbow (2026-12-31).
      const crossbow = ctl.weapon === WEAPON.ROCKET && !ctl.hunter;
      ctl.canScope =
        !!me &&
        ctl.own &&
        (crossbow || ctl.weapon === WEAPON.GUN) &&
        !third &&
        !driving &&
        !me.down &&
        !me.lock &&
        !me.wield &&
        !me.rifled &&
        !me.flaked &&
        !!me.rocketed === crossbow &&
        !me.railed &&
        !me.fists &&
        ((crossbow ? me.rockets : me.ammo) ?? -1) >= 0;
      if (!ctl.canScope && !ctl.mounted) {
        ctl.scoped = false;
      }
      if (ctl.scoped) {
        gun = ctl.mounted;
      }
      // The harpoon's scope eases in over SCOPE_IN s and out twice as fast; its overlay and the slower
      // look come with the zoom's second half.
      scope = Math.max(0, Math.min(1, scope + (ctl.scoped ? dt / SCOPE_IN : (-2 * dt) / SCOPE_IN)));
      const alive = !!me && !me.down;
      hud.hunterVision(
        ['', 'THERMAL', 'ALIEN SCAN'][hunterMode],
        scope > 0.5 && !gun,
        ctl.hunter && alive,
        // The crossbow has the harpoon's crosshair, the yumi its sight's bead and ring.
        !ctl.hunter && !me?.rocketed,
      );
      if (hunterMode != viewed && alive) {
        audio.play(SOUND.HUNTER_FLASH, undefined, -2);
      }
      viewed = hunterMode;
      const special = hunterMode > 0 && alive && !third;
      heart.set(special ? 1 : 0, 1);
      seek.set(tracking ? 0.6 : 0, 1);
      hiss.set(special ? 0.32 : 0, 1);
      // The music gives way to the visions' bed, the heartbeat and the static (the user, 2026-11-23).
      audio.hush(special);
    },
  };
};
