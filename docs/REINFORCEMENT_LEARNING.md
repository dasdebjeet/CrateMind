# Reinforcement learning lab

CrateMind currently uses tabular Q-learning. It learns an estimate of the long-term value of taking an action in a particular game state.

## The learning loop

1. The environment encodes the player position, crate positions, and level identity as a state.
2. The agent selects an action: up, down, left, or right.
3. The environment applies the move and returns the next state, reward, and whether the puzzle is solved.
4. The agent updates the selected action value using the Q-learning update.
5. Training repeats across episodes and the reward chart records recent episode returns.

A training episode ends when the puzzle is solved, the step limit is reached, or a crate enters a detected non-goal corner deadlock. A detected deadlock receives a strong negative reward so the agent can learn to avoid that outcome. This is a simple corner check, not a complete Sokoban deadlock solver.\n\nThe update is:

`Q(s,a) ← Q(s,a) + α [r + γ maxₐ′ Q(s′,a′) − Q(s,a)]`

For a terminal state, the future-value term is zero.

## Parameters

- **Exploration (ε):** probability of choosing a random action instead of the current best-known action. Higher values explore more.
- **Learning rate (α):** how strongly each new experience changes the stored value. Higher values update more aggressively.
- **Discount factor (γ):** how much future rewards contribute to the current estimate. Values near one place more weight on long-term outcomes.

The exploration value decays gradually during training, with a lower bound, so the agent increasingly exploits what it has learned.

## Dashboard

- **Episodes:** number of completed training episodes in the current session.
- **Q-states:** number of state entries stored in the Q-table.
- **Last reward:** reward returned by the latest training or movement step.
- **Episode rewards:** recent total rewards from training episodes. A noisy curve is normal for an exploratory agent.
- **Action values · Q(s,a):** estimated values for the four possible actions from the current state. They are estimates, not probabilities.

Training runs in the browser and updates the Q-table in memory. Refreshing the page resets the current learning session; persistent agent storage is not currently implemented.
