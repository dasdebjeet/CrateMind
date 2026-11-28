import * as tf from "@tensorflow/tfjs";
import type { Action } from "../../game/types";
import { SokobanEnvironment } from "../../game/environment";
import { ACTIONS } from "../qLearning";
import type { AgentDecision } from "../qLearning";
import { DQN_STATE_SIZE, encodeDqnState } from "./stateEncoder";

export type DqnTrainingResult = {
  reward: number;
  steps: number;
  solved: boolean;
  deadlocked: boolean;
  averageLoss: number;
};

export function computeDqnTarget(
  reward: number,
  nextValues: readonly number[],
  done: boolean,
  gamma: number
) {
  return done ? reward : reward + gamma * Math.max(...nextValues);
}

/** Browser-side online DQN baseline. Replay and target networks are v0.4. */
export class DqnAgent {
  readonly model: tf.Sequential;
  epsilon = 0.25;
  gamma = 0.95;

  constructor(readonly learningRate = 0.001) {
    this.model = tf.sequential();
    this.model.add(tf.layers.dense({
      inputShape: [DQN_STATE_SIZE],
      units: 128,
      activation: "relu",
      kernelInitializer: "heNormal"
    }));
    this.model.add(tf.layers.dense({ units: 64, activation: "relu", kernelInitializer: "heNormal" }));
    this.model.add(tf.layers.dense({ units: ACTIONS.length, activation: "linear" }));
    this.model.compile({
      optimizer: tf.train.adam(learningRate),
      loss: tf.losses.huberLoss
    });
  }

  predictQValues(state: Float32Array): number[] {
    if (state.length !== DQN_STATE_SIZE) {
      throw new RangeError(`DQN state must contain ${DQN_STATE_SIZE} values`);
    }
    return tf.tidy(() => {
      const input = tf.tensor2d(state, [1, DQN_STATE_SIZE]);
      const prediction = this.model.predict(input) as tf.Tensor2D;
      return Array.from(prediction.dataSync());
    });
  }

  decideAction(state: Float32Array, explore = true, legalActions: readonly Action[] = ACTIONS): AgentDecision {
    const values = this.predictQValues(state);
    const legalIndices = ACTIONS.map((action, index) => legalActions.includes(action) ? index : -1).filter(index => index >= 0);
    const candidates = legalIndices.length ? legalIndices : ACTIONS.map((_, index) => index);
    let bestIndex = candidates[0];
    for (const index of candidates.slice(1)) {
      if (values[index] > values[bestIndex]) bestIndex = index;
    }
    const isExploring = explore && Math.random() < this.epsilon;
    const selectedIndex = isExploring ? candidates[Math.floor(Math.random() * candidates.length)] : bestIndex;
    return {
      action: ACTIONS[selectedIndex],
      qValue: values[selectedIndex],
      bestAction: ACTIONS[bestIndex],
      bestQValue: values[bestIndex],
      mode: isExploring ? "explore" : "exploit",
      values: Object.fromEntries(ACTIONS.map((action, index) => [action, values[index]])) as AgentDecision["values"],
      alternatives: ACTIONS.map((action, index) => ({ action, value: values[index] }))
        .filter(item => item.action !== ACTIONS[selectedIndex])
        .sort((a, b) => b.value - a.value)
    };
  }

  chooseAction(state: Float32Array, explore = true, legalActions: readonly Action[] = ACTIONS): Action {
    return this.decideAction(state, explore, legalActions).action;
  }

  async learn(
    state: Float32Array,
    action: Action,
    reward: number,
    nextState: Float32Array,
    done: boolean,
    nextLegalActions: readonly Action[] = ACTIONS
  ): Promise<number> {
    const actionIndex = ACTIONS.indexOf(action);
    const targets = this.predictQValues(state);
    const nextValues = done ? [] : this.predictQValues(nextState)
      .filter((_, index) => nextLegalActions.includes(ACTIONS[index]));
    targets[actionIndex] = computeDqnTarget(reward, nextValues, done || nextValues.length === 0, this.gamma);

    const inputs = tf.tensor2d(state, [1, DQN_STATE_SIZE]);
    const labels = tf.tensor2d(targets, [1, ACTIONS.length]);
    try {
      const history = await this.model.fit(inputs, labels, {
        epochs: 1,
        batchSize: 1,
        shuffle: false,
        verbose: 0
      });
      return Number(history.history.loss?.[0] ?? 0);
    } finally {
      inputs.dispose();
      labels.dispose();
    }
  }

  async trainEpisode(env: SokobanEnvironment, maxSteps = 180): Promise<DqnTrainingResult> {
    if (!Number.isInteger(maxSteps) || maxSteps < 1) {
      throw new RangeError("maxSteps must be a positive integer");
    }
    await tf.ready();
    env.reset();
    let state = encodeDqnState(env.level, env.player, env.crates);
    let reward = 0;
    let totalLoss = 0;
    let decisions = 0;

    while (decisions < maxSteps && !env.solved && !env.deadlocked) {
      const action = this.chooseAction(state, true, env.getLegalActions());
      const result = env.step(action);
      const nextState = encodeDqnState(env.level, env.player, env.crates);
      const done = result.solved || result.deadlocked || decisions + 1 >= maxSteps;
      totalLoss += await this.learn(state, action, result.reward, nextState, done, env.getLegalActions());
      reward += result.reward;
      decisions += 1;
      state = nextState;
    }

    return {
      reward,
      steps: decisions,
      solved: env.solved,
      deadlocked: env.deadlocked,
      averageLoss: decisions ? totalLoss / decisions : 0
    };
  }

  dispose() {
    this.model.dispose();
  }
}
