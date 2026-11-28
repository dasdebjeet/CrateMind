# Reinforcement learning lab

CrateMind currently exposes two tabular temporal-difference agents: Q-learning (off-policy) and SARSA (on-policy). The TensorFlow.js DQN baseline, read-only campaign evaluator, and Training Lab integration are implemented in v0.3. The dashboard keeps separate Q-learning, SARSA, and DQN agents; Q-learning remains the default. Select the algorithm in the Training Lab before starting a session. Each algorithm maintains its own Q-table and training progress.

## The learning loop

1. The environment encodes the player position, crate positions, and level identity as a state.
2. The environment exposes the legal actions from the current player/crate configuration; agents choose and explore only among those actions.
3. The environment applies the move and returns the next state, reward, and whether the puzzle was solved.
4. The agent updates the selected action value using the algorithm-specific target. Q-learning and DQN bootstrap only from legal next actions; SARSA uses the next legal action selected by its behavior policy.
5. Training can run as animated single-step playback or as fast independent episodes. Both modes update the selected agent and add completed episode returns to the reward chart.

A training episode ends when the puzzle is solved, the step limit is reached, or the environment detects a static deadlock. Detection is deliberately conservative: it covers non-goal corners and fully blocked 2×2 crate/wall clusters, but does not claim to detect every Sokoban deadlock. Complex freeze patterns and tunnel interactions remain future work. Illegal wall bumps and blocked pushes are excluded from agent action selection rather than repeatedly sampled as negative-reward actions.

For non-terminal pushes, reward reflects crate-goal progress: a push that reduces the moved crate's Manhattan distance to its nearest goal receives a positive shaping reward; a push that increases that distance receives a negative shaping reward. Ordinary movement has a small step cost, deadlocks receive a strong penalty, and solving the level receives the terminal reward. This discourages pointless back-and-forth pushing loops instead of rewarding every push equally.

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

## Choosing an algorithm

- **Q-learning** is off-policy: it updates toward the maximum estimated value in the next state, even if the behavior policy would choose another action.
- **SARSA** is on-policy: it updates toward the value of the next action actually selected by the epsilon-greedy behavior policy. During animated training, CrateMind carries that selected action into the next transition so the update and behavior policy stay aligned.
- **DQN** uses a browser-side neural network to estimate four action values from the fixed four-plane board encoding. v0.3 uses one-step TD updates with Huber loss and Adam; experience replay and a target network are intentionally deferred to v0.4.

The dashboard defaults to Q-learning. Selecting an algorithm switches training, agent playback, action-value inspection, and evaluation to that agent. Q-learning and SARSA keep separate in-memory Q-tables; DQN owns an independent neural model. Reset Agent clears only the currently selected algorithm.

## Comparing policies

Use **Evaluate** to run 30 greedy episodes on the currently selected level for the selected algorithm. Use **Compare agents on this level** to run Q-learning, SARSA, and DQN on that same puzzle. The dashboard reports success rate, solved episodes, deadlock rate, timeouts, average reward, and average moves among solved episodes. Evaluation does not train or mutate the agents. Switching levels clears the displayed evaluation so results cannot be confused across puzzles.
