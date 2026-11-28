import { describe, expect, it } from "vitest";
import { SokobanEnvironment } from "./environment";
import type { Level } from "./types";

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

  it("detects a crate pinned to a wall when its wall-side lane has no goal", () => {
    const env = new SokobanEnvironment(makeLevel([{ x: 4, y: 4 }]));
    env.crates = [{ x: 2, y: 1 }];
    expect(env.deadlocked).toBe(true);
  });

  it("does not flag a wall-side crate when a goal exists in its reachable lane", () => {
    const env = new SokobanEnvironment(makeLevel([{ x: 4, y: 1 }]));
    env.crates = [{ x: 2, y: 1 }];
    expect(env.deadlocked).toBe(false);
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
