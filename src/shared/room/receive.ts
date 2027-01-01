import { armLander } from '../assault/arms';
import { rankFrom } from '../rank/ladder';
import { isDeathmatch, sidearm } from '../deathmatch';
import { MAPS } from '../maps';
import { revoltMaps } from '../revolt/registry';
import { SOME_MODES, modeOf, playsOn } from '../mode';
import { decodeInput } from '../protocol/input';
import { parseText } from '../protocol/text';
import type { ClientText } from '../protocol/text';
import { ROLE, kitOf } from '../kit';
import { humanRole, isSurvival } from '../survival';
import type { Conn } from '../types';
import { chosen } from './shared';
import type { Room } from '../room';

/** The frames a peer sends: its join, the host's map, the bot it watches, its looks, its inputs. */
export const receiving = {
  /** A text (JSON) or binary frame from a peer. */
  receive(this: Room, conn: Conn, data: string | ArrayBuffer): void {
    const p = this.peers.get(conn);
    if (typeof data === 'string') {
      // A commander's order, buy, drop, ready or Tab (tactics/hook.ts): the mode's, not the room's.
      if (p && this.tactics?.text(p.info.id, data)) {
        return;
      }
      const msg = parseText<ClientText>(data);
      if (p === null && msg?.t === 'join') {
        this.join(conn, msg.name, msg);
      } else if (
        p &&
        msg?.t === 'map' &&
        !this.rules.lockMap &&
        p === this.host() &&
        (Object.hasOwn(MAPS, msg.map) ||
          (Object.hasOwn(SOME_MODES, msg.map) &&
            playsOn(modeOf(this.rules.mode), msg.map) &&
            // A host without its maps keeps the map played (local/index.ts loads them before the pick comes here).
            !!revoltMaps()))
      ) {
        this.next = msg.map === this.mapName ? undefined : msg.map;
        this.roster();
      } else if (p && msg?.t === 'watch') {
        p.watch = typeof msg.id === 'number' ? msg.id : undefined;
      } else if (p && msg?.t === 'body') {
        // It changes at once, and the roster tells everyone; the class is the next step's. In a
        // ranked room (conquest) the class is kept for a whole match (the user, 2026-12-16): a new
        // one is taken on the end screen alone, and ignored while a match is on; the looks (body,
        // tone, hair) change at any time. The next match's start puts everyone back at a spawn
        // with the new class's weapons (restart()).
        const { id, name, team, color, perks, trait } = p.info;
        let rank = p.info.rank;
        const pick = chosen(msg);
        if (this.ctf.over) {
          // The profile's new rank gives the new loadout at the next spawn (the user, 2026-12-16).
          if (msg.rank !== undefined && !this.ctf.caves) {
            rank = rankFrom(msg.rank);
          }
        } else if (this.rules.ranked) {
          delete pick.role;
          if (p.info.role !== undefined) {
            pick.role = p.info.role;
          }
        }
        // The region bonuses are the join's, for the whole stay.
        const info = {
          id,
          name,
          team,
          color,
          ...pick,
          rank,
          ...(perks ? { perks } : {}),
          ...(trait ? { trait } : {}),
        };
        if (isSurvival(this.rules)) {
          info.role = p.bot ? ROLE.XENO : humanRole(info.role);
        }
        if (JSON.stringify(info) !== JSON.stringify(p.info)) {
          // Nothing goes over between the ninja's crossbow and the shotgun and the launcher whose
          // fields it has (crossbow/constants.ts): his bolts would read as a flak shotgun.
          const [from, to] = [p.info.role, info.role];
          if (from !== to && (from === ROLE.NINJA || to === ROLE.NINJA)) {
            Object.assign(p.state, { flak: -1, shells: 0, rockets: -1, tubes: 0, reload: 0 });
          }
          // The marine's pistol does not go over to another class as its own gun.
          if (isDeathmatch(this.rules) && info.role !== p.info.role && !p.state.down) {
            Object.assign(p.state, sidearm(info.team, kitOf(info.role, this.world.def)));
          }
          // Nor do the landing's weapons: the new class's instead (assault/arms.ts).
          if (
            this.ctf.assault &&
            !this.rules.ranked &&
            info.role !== p.info.role &&
            !p.state.down
          ) {
            armLander(p.state, kitOf(info.role, this.world.def));
          }
          p.info = info;
          this.roster();
        }
      }
      return;
    }
    const input = p && decodeInput(data);
    // A hero his squad's bot plays (Player.driven false) takes no input of his page's.
    if (input && p.driven !== false) {
      this.den?.rouse(this, input.keys);
      this.apply(p, input);
    }
  },
};
