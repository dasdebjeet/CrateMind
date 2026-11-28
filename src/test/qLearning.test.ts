import { describe, expect, it } from "vitest";
import { SokobanEnvironment } from "../game/environment";
import { QLearningAgent } from "../rl/qLearning";
import type { Level } from "../game/types";

const cornerPushLevel: Level = {
  id: 7, name: "corner push", width: 5, height: 5,
  walls: [{ x: 1, y: 0 }, { x: 0, y: 1 }],
  goals: [{ x: 3, y: 3 }], player: { x: 3, y: 1 }, crates: [{ x: 2, y: 1 }]
};

describe("QLearningAgent", () => {
  it("ends an episode when a crate enters a detected deadlock", () => {
    const env = new SokobanEnvironment(cornerPushLevel);
    const agent = new QLearningAgent();
    agent.epsilon = 0;
    agent.values(env.getState())[2] = 10; // left
    const result = agent.trainEpisode(env, 20);

    expect(result.steps).toBe(1);
    expect(result.deadlocked).toBe(true);
    expect(result.solved).toBe(false);
    expect(result.reward).toBe(-50);
  });
});
