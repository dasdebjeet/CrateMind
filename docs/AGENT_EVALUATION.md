# Agent evaluation

CrateMind can evaluate tabular Q-learning, SARSA, or the neural DQN policy without changing the live game board or running additional training. DQN evaluation is asynchronous and yields between episodes to keep the browser responsive. Use **Evaluate agent** for the selected algorithm, or **Compare both algorithms** for the tabular policies.

## What it measures

The dashboard runs five greedy episodes for each of the six campaign levels (30 episodes per algorithm). Evaluation disables exploration and uses the selected policy's current learned values. Comparative evaluation runs the same level/episode matrix for Q-learning, SARSA, and DQN. DQN evaluation yields between episodes to keep the browser responsive.

- **Success rate:** solved episodes divided by all evaluation episodes.
- **Deadlock rate:** episodes terminated by the environment's deadlock detector divided by all episodes.
- **Timeouts:** episodes that reach the 180-decision limit without solving or deadlocking.
- **Average moves solved:** average agent decisions for successful episodes only.
- **Average reward:** total episode reward averaged across all evaluation episodes.

The average decision count includes blocked actions. This makes the 180-decision cap reliable even when a policy repeatedly selects an invalid move.

## How to use it

1. Train the agent on one or more levels.
2. Pause training and wait for agent playback to stop.
3. Select **Evaluate agent · 5 runs per level** in the Learning Progress panel.
4. Review the aggregate metrics. Evaluation is deterministic for a fixed Q-table and level set because it uses greedy actions.

Evaluation does not update Q-values, training episode counts, the visible board, or the training reward history. Run it again after further training to compare the policy's progress.

## Implementation

The evaluation engine is in `src/rl/evaluation.ts`; its tests are in `src/rl/evaluation.test.ts`. Tabular evaluation accepts `QLearningAgent` or `SarsaAgent`; `evaluateDqnAgent` evaluates the neural policy asynchronously. Both are independent of React and Three.js and operate on fresh `SokobanEnvironment` instances.


## Focused level evaluation

The Training Lab evaluates the currently selected level, not the entire campaign, so a specific puzzle can be diagnosed independently. Single-agent evaluation and the three-agent comparison each run 30 greedy episodes on that level. Training and evaluation are separate: evaluation does not update the policy. Changing levels clears previous results so metrics are never mistaken for results from a different puzzle.
