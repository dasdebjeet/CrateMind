import { describe, expect, it } from "vitest";
import { LEVELS } from "../../game/levels";
import {
  DQN_BOARD_HEIGHT,
  DQN_BOARD_WIDTH,
  DQN_CHANNELS,
  DQN_STATE_SIZE,
  encodeDqnState
} from "./stateEncoder";

const at = (state: Float32Array, channel: number, x: number, y: number) =>
  state[channel * DQN_BOARD_WIDTH * DQN_BOARD_HEIGHT + y * DQN_BOARD_WIDTH + x];

describe("encodeDqnState", () => {
  it("creates a fixed-size four-plane representation for the campaign", () => {
    const level = LEVELS[0];
    const encoded = encodeDqnState(level, level.player, level.crates);

    expect(encoded).toBeInstanceOf(Float32Array);
    expect(encoded).toHaveLength(DQN_STATE_SIZE);
    expect(DQN_CHANNELS).toBe(4);
    expect(at(encoded, 0, 0, 0)).toBe(1);
    expect(at(encoded, 1, 5, 4)).toBe(1);
    expect(at(encoded, 2, 3, 3)).toBe(1);
    expect(at(encoded, 3, 1, 1)).toBe(1);
  });

  it("keeps a crate on a goal active in both planes", () => {
    const layout = { width: 3, height: 3, walls: [], goals: [{ x: 1, y: 1 }] };
    const encoded = encodeDqnState(layout, { x: 0, y: 0 }, [{ x: 1, y: 1 }]);

    expect(at(encoded, 1, 1, 1)).toBe(1);
    expect(at(encoded, 2, 1, 1)).toBe(1);
    expect(at(encoded, 3, 0, 0)).toBe(1);
    expect(at(encoded, 0, 13, 7)).toBe(0);
  });

  it("zero-pads smaller boards to the same input size", () => {
    const encoded = encodeDqnState(
      { width: 2, height: 2, walls: [], goals: [] },
      { x: 0, y: 0 },
      []
    );

    expect(encoded).toHaveLength(DQN_STATE_SIZE);
    expect(at(encoded, 3, 0, 0)).toBe(1);
    expect(at(encoded, 3, 1, 1)).toBe(0);
  });

  it("encodes every advanced rectangular campaign level", () => {
    for (const level of LEVELS.slice(6)) {
      const encoded = encodeDqnState(level, level.player, level.crates);
      expect(encoded).toHaveLength(DQN_STATE_SIZE);
      expect(at(encoded, 3, level.player.x, level.player.y)).toBe(1);
      for (const wall of level.walls) expect(at(encoded, 0, wall.x, wall.y)).toBe(1);
    }
    expect(DQN_BOARD_WIDTH).toBe(14);
    expect(DQN_BOARD_HEIGHT).toBe(8);
  });

  it("rejects boards larger than the supported 14×8 campaign envelope", () => {
    expect(() => encodeDqnState(
      { width: 15, height: 8, walls: [], goals: [] },
      { x: 0, y: 0 },
      []
    )).toThrow(RangeError);
  });

  it("rejects positions outside the board", () => {
    expect(() => encodeDqnState(
      { width: 3, height: 3, walls: [], goals: [] },
      { x: 3, y: 0 },
      []
    )).toThrow(RangeError);
  });
});
