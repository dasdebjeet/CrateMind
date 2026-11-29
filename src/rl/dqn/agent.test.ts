import * as tf from "@tensorflow/tfjs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SokobanEnvironment } from "../../game/environment";
import { LEVELS } from "../../game/levels";
import { DQN_STATE_SIZE } from "./stateEncoder";
import { computeDqnTarget, DqnAgent } from "./agent";

const state = () => new Float32Array(DQN_STATE_SIZE);

describe("DQN target", () => {
  it("does not bootstrap terminal transitions", () => {
    expect(computeDqnTarget(-5, [100, 90, 80, 70], true, 0.9)).toBe(-5);
  });

  it("bootstraps from the maximum next-state value for live transitions", () => {
    expect(computeDqnTarget(2, [1, 4, 3, 0], false, 0.5)).toBe(4);
  });

  it("does not bootstrap when there are no legal next actions", () => {
    expect(computeDqnTarget(-8, [], false, 0.95)).toBe(-8);
  });
});

describe("DqnAgent", () => {
  afterEach(() => vi.restoreAllMocks());

  it("builds a four-action network and returns finite Q-values", () => {
    const agent = new DqnAgent();
    const values = agent.predictQValues(state());
    expect(values).toHaveLength(4);
    expect(values.every(Number.isFinite)).toBe(true);
    agent.dispose();
  });

  it("uses greedy action selection when exploration is disabled", () => {
    const agent = new DqnAgent();
    vi.spyOn(agent, "predictQValues").mockReturnValue([1, 4, 2, 3]);
    expect(agent.chooseAction(state(), false)).toBe("down");
    agent.dispose();
  });

  it("masks illegal actions during greedy and exploratory selection", () => {
    const agent = new DqnAgent();
    vi.spyOn(agent, "predictQValues").mockReturnValue([100, 4, 3, 2]);
    expect(agent.chooseAction(state(), false, ["right"])).toBe("right");
    agent.epsilon = 1;
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0);
    expect(agent.chooseAction(state(), true, ["down"])).toBe("down");
    agent.dispose();
  });

  it("rejects action selection when there are no legal actions", () => {
    const agent = new DqnAgent();
    expect(() => agent.decideAction(state(), true, [])).toThrow("no legal actions");
    agent.dispose();
  });

  it("uses epsilon-greedy random actions when exploring", () => {
    const agent = new DqnAgent();
    agent.epsilon = 0.5;
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.75);
    expect(agent.chooseAction(state(), true)).toBe("right");
    agent.dispose();
  });

  it("learns a bounded episode and reports finite training metrics", async () => {
    const agent = new DqnAgent();
    agent.epsilon = 1;
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const result = await agent.trainEpisode(new SokobanEnvironment(LEVELS[0]), 5);
    expect(result.steps).toBeGreaterThan(0);
    expect(result.steps).toBeLessThanOrEqual(5);
    expect(result.reward).toBeGreaterThanOrEqual(-10);
    expect(Number.isFinite(result.averageLoss)).toBe(true);
    agent.dispose();
  });

  it("trains a DQN step on each advanced rectangular level", async () => {
    const agent = new DqnAgent();
    agent.epsilon = 1;
    for (const level of LEVELS.slice(6)) {
      const result = await agent.trainEpisode(new SokobanEnvironment(level), 1);
      expect(result.steps).toBe(1);
      expect(Number.isFinite(result.averageLoss)).toBe(true);
    }
    agent.dispose();
  });

  it("disposes temporary tensors after repeated updates", async () => {
    const agent = new DqnAgent();
    const current = state();
    const next = state();
    await agent.learn(current, "up", -1, next, false);
    const warmTensorCount = tf.memory().numTensors;
    await agent.learn(current, "right", 1, next, false);
    expect(tf.memory().numTensors).toBe(warmTensorCount);
    agent.dispose();
  });
});

it("penalizes and stops a repeated DQN transition", async () => {
  const level = {
    id: 79, name: "DQN loop fixture", width: 5, height: 4, walls: [],
    goals: [{ x: 3, y: 1 }], player: { x: 1, y: 1 }, crates: [{ x: 3, y: 2 }]
  };
  const agent = new DqnAgent();
  vi.spyOn(agent, "chooseAction")
    .mockReturnValueOnce("right")
    .mockReturnValueOnce("left")
    .mockReturnValueOnce("right");
  vi.spyOn(agent, "learn").mockResolvedValue(0);

  const result = await agent.trainEpisode(new SokobanEnvironment(level), 30);
  expect(result.loopDetected).toBe(true);
  expect(result.steps).toBe(3);
  expect(result.reward).toBeLessThan(0);
  agent.dispose();
});
