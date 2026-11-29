import type { Action } from "../game/types";
import { SokobanEnvironment } from "../game/environment";
import { EpisodeLoopGuard } from "./loopGuard";

export const ACTIONS: Action[] = ["up", "down", "left", "right"];
export type QTable = Map<string, number[]>;
export type AgentDecision = {
  action: Action; qValue: number; bestAction: Action; bestQValue: number;
  mode: "explore" | "exploit";
  values: Record<Action, number>;
  alternatives: { action: Action; value: number }[];
};

export class QLearningAgent {
  readonly q: QTable = new Map();
  epsilon = 0.25;
  alpha = 0.2;
  gamma = 0.95;

  values(state: string) {
    if (!this.q.has(state)) this.q.set(state, [0, 0, 0, 0]);
    return this.q.get(state)!;
  }

  decideAction(state: string, explore = true, legalActions: readonly Action[] = ACTIONS): AgentDecision {
    if (legalActions.length === 0) throw new Error("Cannot choose an action when no legal actions are available");
    const rawValues = this.values(state);
    const legalIndices = ACTIONS.map((action, index) => legalActions.includes(action) ? index : -1).filter(index => index >= 0);
    const candidates = legalIndices;
    let bestIndex = candidates[0];
    for (const index of candidates.slice(1)) {
      if (rawValues[index] > rawValues[bestIndex]) bestIndex = index;
    }
    const isExploring = explore && Math.random() < this.epsilon;
    const selectedIndex = isExploring ? candidates[Math.floor(Math.random() * candidates.length)] : bestIndex;
    const values = Object.fromEntries(ACTIONS.map((action, index) => [action, rawValues[index]])) as Record<Action, number>;
    const alternatives = ACTIONS.map((action, index) => ({ action, value: rawValues[index] }))
      .filter(item => item.action !== ACTIONS[selectedIndex])
      .sort((a, b) => b.value - a.value);
    return {
      action: ACTIONS[selectedIndex], qValue: rawValues[selectedIndex],
      bestAction: ACTIONS[bestIndex], bestQValue: rawValues[bestIndex],
      mode: isExploring ? "explore" : "exploit", values, alternatives
    };
  }

  chooseAction(state: string, explore = true, legalActions: readonly Action[] = ACTIONS): Action {
    return this.decideAction(state, explore, legalActions).action;
  }

  learn(
    state: string, action: Action, reward: number, nextState: string, done: boolean,
    nextLegalActions: readonly Action[] = ACTIONS
  ) {
    const index = ACTIONS.indexOf(action);
    const current = this.values(state);
    const legalNextValues = ACTIONS.filter(candidate => nextLegalActions.includes(candidate))
      .map(candidate => this.values(nextState)[ACTIONS.indexOf(candidate)]);
    const nextMax = done || legalNextValues.length === 0 ? 0 : Math.max(...legalNextValues);
    current[index] += this.alpha * (reward + this.gamma * nextMax - current[index]);
  }

  trainEpisode(env: SokobanEnvironment, maxSteps = 180) {
    env.reset();
    let totalReward = 0;
    let steps = 0;
    let loopDetected = false;
    const loopGuard = new EpisodeLoopGuard(env.getState());

    while (steps < maxSteps && !env.solved && !env.deadlocked) {
      const state = env.getState();
      const legalActions = env.getLegalActions();
      if (legalActions.length === 0) break;

      const action = this.chooseAction(state, true, legalActions);
      const result = env.step(action);
      const loop = loopGuard.observe(state, action, result.state);
      const reward = result.reward + loop.penalty;
      const nextLegalActions = env.getLegalActions();
      loopDetected = loop.loopDetected;
      this.learn(state, action, reward, result.state,
        result.solved || result.deadlocked || loopDetected || nextLegalActions.length === 0,
        nextLegalActions);
      totalReward += reward;
      steps++;
      if (loopDetected) break;
    }
    const deadlocked = env.deadlocked || (!env.solved && env.getLegalActions().length === 0);
    return { reward: totalReward, steps, solved: env.solved, deadlocked, loopDetected };
  }
}

/** Train independent episodes in a small batch without coupling learning to rendering. */
export function trainEpisodeBatch(
  agent: QLearningAgent,
  level: import("../game/types").Level,
  episodeCount: number,
  maxSteps = 180
) {
  const results: ReturnType<QLearningAgent["trainEpisode"]>[] = [];
  const count = Math.max(0, Math.floor(episodeCount));
  for (let episode = 0; episode < count; episode++) {
    results.push(agent.trainEpisode(new SokobanEnvironment(level), maxSteps));
    agent.epsilon = Math.max(0.03, agent.epsilon * 0.992);
  }
  return results;
}
