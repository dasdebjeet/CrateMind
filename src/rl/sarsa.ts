import type { Action, Level } from "../game/types";
import { SokobanEnvironment } from "../game/environment";
import { ACTIONS, QLearningAgent } from "./qLearning";

/**
 * On-policy SARSA agent. Unlike Q-learning, the target uses the value of the
 * next action actually selected by the epsilon-greedy behavior policy.
 */
export class SarsaAgent extends QLearningAgent {
  learnOnPolicy(
    state: string,
    action: Action,
    reward: number,
    nextState: string,
    nextAction: Action | null,
    done: boolean
  ) {
    const actionIndex = ACTIONS.indexOf(action);
    const current = this.values(state);
    const nextValue = done || nextAction === null
      ? 0
      : this.values(nextState)[ACTIONS.indexOf(nextAction)];
    const target = reward + this.gamma * nextValue;
    current[actionIndex] += this.alpha * (target - current[actionIndex]);
  }

  override trainEpisode(env: SokobanEnvironment, maxSteps = 180) {
    env.reset();
    let totalReward = 0;
    let steps = 0;
    let state = env.getState();
    let action = this.chooseAction(state, true, env.getLegalActions());

    while (steps < maxSteps && !env.solved && !env.deadlocked) {
      const result = env.step(action);
      const done = result.solved || result.deadlocked || steps + 1 >= maxSteps;
      const nextAction = done ? null : this.chooseAction(result.state, true, env.getLegalActions());
      this.learnOnPolicy(state, action, result.reward, result.state, nextAction, done);
      totalReward += result.reward;
      steps += 1;
      state = result.state;
      if (nextAction === null) break;
      action = nextAction;
    }

    return { reward: totalReward, steps, solved: env.solved, deadlocked: env.deadlocked };
  }

  trainEpisodeOnLevel(level: Level, maxSteps = 180) {
    return this.trainEpisode(new SokobanEnvironment(level), maxSteps);
  }
}
