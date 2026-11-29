import { describe, expect, it, vi } from "vitest";
import { SokobanEnvironment } from "../game/environment";
import type { Level } from "../game/types";
import { QLearningAgent } from "./qLearning";
import { evaluateAgent, evaluateDqnAgent } from "./evaluation";
import { DqnAgent } from "./dqn/agent";

const solvedInOne: Level = {
  id: 99, name: "One push", width: 4, height: 3,
  walls: [],
  goals: [{ x: 2, y: 1 }],
  player: { x: 0, y: 1 },
  crates: [{ x: 1, y: 1 }]
};

describe("evaluateAgent", () => {
  it("evaluates repeated episodes with greedy actions and reports aggregate rates", () => {
    const agent = new QLearningAgent();
    agent.q.set("level:99|0,1|1,1", [0, 0, 0, 10]);
    agent.q.set("level:99|1,1|2,1", [0, 0, 0, 0]);
    const result = evaluateAgent(agent, [solvedInOne], 3, 10);
    expect(result.episodes).toBe(3);
    expect(result.solved).toBe(3);
    expect(result.successRate).toBe(1);
    expect(result.deadlockRate).toBe(0);
    expect(result.averageMovesWhenSolved).toBe(1);
  });

  it("counts episodes that reach the step limit as timeouts", () => {
    const agent = new QLearningAgent();
    vi.spyOn(agent, "chooseAction").mockReturnValue("left");
    const result = evaluateAgent(agent, [solvedInOne], 2, 4);
    expect(result.solved).toBe(0);
    expect(result.looped).toBe(2);
    expect(result.loopRate).toBe(1);
    expect(result.timedOut).toBe(0);
    expect(result.successRate).toBe(0);
  });

  it("does not mutate the live environment", () => {
    const agent = new QLearningAgent();
    const live = new SokobanEnvironment(solvedInOne);
    const before = live.getState();
    const qSize = agent.q.size;
    evaluateAgent(agent, [solvedInOne], 1, 5);
    expect(live.getState()).toBe(before);
    expect(agent.q.size).toBe(qSize);
  });

  it("rejects invalid evaluation settings", () => {
    const agent = new QLearningAgent();
    expect(() => evaluateAgent(agent, [], 1)).toThrow("At least one level");
    expect(() => evaluateAgent(agent, [solvedInOne], 0)).toThrow("positive integer");
  });
});


describe("evaluateDqnAgent", () => {
  it("evaluates greedy neural actions and reports aggregate metrics", async () => {
    const agent = new DqnAgent();
    vi.spyOn(agent, "predictQValues").mockReturnValue([0, 0, 0, 10]);
    const learn = vi.spyOn(agent, "learn");
    const result = await evaluateDqnAgent(agent, [solvedInOne], 3, 10);

    expect(result.episodes).toBe(3);
    expect(result.solved).toBe(3);
    expect(result.successRate).toBe(1);
    expect(result.deadlockRate).toBe(0);
    expect(result.averageMovesWhenSolved).toBe(1);
    expect(learn).not.toHaveBeenCalled();
    agent.dispose();
  });

  it("counts neural policies that reach the decision limit as timeouts", async () => {
    const agent = new DqnAgent();
    vi.spyOn(agent, "predictQValues").mockReturnValue([10, 0, 0, 0]);
    const result = await evaluateDqnAgent(agent, [solvedInOne], 2, 4);

    expect(result.solved).toBe(0);
    expect(result.looped).toBe(2);
    expect(result.loopRate).toBe(1);
    expect(result.timedOut).toBe(0);
    expect(result.successRate).toBe(0);
    agent.dispose();
  });

  it("rejects invalid DQN evaluation settings", async () => {
    const agent = new DqnAgent();
    await expect(evaluateDqnAgent(agent, [], 1)).rejects.toThrow("At least one level");
    await expect(evaluateDqnAgent(agent, [solvedInOne], 0)).rejects.toThrow("positive integer");
    agent.dispose();
  });
});
