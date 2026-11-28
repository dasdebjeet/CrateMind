# Agent evaluation

CrateMind can evaluate either the tabular Q-learning or SARSA policy without changing the live game board or running additional training. Use **Evaluate agent** for the selected algorithm, or **Compare both algorithms** to run the same evaluation suite against both.

## What it measures

The dashboard runs five greedy episodes for each of the six campaign levels (30 episodes per algorithm). Evaluation disables exploration and uses the selected agent's current Q-table. Comparative evaluation runs the same level/episode matrix for Q-learning and SARSA.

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

The evaluation engine is in `src/rl/evaluation.ts`; its tests are in `src/rl/evaluation.test.ts`. It accepts either `QLearningAgent` or `SarsaAgent` (SARSA extends the common tabular agent contract), is independent of React and Three.js, and operates on fresh `SokobanEnvironment` instances.
