// The bots' errands at Landfall's bunker (the user, 2026-11-29: as on Tranquility, but not all the
// time): on foot down a forest path to its console, no ship. At most one bot a team, the nearest
// to the console of its bots that are up and carry no flag, once SORTIE_AFTER has passed: sent to
// cancel the other team's flash while it counts down, and to arm the flash only while its team is
// not ahead on the score. It keeps guard at the console while its own team's flash counts down.
// None to arm a button its team has used, none for a xenomorph (the user, 2026-12-11: armable()).
import { modeOf } from '../mode';
import { PHASE, armable, inside, presses } from '../station';
import type { StationDef } from '../station';
import type { Errand } from '../sortie';
import type { Room } from '../room';
import { SORTIE_AFTER } from './shared';
import type { Player } from './shared';

export const bunkerErrands = (
  room: Room,
  players: Player[],
  def: StationDef,
): Map<number, Errand> => {
  const out = new Map<number, Errand>();
  const { phase, team: armed, used } = room.station;
  const mode = modeOf(room.rules.mode);
  const [px, , pz] = def.post[0];
  for (const team of [0, 1]) {
    const over = room.ctf.over;
    const late = room.ctf.elapsed() > SORTIE_AFTER;
    const behind = room.ctf.score[team] <= room.ctf.score[1 - team];
    const want =
      !over &&
      late &&
      ((phase === PHASE.READY && behind && armable(used, team, mode)) ||
        (phase === PHASE.ARMED && armed !== team && presses(team, mode)));
    const guard = !over && phase === PHASE.ARMED && armed === team;
    const able = (p: Player) =>
      !!p.bot && p.info.team === team && !p.state.down && room.ctf.carrying(p.info.id) < 0;
    const far = (p: Player) => (p.state.x - px) ** 2 + (p.state.z - pz) ** 2;
    let runner = players.find(p => p.info.id === room.pilots[team] && able(p));
    if (!runner && want) {
      runner = players.filter(able).sort((a, b) => far(a) - far(b))[0];
    }
    const there = runner && inside(def, runner.state.x, runner.state.y, runner.state.z);
    if (!want && !(guard && there)) {
      runner = undefined;
    }
    room.pilots[team] = runner ? runner.info.id : -1;
    if (runner) {
      out.set(runner.info.id, { def, team, go: want ? 'press' : 'guard' });
    }
  }
  return out;
};
