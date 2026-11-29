import type { Level } from "../game/types";
import { SokobanEnvironment } from "../game/environment";
import { ACTIONS, QLearningAgent } from "./qLearning";
import { DqnAgent } from "./dqn/agent";
import { EpisodeLoopGuard } from "./loopGuard";
import { encodeDqnState } from "./dqn/stateEncoder";

export type AgentEvaluation = {
  episodes: number;
  solved: number;
  deadlocked: number;
  looped: number;
  timedOut: number;
  successRate: number;
  deadlockRate: number;
  loopRate: number;
  averageMoves: number;
  averageMovesWhenSolved: number;
  averageReward: number;
};

export function evaluateAgent(
  agent: QLearningAgent,
  levels: readonly Level[],
  episodesPerLevel = 5,
  maxSteps = 180
): AgentEvaluation {
  if (levels.length === 0) throw new Error("At least one level is required");
  if (!Number.isInteger(episodesPerLevel) || episodesPerLevel < 1) {
    throw new Error("episodesPerLevel must be a positive integer");
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new Error("maxSteps must be a positive integer");
  }

  let solved = 0;
  let deadlocked = 0;
  let looped = 0;
  let timedOut = 0;
  let totalMoves = 0;
  let solvedMoves = 0;
  let totalReward = 0;
  const episodes = levels.length * episodesPerLevel;

  for (const level of levels) {
    for (let episode = 0; episode < episodesPerLevel; episode++) {
      const env = new SokobanEnvironment(level);
      let reward = 0;
      let decisions = 0;
      let episodeLooped = false;
      const loopGuard = new EpisodeLoopGuard(env.getState());
      while (!env.solved && !env.deadlocked && decisions < maxSteps) {
        const state = env.getState();
        const values = agent.q.get(state) ?? [0, 0, 0, 0];
        const legal = env.getLegalActions();
        if (legal.length === 0) break;
        const candidates = legal;
        let bestAction = candidates[0];
        for (const candidate of candidates.slice(1)) {
          if (values[ACTIONS.indexOf(candidate)] > values[ACTIONS.indexOf(bestAction)]) bestAction = candidate;
        }
        const action = bestAction;
        const result = env.step(action);
        reward += result.reward;
        decisions++;
        if (loopGuard.observe(state, action, result.state).loopDetected) {
          episodeLooped = true;
          break;
        }
      }
      totalMoves += decisions;
      totalReward += reward;
      if (env.solved) {
        solved++;
        solvedMoves += decisions;
      } else if (env.deadlocked || env.getLegalActions().length === 0) {
        deadlocked++;
      } else if (episodeLooped) {
        looped++;
      } else {
        timedOut++;
      }
    }
  }

  return {
    episodes,
    solved,
    deadlocked,
    looped,
    timedOut,
    successRate: solved / episodes,
    deadlockRate: deadlocked / episodes,
    loopRate: looped / episodes,
    averageMoves: totalMoves / episodes,
    averageMovesWhenSolved: solved ? solvedMoves / solved : 0,
    averageReward: totalReward / episodes
  };
}


/**
 * Evaluate a neural policy without training it. Yield after each episode so
 * browser rendering and input remain responsive during the full campaign run.
 */
export async function evaluateDqnAgent(
  agent: DqnAgent,
  levels: readonly Level[],
  episodesPerLevel = 5,
  maxSteps = 180
): Promise<AgentEvaluation> {
  if (levels.length === 0) throw new Error("At least one level is required");
  if (!Number.isInteger(episodesPerLevel) || episodesPerLevel < 1) {
    throw new Error("episodesPerLevel must be a positive integer");
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) {
    throw new Error("maxSteps must be a positive integer");
  }

  let solved = 0;
  let deadlocked = 0;
  let looped = 0;
  let timedOut = 0;
  let totalMoves = 0;
  let solvedMoves = 0;
  let totalReward = 0;
  const episodes = levels.length * episodesPerLevel;

  for (const level of levels) {
    for (let episode = 0; episode < episodesPerLevel; episode++) {
      const env = new SokobanEnvironment(level);
      let reward = 0;
      let decisions = 0;
      let episodeLooped = false;
      const loopGuard = new EpisodeLoopGuard(env.getState());
      while (!env.solved && !env.deadlocked && decisions < maxSteps) {
        const values = agent.predictQValues(encodeDqnState(level, env.player, env.crates));
        const legal = env.getLegalActions();
        if (legal.length === 0) break;
        const candidates = legal;
        let bestAction = candidates[0];
        for (const candidate of candidates.slice(1)) {
          if (values[ACTIONS.indexOf(candidate)] > values[ACTIONS.indexOf(bestAction)]) bestAction = candidate;
        }
        const stateKey = env.getState();
        const result = env.step(bestAction);
        reward += result.reward;
        decisions++;
        if (loopGuard.observe(stateKey, bestAction, result.state).loopDetected) {
          episodeLooped = true;
          break;
        }
      }
      totalMoves += decisions;
      totalReward += reward;
      if (env.solved) {
        solved++;
        solvedMoves += decisions;
      } else if (env.deadlocked || env.getLegalActions().length === 0) {
        deadlocked++;
      } else if (episodeLooped) {
        looped++;
      } else {
        timedOut++;
      }
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
  }

  return {
    episodes,
    solved,
    deadlocked,
    looped,
    timedOut,
    successRate: solved / episodes,
    deadlockRate: deadlocked / episodes,
    loopRate: looped / episodes,
    averageMoves: totalMoves / episodes,
    averageMovesWhenSolved: solved ? solvedMoves / solved : 0,
    averageReward: totalReward / episodes
  };
}
