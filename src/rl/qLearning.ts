import type { Action } from "../game/types";
import { SokobanEnvironment } from "../game/environment";

export const ACTIONS: Action[] = ["up", "down", "left", "right"];
export type QTable = Map<string, number[]>;

export class QLearningAgent {
  readonly q: QTable = new Map();
  epsilon = 0.25;
  alpha = 0.2;
  gamma = 0.95;

  values(state: string) {
    if (!this.q.has(state)) this.q.set(state, [0, 0, 0, 0]);
    return this.q.get(state)!;
  }

  chooseAction(state: string, explore = true): Action {
    if (explore && Math.random() < this.epsilon) return ACTIONS[Math.floor(Math.random() * 4)];
    const values = this.values(state);
    let best = 0;
    for (let i = 1; i < values.length; i++) if (values[i] > values[best]) best = i;
    return ACTIONS[best];
  }

  learn(state: string, action: Action, reward: number, nextState: string, done: boolean) {
    const index = ACTIONS.indexOf(action);
    const current = this.values(state);
    const nextMax = done ? 0 : Math.max(...this.values(nextState));
    current[index] += this.alpha * (reward + this.gamma * nextMax - current[index]);
  }

  trainEpisode(env: SokobanEnvironment, maxSteps = 180) {
    env.reset();
    let totalReward = 0;
    let steps = 0;
    while (steps < maxSteps && !env.solved && !env.deadlocked) {
      const state = env.getState();
      const action = this.chooseAction(state);
      const result = env.step(action);
      this.learn(state, action, result.reward, result.state, result.solved || result.deadlocked);
      totalReward += result.reward;
      steps++;
    }
    return { reward: totalReward, steps, solved: env.solved, deadlocked: env.deadlocked };
  }
}