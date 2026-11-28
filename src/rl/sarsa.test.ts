import { describe, expect, it, vi } from "vitest";
import { SokobanEnvironment } from "../game/environment";
import { LEVELS } from "../game/levels";
import { SarsaAgent } from "./sarsa";

describe("SarsaAgent", () => {
  it("updates toward the value of the selected next action, not the maximum", () => {
    const agent = new SarsaAgent();
    agent.alpha = 0.5;
    agent.gamma = 0.9;
    agent.q.set("s", [2, 0, 0, 0]);
    agent.q.set("next", [10, 4, 2, 1]);

    agent.learnOnPolicy("s", "up", 1, "next", "right", false);

    // target = 1 + 0.9 * 1 = 1.9; updated value = 2 + .5 * (1.9 - 2)
    expect(agent.values("s")[0]).toBeCloseTo(1.95);
  });

  it("does not bootstrap from a terminal transition", () => {
    const agent = new SarsaAgent();
    agent.alpha = 1;
    agent.gamma = 0.9;
    agent.q.set("s", [0, 0, 0, 0]);
    agent.q.set("next", [100, 100, 100, 100]);

    agent.learnOnPolicy("s", "left", -5, "next", null, true);

    expect(agent.values("s")[2]).toBe(-5);
  });

  it("runs a bounded episode and returns the standard training metrics", () => {
    const agent = new SarsaAgent();
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    const result = agent.trainEpisode(new SokobanEnvironment(LEVELS[0]), 7);

    expect(result.steps).toBeLessThanOrEqual(7);
    expect(result).toEqual(expect.objectContaining({
      reward: expect.any(Number),
      steps: expect.any(Number),
      solved: expect.any(Boolean),
      deadlocked: expect.any(Boolean)
    }));
  });
});
