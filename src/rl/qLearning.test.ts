import { afterEach, describe, expect, it, vi } from "vitest";
import { QLearningAgent } from "./qLearning";
import type { Level } from "../game/types";
import { SokobanEnvironment } from "../game/environment";

describe("QLearningAgent decision diagnostics", () => {
  afterEach(() => vi.restoreAllMocks());

  it("reports the greedy action and ranks its alternatives", () => {
    const agent = new QLearningAgent();
    agent.q.set("state", [1, 5, 3, 2]);
    const decision = agent.decideAction("state", false);
    expect(decision.action).toBe("down");
    expect(decision.bestAction).toBe("down");
    expect(decision.qValue).toBe(5);
    expect(decision.mode).toBe("exploit");
    expect(decision.alternatives[0]).toEqual({ action: "left", value: 3 });
  });

  it("identifies a random exploratory action separately from the best-known action", () => {
    const agent = new QLearningAgent();
    agent.epsilon = 0.5;
    agent.q.set("state", [1, 5, 3, 2]);
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.75);
    const decision = agent.decideAction("state", true);
    expect(decision.mode).toBe("explore");
    expect(decision.action).toBe("right");
    expect(decision.bestAction).toBe("down");
    expect(decision.bestQValue).toBe(5);
  });

  it("never selects an illegal action even when it has the highest Q-value", () => {
    const agent = new QLearningAgent();
    agent.q.set("state", [100, 5, 4, 3]);
    expect(agent.decideAction("state", false, ["right"]).action).toBe("right");
  });

  it("bootstraps only from legal next actions", () => {
    const agent = new QLearningAgent();
    agent.alpha = 1;
    agent.gamma = 1;
    agent.q.set("state", [0, 0, 0, 0]);
    agent.q.set("next", [100, 5, 4, 3]);
    agent.learn("state", "up", 0, "next", false, ["right"]);
    expect(agent.values("state")[0]).toBe(3);
  });

  it("keeps deterministic playback greedy even when exploration is enabled on the agent", () => {
    const agent = new QLearningAgent();
    agent.epsilon = 1;
    agent.q.set("state", [0, 0, 4, 1]);
    expect(agent.decideAction("state", false).action).toBe("left");
    expect(agent.decideAction("state", false).mode).toBe("exploit");
  });
});


describe("batched training", () => {
  it("runs the requested number of independent episodes and decays exploration", async () => {
    const { LEVELS } = await import("../game/levels");
    const { trainEpisodeBatch } = await import("./qLearning");
    const agent = new QLearningAgent();
    const results = trainEpisodeBatch(agent, LEVELS[0], 3, 12);
    expect(results).toHaveLength(3);
    expect(results.every(result => result.steps <= 12)).toBe(true);
    expect(agent.epsilon).toBeCloseTo(0.25 * 0.992 ** 3);
    expect(agent.q.size).toBeGreaterThan(0);
  });

  it("treats a non-positive batch size as an empty batch", async () => {
    const { LEVELS } = await import("../game/levels");
    const { trainEpisodeBatch } = await import("./qLearning");
    const agent = new QLearningAgent();
    expect(trainEpisodeBatch(agent, LEVELS[0], 0)).toEqual([]);
    expect(agent.epsilon).toBe(0.25);
  });
});

describe("Q-learning episode loop protection", () => {
  it("penalizes and stops a deterministic player-position cycle", () => {
    const level: Level = {
      id: 77, name: "Loop fixture", width: 5, height: 4, walls: [],
      goals: [{ x: 3, y: 1 }], player: { x: 1, y: 1 }, crates: [{ x: 3, y: 2 }]
    };
    const agent = new QLearningAgent();
    agent.epsilon = 0;
    agent.q.set("level:77|1,1|3,2", [0, 0, 0, 1]);
    agent.q.set("level:77|2,1|3,2", [0, 0, 1, 0]);

    const result = agent.trainEpisode(new SokobanEnvironment(level), 30);
    expect(result.loopDetected).toBe(true);
    expect(result.steps).toBe(3);
    expect(result.reward).toBeLessThan(0);
  });

  it("rejects action selection when the environment has no legal actions", () => {
    const agent = new QLearningAgent();
    expect(() => agent.decideAction("blocked", true, [])).toThrow("no legal actions");
  });
});
