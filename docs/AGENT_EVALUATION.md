# Agent evaluation

CrateMind evaluates Q-learning, SARSA, and DQN policies without training them or changing the live game board. Evaluation uses fresh environment instances and the currently selected level.

## How it works

- **Single-agent evaluation:** runs 30 greedy episodes for the selected algorithm on the selected level.
- **Agent comparison:** runs 30 greedy episodes for each of Q-learning, SARSA, and DQN on that same level.
- **Greedy policy:** selects the highest-valued legal action; exploration is disabled.
- **Episode limit:** each attempt is capped at 180 decisions.
- **DQN responsiveness:** neural evaluation yields between episodes so the browser can continue rendering and responding.

Evaluation results are deterministic for a fixed policy and level when the policy's predictions and action tie-breaking are unchanged.

## Metrics

- **Success rate:** solved episodes divided by all evaluation episodes.
- **Deadlock rate:** episodes ended by the environment's deadlock detection divided by all episodes.
- **Loops:** episodes stopped after a repeated state-action transition is detected.
- **Timeouts:** episodes that reach the 180-decision limit without solving or deadlocking.
- **Average moves:** average decisions across all episodes.
- **Average moves solved:** average decisions among successful episodes only.
- **Average reward:** total episode reward averaged across all evaluation episodes.

The decision count includes every selected action. Illegal actions are filtered before selection, so the policy is evaluated only on legal moves.

## How to use it

1. Select a level in the level selector.
2. Train the algorithm or algorithms you want to compare.
3. Pause training and wait for agent playback to stop.
4. Choose **Evaluate Q-learning · 30 runs on this level**, **Evaluate SARSA · 30 runs on this level**, or **Evaluate DQN · 30 runs on this level**.
5. Choose **Compare agents on this level** to see all three policies evaluated on the same puzzle.
6. Review success rate, solved moves, deadlocks, loops, timeouts, and average reward.

Changing levels clears previous evaluation results so metrics from one puzzle are not mistaken for another. Evaluation does not update Q-values, DQN weights, training episode counts, the visible board, or training reward history.

## Implementation

The evaluation engine is in `src/rl/evaluation.ts`; tests are in `src/rl/evaluation.test.ts`. Tabular evaluation accepts the shared Q-learning agent interface, while `evaluateDqnAgent` evaluates the neural policy asynchronously. Both operate on fresh `SokobanEnvironment` instances and are independent of the UI renderer.
