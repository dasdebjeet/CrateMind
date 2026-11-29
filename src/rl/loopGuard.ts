import type { Action } from "../game/types";

/**
 * Detects deterministic cycles within one episode. A transition must repeat
 * twice, or a state must be revisited four times, before we stop the episode.
 * This leaves room for legitimate backtracking while preventing endless loops.
 */
export class EpisodeLoopGuard {
  private readonly transitionVisits = new Map<string, number>();
  private readonly stateVisits = new Map<string, number>();

  constructor(initialState?: string) {
    if (initialState !== undefined) this.stateVisits.set(initialState, 1);
  }

  observe(state: string, action: Action, nextState: string) {
    const transitionKey = JSON.stringify([state, action, nextState]);
    const transitionCount = (this.transitionVisits.get(transitionKey) ?? 0) + 1;
    const stateCount = (this.stateVisits.get(nextState) ?? 0) + 1;
    this.transitionVisits.set(transitionKey, transitionCount);
    this.stateVisits.set(nextState, stateCount);

    const loopDetected = transitionCount >= 2 || stateCount >= 4;
    return { loopDetected, penalty: loopDetected ? -8 : 0 };
  }
}
