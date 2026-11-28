import type { Level, Position } from "../../game/types";

export const DQN_BOARD_WIDTH = 14;
export const DQN_BOARD_HEIGHT = 8;
export const DQN_CHANNELS = 4;
export const DQN_STATE_SIZE = DQN_BOARD_WIDTH * DQN_BOARD_HEIGHT * DQN_CHANNELS;

export type DqnBoardLayout = Pick<Level, "width" | "height" | "walls" | "goals">;

/**
 * Encode a Sokoban position as four channel-first 14×8 binary planes:
 * walls, goals, crates, and player. Smaller boards are zero-padded.
 */
export function encodeDqnState(
  layout: DqnBoardLayout,
  player: Position,
  crates: readonly Position[]
): Float32Array {
  if (!Number.isInteger(layout.width) || !Number.isInteger(layout.height)
    || layout.width < 1 || layout.height < 1
    || layout.width > DQN_BOARD_WIDTH || layout.height > DQN_BOARD_HEIGHT) {
    throw new RangeError(`DQN board dimensions must be between 1 and 14×8 (received ${layout.width}×${layout.height})`);
  }

  const encoded = new Float32Array(DQN_STATE_SIZE);
  const planeSize = DQN_BOARD_WIDTH * DQN_BOARD_HEIGHT;

  const write = (channel: number, position: Position) => {
    if (!Number.isInteger(position.x) || !Number.isInteger(position.y)
      || position.x < 0 || position.y < 0
      || position.x >= layout.width || position.y >= layout.height) {
      throw new RangeError(`DQN position is outside the ${layout.width}×${layout.height} board`);
    }
    encoded[channel * planeSize + position.y * DQN_BOARD_WIDTH + position.x] = 1;
  };

  for (const wall of layout.walls) write(0, wall);
  for (const goal of layout.goals) write(1, goal);
  for (const crate of crates) write(2, crate);
  write(3, player);

  return encoded;
}
