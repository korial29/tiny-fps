// Test helper: the player and rover of a snapshot frame, and its bytes as numbers.
import { VEHICLE } from '../src/shared/constants/core';
import { STILL } from '../src/shared/physics';
import { MODE, NOBODY } from '../src/shared/types';
import type { Rover, SnapPlayer } from '../src/shared/types';

export const player = (id: number, over: Partial<SnapPlayer> = {}): SnapPlayer => ({
  id,
  x: 12.3,
  y: 0.8,
  z: 31.7,
  vy: -3.21,
  yaw: 4.2,
  pitch: -0.7,
  ground: false,
  ack: 1234,
  by: 0,
  ...STILL,
  mode: MODE.AIR,
  ...over,
});

export const bytes = (buf: ArrayBuffer): number[] => [...new Uint8Array(buf)];

/** The floats of a rover, in wire order. */
export const ROVER_F = [
  ...(['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw'] as const),
  ...(['pitch', 'roll', 'wy', 'wp', 'wr', 'steer'] as const),
];

/** A rover whose thirteen floats are all different and need every bit of a float32. */
export const rover = (k = 0, over: Partial<Rover> = {}): Rover => ({
  ...(Object.fromEntries(
    ROVER_F.map((f, j) => [
      f,
      Math.fround((j % 2 ? -1 : 1) * (0.123456 + j * 1.7654321 + k * 31.3)),
    ]),
  ) as Record<(typeof ROVER_F)[number], number>),
  driver: NOBODY,
  rider: NOBODY,
  hp: VEHICLE.HP,
  wreck: 0,
  ...over,
});
