# Reinforcement learning lab

CrateMind includes tabular Q-learning and a renderer-independent tabular SARSA agent. The current dashboard continues to train with Q-learning; SARSA is available in the RL engine as the first step toward an algorithm comparison mode.

## The learning loop

1. The environment encodes the player position, crate positions, and level identity as a state.
2. The agent selects an action: up, down, left, or right.
3. The environment applies the move and returns the next state, reward, and whether the puzzle was solved.
4. The agent updates the selected action value using the Q-learning update.
5. Training can run as animated single-step playback or as fast batches of eight independent episodes. Both modes update the same Q-table and add completed episode returns to the reward chart.

A training episode ends when the puzzle is solved, the step limit is reached, or the environment detects a static deadlock. Detection covers non-goal corners, fully blocked 2×2 crate/wall clusters, and wall-pinned crates whose reachable wall-side lane has no goal. A detected deadlock receives a strong negative reward so the agent can learn to avoid that outcome. These are useful static heuristics, not a complete Sokoban deadlock solver; complex freeze patterns and tunnel interactions remain future work.

The update is:

`Q(s,a) ← Q(s,a) + α [r + γ maxₐ′ Q(s′,a′) − Q(s,a)]`

For a terminal state, the future-value term is zero.

## Parameters

- **Exploration (ε):** probability of choosing a random action instead of the current best-known action. Higher values explore more.
- **Learning rate (α):** how strongly each new experience changes the stored value. Higher values update more aggressively.
- **Discount factor (γ):** how much future rewards contribute to the current estimate. Values near one place more weight on long-term outcomes.

The exploration value decays gradually during training, with a lower bound, so the agent increasingly exploits what it has learned.

## Training playback and decisions

**Animated** mode updates the player and crates for every learning step. Its speed can be set to 0.5× (500 ms per move), 1× (260 ms), or 2.5× (100 ms). **Fast** mode runs eight independent episodes per batch without rendering each transition; it yields between batches to keep the interface responsive. Both modes use the same Q-learning update and exploration decay. The agent may explore (choose a random action with probability ε) or exploit (choose its current highest-valued action). The decision panel reports the selected action, its Q-value, the best-known action, and the strongest alternatives. The separate **Watch agent** control uses greedy playback without exploration so its policy is easier to inspect. Level unlocks are based on puzzle completion; training progress and the Q-table remain in memory for the current page session.

## Dashboard

- **Episodes:** number of completed training episodes in the current session.
- **Q-states:** number of state entries stored in the Q-table.
- **Last reward:** reward returned by the latest training or movement step.
- **Episode rewards:** recent total rewards from training episodes. A noisy curve is normal for an exploratory agent.
- **Action values · Q(s,a):** estimated values for the four possible actions from the current state. They are estimates, not probabilities.

Training runs in the browser and updates the Q-table in memory. Refreshing the page resets the current learning session; persistent agent storage is not currently implemented.


## SARSA engine

SARSA is an on-policy temporal-difference method. Its update uses the next action actually selected by the current epsilon-greedy policy:

`Q(s,a) ← Q(s,a) + α [r + γ Q(s′,a′) − Q(s,a)]`

Here, `a′` is selected by the behavior policy. This differs from Q-learning, which bootstraps from the maximum next-state action value regardless of which action the behavior policy selects. Terminal transitions do not bootstrap. The new `SarsaAgent` exposes `learnOnPolicy` for a single transition and `trainEpisode` for bounded environment training, with the same reward/step/solved/deadlocked result shape as the Q-learning agent.

The dashboard has not yet gained an algorithm selector, so its existing controls and evaluation view still use Q-learning. A follow-up integration will add algorithm selection and side-by-side evaluation without changing the default behavior.
