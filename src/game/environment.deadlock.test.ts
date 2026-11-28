import { describe, expect, it } from "vitest";
import { SokobanEnvironment } from "./environment";
import type { Level } from "./types";
import { LEVELS } from "./levels";

function makeLevel(goals: Level["goals"]): Level {
  const width = 6;
  const height = 6;
  const walls = [
    ...Array.from({ length: width }, (_, x) => ({ x, y: 0 })),
    ...Array.from({ length: width }, (_, x) => ({ x, y: height - 1 })),
    ...Array.from({ length: height - 2 }, (_, i) => ({ x: 0, y: i + 1 })),
    ...Array.from({ length: height - 2 }, (_, i) => ({ x: width - 1, y: i + 1 }))
  ];
  return {
    id: 99, name: "Deadlock test", width, height, walls, goals,
    player: { x: 1, y: 1 }, crates: [{ x: 2, y: 2 }]
  };
}

describe("SokobanEnvironment deadlock detection", () => {
  it("keeps every shipped campaign level playable at its initial state", () => {
    for (const level of LEVELS) {
      const env = new SokobanEnvironment(level);
      expect(env.deadlocked, level.name).toBe(false);
    }
  });

  it("exposes only actions that can legally move the player or push a crate", () => {
    const level = LEVELS[1];
    const game = new SokobanEnvironment(level);
    expect(game.getLegalActions()).toContain("up");
    expect(game.getLegalActions()).toContain("right");
    expect(game.getLegalActions()).not.toContain("left");
  });

  it("rewards pushes toward a goal and penalizes pushes away from goals", () => {
    const game = new SokobanEnvironment(LEVELS[1]);
    game.player = { x: 2, y: 2 };
    const away = game.step("down");
    expect(away.pushed).toBe(true);
    expect(away.reward).toBeLessThan(0);
    game.reset();
    game.player = { x: 1, y: 3 };
    const toward = game.step("right");
    expect(toward.pushed).toBe(true);
    expect(toward.reward).toBeGreaterThan(0);
  });

  it("solves the simple second campaign level with a seven-move legal sequence", () => {
    const game = new SokobanEnvironment(LEVELS[1]);
    const actions = ["up", "right", "right", "right", "down", "right", "up"] as const;
    for (const action of actions) {
      expect(game.getLegalActions()).toContain(action);
      const result = game.step(action);
      expect(result.moved).toBe(true);
    }
    expect(game.solved).toBe(true);
  });

  it("detects a crate trapped in a non-goal corner", () => {
    const env = new SokobanEnvironment(makeLevel([{ x: 4, y: 4 }]));
    env.crates = [{ x: 1, y: 1 }];
    expect(env.deadlocked).toBe(true);
  });

  it("detects a frozen 2x2 block containing an unsolved crate", () => {
    const env = new SokobanEnvironment(makeLevel([{ x: 4, y: 4 }]));
    env.crates = [
      { x: 2, y: 2 }, { x: 3, y: 2 },
      { x: 2, y: 3 }, { x: 3, y: 3 }
    ];
    expect(env.deadlocked).toBe(true);
  });

  it("does not lock human play based only on a wall-side lane heuristic", () => {
    const env = new SokobanEnvironment(makeLevel([{ x: 4, y: 4 }]));
    env.crates = [{ x: 2, y: 1 }];
    expect(env.deadlocked).toBe(false);
    const result = env.step("down");
    expect(result.moved).toBe(true);
    expect(result.deadlocked).toBe(false);
  });

  it("does not flag crates already resting on goals", () => {
    const env = new SokobanEnvironment(makeLevel([{ x: 1, y: 1 }]));
    env.crates = [{ x: 1, y: 1 }];
    expect(env.deadlocked).toBe(false);
  });

  it("ends a push with the deadlock penalty when a newly detected pattern is reached", () => {
    const level = makeLevel([{ x: 4, y: 4 }]);
    level.player = { x: 1, y: 2 };
    level.crates = [
      { x: 2, y: 2 }, { x: 4, y: 2 },
      { x: 3, y: 3 }, { x: 4, y: 3 }
    ];
    const env = new SokobanEnvironment(level);
    const result = env.step("right");
    expect(result.moved).toBe(true);
    expect(result.deadlocked).toBe(true);
    expect(result.reward).toBe(-50);
  });
});
