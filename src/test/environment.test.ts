import { describe, expect, it } from "vitest";
import { SokobanEnvironment } from "../game/environment";
import type { Level } from "../game/types";

const level: Level = {
  id: 0, name: "test", width: 5, height: 5,
  walls: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }, { x: 1, y: 1 }],
  goals: [{ x: 4, y: 2 }], player: { x: 1, y: 2 }, crates: [{ x: 2, y: 2 }]
};

describe("SokobanEnvironment", () => {
  it("pushes a crate into a goal and detects completion", () => {
    const env = new SokobanEnvironment(level);
    const result = env.step("right");
    expect(result.pushed).toBe(true);
    expect(result.solved).toBe(false);
    expect(env.step("right").solved).toBe(true);
  });
  it("does not move through a wall", () => {
    const env = new SokobanEnvironment(level);
    expect(env.step("up").moved).toBe(false);
    expect(env.steps).toBe(0);
  });
  it("detects a crate pushed into a non-goal corner as deadlocked", () => {
    const cornerLevel: Level = {
      id: 7, name: "corner", width: 5, height: 5,
      walls: [{ x: 1, y: 0 }, { x: 0, y: 1 }],
      goals: [{ x: 3, y: 3 }], player: { x: 3, y: 1 }, crates: [{ x: 2, y: 1 }]
    };
    const env = new SokobanEnvironment(cornerLevel);
    const result = env.step("left");
    expect(result.pushed).toBe(true);
    expect(result.deadlocked).toBe(true);
    expect(result.reward).toBe(-50);
    expect(env.deadlocked).toBe(true);
  });

  it("does not treat a crate on a goal as a corner deadlock", () => {
    const goalCorner: Level = {
      id: 8, name: "goal corner", width: 4, height: 4,
      walls: [{ x: 1, y: 0 }, { x: 0, y: 1 }],
      goals: [{ x: 1, y: 1 }], player: { x: 2, y: 2 }, crates: [{ x: 1, y: 1 }]
    };
    expect(new SokobanEnvironment(goalCorner).deadlocked).toBe(false);
  });

  it("includes the level identity in the state key", () => {
    const otherLevel: Level = { ...level, id: 99 };
    expect(new SokobanEnvironment(otherLevel).getState()).not.toBe(new SokobanEnvironment(level).getState());
  });
  it("resets player, crates, and step counter", () => {
    const env = new SokobanEnvironment(level);
    env.step("right");
    env.reset();
    expect(env.player).toEqual(level.player);
    expect(env.crates).toEqual(level.crates);
    expect(env.steps).toBe(0);
  });
});