import type { Action, Level } from "../game/types";
import { SokobanEnvironment } from "../game/environment";
import { ACTIONS, QLearningAgent } from "./qLearning";
import { EpisodeLoopGuard } from "./loopGuard";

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
    let loopDetected = false;
    let state = env.getState();
    const loopGuard = new EpisodeLoopGuard(state);
    let legalActions = env.getLegalActions();
    if (legalActions.length === 0) {
      return { reward: 0, steps: 0, solved: env.solved, deadlocked: true, loopDetected: false };
    }
    let action = this.chooseAction(state, true, legalActions);

    while (steps < maxSteps && !env.solved && !env.deadlocked) {
      const result = env.step(action);
      const loop = loopGuard.observe(state, action, result.state);
      const reward = result.reward + loop.penalty;
      const nextLegalActions = env.getLegalActions();
      const done = result.solved || result.deadlocked || loop.loopDetected ||
        nextLegalActions.length === 0 || steps + 1 >= maxSteps;
      const nextAction = done ? null : this.chooseAction(result.state, true, nextLegalActions);
      this.learnOnPolicy(state, action, reward, result.state, nextAction, done);
      totalReward += reward;
      steps += 1;
      loopDetected = loop.loopDetected;
      state = result.state;
      if (nextAction === null) break;
      action = nextAction;
    }

    const deadlocked = env.deadlocked || (!env.solved && env.getLegalActions().length === 0);
    return { reward: totalReward, steps, solved: env.solved, deadlocked, loopDetected };
  }

  trainEpisodeOnLevel(level: Level, maxSteps = 180) {
    return this.trainEpisode(new SokobanEnvironment(level), maxSteps);
  }
}
