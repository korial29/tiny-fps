// Wire format.
// Text frames carry rare JSON messages (join, map, roster, full, end, frag).
// Binary frames carry the hot path: inputs (client → host) and snapshots (host → client).
//
// Input, 12 bytes: [type u8 = MSG_INPUT][seq u16][keys u16][yaw u16][pitch i16][view u16][frac u8]
//   yaw in 65536ths of a turn, decoded in [0, 2π); pitch in 1/10000 rad; view is the host tick
//   the others were drawn at, in 1/256 tick: integer part u16, then frac u8 (0 when absent).
//   keys is a u16: KEY bits 0 to 15 (forward, back, left, right, jump, sprint, dash, crouch, fire, blade, special, rail, reload, rifle, use, fists).
// Snapshot: [type u8 = MSG_SNAPSHOT][tick u16][players u8][rovers u8], the rovers 0 on a map
//   without any. Then players × 81 bytes:
//   [id u8][x f32][y f32][z f32][vx f32][vy f32][vz f32][edge f32]
//   [yaw u16][pitch i16][ack u16][mode u8][t u8][dash u8][timers u8][stun u8]
//   [gun u24][shots u8][hits u8][swing u8][lost u8][charge u8][lock u8][foe u8][pushes u8][exec u8]
//   [rail u8][railing u8][slow u8][mag u8][cap u8][reload u8][rifle u8][clip u8][heat u8][nade u8]
//   [side u8][sideMag u8][daze u8][flak u8][shotgun u8]
//   [tow u8][biteX i16][biteY i16][biteZ i16][rockets u8][volley u8][tuck u8][draw u8][ram u8]
//   [bloom u8][rest u8]
//   mode: bits 0-2 MODE (its high bit is bit 6 of foe: the xeno's CLING), bits 3-5 wall (SIDE), bit 6 jumps left, bit 7 the low bit of the dashes left
//   (its high bit is bit 4 of foe: a ninja chains three)
//   dash: bits 0-5 the dash timer, bits 6-7 the high bits of the tackler's id (see stun)
//   timers: bits 0-2 coyote ticks, bits 3-5 jump buffer ticks, bit 6 jump held, bit 7 dash held
//   stun: bits 0-5 the stumble ticks left after a tackle, bits 6-7 the low bits of the id of the
//   player who tackled (`by`, 4 bits in all: ids go to 15; 0 when the stumble is over)
//   The floats are the host's float32 state, exact (see move in physics.ts), and with the rest
//   they are all a move needs to continue from. ground comes from the mode; ev and fall (what the
//   animation reads) are not sent, they read 0.
//   gun, 24 bits, big-endian: bits 0-2 hp (its fourth bit is bit 5 of foe, its fifth bit 7 of ram), bits 3-5 cool (ticks to the next shot; its high bit is bit
//   7 of railing: the pistol cools for 15, GUN_COOLDOWN), bits 6-12 ammo
//   (127: no gun), bits 13-19 down (ticks left lying, 0 when up), bit 20 rack (inside the circle of
//   the team's rack), bit 21 blade (has the katana), bit 22 wield (the katana is in hand), bit 23 zap
//   (the stumble is a katana's shock). shots and hits are the wrapping counters of the shots fired
//   and the hits landed (a plasma ball or a cut).
//   swing: bits 0-5 the ticks left in the katana's swing (the seventh is bit 7 of mag: a halberd's is longer), bits 6-7 the low two bits of its cut (CUT).
//   lost: bits 0-2 the LIMB a katana's cut took off when it put him down (once up NONE, or a living xeno's burst arm), bit 3 the
//   high bit of the cut (a special), bits 6-7 the armour's low bits (its high ones are bits 4-5 of mag: SUPER_ARMOR at most). charge: bits 0-5 the ticks FIRE has been held with the gun, bits 6-7 the shots left in the pistol's burst (`burst`),
//   or, with the katana in hand, which has none, bit 6 the next cut asked for (`chain`), and
//   with no swing under way bits 0-5 the guard (`guard`);
//   with the ninja's throwing weapons, the ticks of a throw's wind-up and what it throws (ninja/throw.ts):
//   a bomb's held charge goes on to BOMB_CHARGE (48 ticks, within bits 0-5), bit 6 a smoke bomb, bit 7
//   (LOOSE_MARK) once let go, its whip counted down in cool (7 ticks at most, in its 3 bits);
//   while down (when it is 0: no weapon) the fall instead (`fell`: bits 5-6 the FALL, bits 0-4 the
//   way the hit went, in 32nds of a turn; bit 7 `shred`).
//   lock: the ticks left in a saber lock; foe: bits 0-3 the id locked with, bit 4 the high bit of the
//   dashes left, bit 5 the high bit of hp, bit 6 the high bit of the mode, bit 7 FIRE held at the
//   last step (`pressed`); pushes: the FIRE presses in the lock; exec: bit 0 the high
//   bit of lock, bits 1-5 a zombie's `rise` in RISE_STEP ticks, rounded up, bits 6-7 `exec` (a
//   katana's glory kill, EXEC).
//   rail: the rail gun's ticks of lightning plus one (0: no rail gun);
//   railing: bit 0 railed (it is in hand), bit 1 inRail (inside the circle of the rail rack), bit 2
//   zapping (its bolt went out), bit 3 rifled (the laser rifle in hand), bit 4 inRifle, bit 5 hot (overheated),
//   bit 6 USE held (the third bit of `held`: the timers byte is full); slow: the ticks left drained by the bolt. Bit 4 of lost: fried; bit
//   5: heavy (the katana's charged cut let go). charge is the katana's too, held at a cut's top.
//   mag: bits 0-3 the shots in the gun's battery (GUN_MAG), bits 4-5 the armour's high bits, bit 6 a double damage runs (`fury`, 1), bit 7 the seventh bit of swing; cap: the ticks in the rail gun's capsule; reload: the ticks
//   left swapping the one in hand (bits 0-6), bit 7: fists selected; rifle: the laser rifle's rounds plus one (0: none); clip: its cell;
//   heat: the rail gun's heat (HEAT_MAX at most). nade: bits 0-5 the ticks before the rifle's
//   launcher fires again (`lob`), bits 6-7 its grenades left (`nades`). side: bits 0-6 the Hunter's
//   pistol's shots plus one (0: none), bit 7 `sided` (it is in hand); sideMag: its battery; daze:
//   the ticks left dazed by a melee hit (DAZE_TICKS). flak: the flak shotgun's shells carried plus
//   one (0: none; those in its barrels included), the ninja's crossbow's bolts carried; shotgun: bits 0-1 the shells in its barrels
//   (`shells`), bit 2 `flaked` (it is in hand), bit 3 `inFlak` (inside the circle of a flak rack),
//   bit 4 `laden` (carries a flag), bit 5 `rocketed`, bit 6 `inRocket`, bit 7 `tight` (the rocket
//   launcher's). tow and the bite, in 1/32 m: the ninja's grapple (ninja/grapple.ts). rockets: bits
//   0-4 the rockets carried plus one (0: no launcher), the ninja's crossbow's magazine, bits 5-7 the barrels loaded (`tubes`); volley:
//   bits 0-5 `loading`, bits 6-7 what they are loaded with (VOLLEY). tuck: the ticks left in which a landing from a big
//   drop rolls (ROLL_WINDOW; MODE.ROLL and MODE.HARD go in the mode's four bits, their time in t).
//   draw: the ticks before the weapon put away for a parkour move fires again (gun/stow.ts).
//   ram: bits 0-5 the ticks before the player may bump again (BUMP_COOLDOWN), bit 6 `bump` (the
//   stumble is a bump's: his hands stop; tackle.ts), bit 7 the fifth bit of hp (16: a ranked
//   xeno's, conquest). bloom: how open the aim is from shots fired
//   fast (BLOOM_MAX at most; gun/spread.ts). rest: the ticks left resting after a saber lock
//   (LOCK_REST; constants/blade.ts).
//   Then the rovers, rovers × 57 bytes, in the order of WorldDef.rovers then WorldDef.ships:
//     [x f32][y f32][z f32][vx f32][vy f32][vz f32][yaw f32][pitch f32][roll f32][wy f32][wp f32]
//     [wr f32][steer f32][driver u8][rider u8][kind u8][wreck u8][nades u8]
//     All thirteen are the host's float32, exact, the angles too: the driver's client replays its
//     inputs from them (drive in rover.ts). driver and rider are player ids, NOBODY (255) when empty.
//     kind: bit 7 a spaceship (ship.ts), bits 0-6 the vehicle's health (VEHICLE.HP when whole, 0
//     once blown up); wreck: the ticks its wreck still lies there before it is parked afresh, in
//     fours, rounded up (0 while it is whole); nades: a ship's missiles, 0 for a rover.
//   Then the match, after the rovers: [red u8][blue u8][clock u16] the captures of each team, and
//   the whole seconds to the end of the match (bit 15: it is over, and the clock counts to the next
//   one), [packs u48: high u16, low u32] bit n set when pack n is there to take (Snapshot.packs); then the red and the blue flag, each [state u8 = FLAG] and by state:
//     HOME: nothing more (2 bytes in all for the two flags);
//     CARRIED: [by u8] the carrier's player id;
//     DROPPED: [x i16][y i16][z i16] in 1/16 m, [left u8] whole seconds before it goes home.
//   Then, only when there are any, the plasma balls and the katana's arcs: [count u8], count × 11 bytes:
//     [id u8][by u8][x i16][y i16][z i16][yaw u8][pitch i8][power u8]
//     id: the shooter's `shots` after the shot; by: bits 0-5 the shooter's id, bit 6 a ninja's smoke
//     bomb (Ball.smoke: a grenade in `power`, as his explosive bomb), bit 7 burst (it burst
//     where it is: the last snapshot that carries it); x, y, z in 1/32 m; the direction as a yaw in
//     256ths of a turn and a pitch in 127ths of a quarter turn; power: the health it takes, or for an
//     arc of energy bit 7 set and the CUT that threw it (Ball.arc) in bits 0-6, or for a grenade
//     (power NADE) bit 6 set and its speed in whole m/s in bits 0-5 (Ball.v), bit 7 too for a ship's
//     missile (an arc's CUT never reaches bit 6); the Hunter disc uses power 9 outbound and 10 returning,
//     the flak shotgun 17 (FLAK_SHARD) for a shard and 18 (FLAK_PELLET) for a pellet, the rocket
//     launcher 22 (ROCKET) and 23 (BOUNCER, with no speed); the ninja's are in ninja/constants.ts.
//   Then, only on a map with doors: the balls' count is always written (0 with none), and after
//   the balls [doors u8], then a nibble a door, the first in the high half of its byte: how far it
//   is open in fifteenths (Snapshot.doors). 1 + doors / 2 bytes, and 1 more when no ball flies.
//   Then, only on a map with a station (station.ts), the doors' section written even with no door:
//   [station u16] bits 0-1 the PHASE, bit 2 the low bit of the team that armed it, bits 3-9 the
//   whole seconds left in the phase, bits 10-13 the rest of that team (a deathmatch team, up to 31),
//   bits 14-15 the sides that have armed it this match (Snapshot.station, Station.used).
//   A snapshot is 5 + 80 × players + 57 × rovers + 10 + 2 to 16 bytes: 12 on top of the players and
//   the rovers when both flags are home and no ball flies; with balls, 1 + 11 × balls more.
// Every multi-byte field is big-endian (DataView's default).
// The codecs live in ./protocol/: constants, text (JSON frames), input, encode and decode (snapshots).

export const MSG_INPUT = 1;
export const MSG_SNAPSHOT = 2;
/** Tactics' team frame, about twice a second (protocol/tactics.ts). */
export const MSG_TACTICS = 3;

export const INPUT_BYTES = 12;
export const SNAP_HEAD = 5;
export const SNAP_PLAYER = 81;
/** A zombie's rise goes in five bits of these many ticks (31 of them: 3.1 s, over RISE's 3). */
export const RISE_STEP = 6;
/** Bytes of a rover: thirteen float32, the two seats, then the kind and health, the wreck's time and a ship's missiles. */
export const SNAP_ROVER = 57;
/** The most rovers and ships a snapshot carries (Tranquility has eight: four rovers, four ships). */
export const MAX_ROVERS = 15;
export const SNAP_MATCH = 10;

/** Bytes of a plasma ball. */
export const SNAP_BALL = 11;
