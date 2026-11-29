# CrateMind beginner guide

This guide explains how to play CrateMind and what its learning agents do, without assuming prior game or machine-learning knowledge.

## How to play

### Goal

CrateMind is a Sokoban puzzle. Move the player around the board and push every crate onto a goal tile (the glowing ring). The puzzle is solved when every goal is covered by a crate.

### Controls

- **Move:** Arrow keys or W / A / S / D. The on-screen directional pad does the same thing.
- **Undo:** Use **Undo move** or Ctrl+Z (Cmd+Z on Mac) to reverse the last successful move, including a crate push.
- **Reset board:** Return the current level to its starting layout.
- **Choose a level:** Select an unlocked numbered level above the board. Completing a level unlocks the next one; progress is saved in this browser.
- **Choose who plays:** Human mode lets you play. **Watch agent** lets the selected learned policy play the current level.

### Sokoban rules

- You can push crates, but you cannot pull them.
- A push moves one crate by one tile.
- You cannot move through walls, push a crate outside the board, or push it into another crate.
- Think before pushing a crate into a corner or narrow passage. Some positions cannot be recovered.
- If the game detects a deadlock, undo the push if possible or reset the board. Detection is intentionally conservative and does not identify every possible Sokoban deadlock.

## Training an agent

1. Select **Q-learning**, **SARSA**, or **DQN** in the Training Lab.
2. Choose **Animated** to see each learning move on the board, or **Fast** to train without animating every transition.
3. Press **Start learning**. Press it again to pause.
4. Once the agent has some experience, choose **Watch agent** to see its current greedy policy play the selected level.
5. Use **Evaluate [algorithm] · 30 runs on this level** to evaluate one agent, or **Compare agents on this level** to compare all three algorithms.

An untrained agent is not expected to solve a puzzle. Learned agent state is held in memory for the current page session; refreshing the page resets it.

## How reinforcement learning works

### Learning by experience

Reinforcement learning (RL) teaches an agent through interaction rather than by giving it a fixed solution. The agent observes a board, chooses a move, sees what changed, receives a reward, and updates what it has learned. It repeats this cycle many times.

### The five parts of a learning step

1. **State — what the agent sees.** The current level, player position, and crate positions describe the situation.
2. **Action — what it can do.** The agent chooses up, down, left, or right. Illegal moves are filtered out before action selection.
3. **Reward — feedback.** The environment gives a numerical signal about the outcome.
4. **Update — what it remembers.** The agent adjusts its estimate of how useful the chosen action was in that state.
5. **Episode — one attempt.** An episode ends when the puzzle is solved, a deadlock or repeated loop is detected, or the step limit is reached.

### How rewards guide learning

- Solving the puzzle gives a large positive reward.
- Pushing a crate closer to a goal gives a positive shaping reward.
- Pushing a crate farther from its nearest goal gives a negative shaping reward.
- Ordinary movement has a small cost, discouraging aimless wandering.
- A detected deadlock or repeated state-action loop gives a strong penalty and ends the episode.

Distance-based crate rewards are a simple learning hint, not a perfect Sokoban planner. Some puzzles require temporarily moving a crate farther from a goal, so this signal can sometimes be misleading.

### Exploration and exploitation

An agent balances two behaviours:

- **Exploration:** try a random legal move to discover what happens.
- **Exploitation:** choose the move that currently looks best based on past experience.

The **Exploration (ε)** setting controls how often the agent explores. Training gradually lowers ε, so the agent generally explores more at the beginning and relies more on what it has learned later.

Action values are estimated future rewards. They are not probabilities or confidence percentages.

### The three algorithms

#### Q-learning — a score table

Q-learning stores scores for state/action pairs. After a move, it updates the score toward the best estimated value among legal next moves. Its learning target can differ from the action selected during exploration.

#### SARSA — a score table that follows its behaviour

SARSA also stores state/action scores, but its update uses the value of the next action the agent actually selected. Its learning target therefore follows its current policy, including exploration.

#### DQN — a neural network

Deep Q-Network (DQN) replaces the lookup table with a neural network that estimates values for the four possible moves. CrateMind encodes each board into four **14×8** binary planes: walls, goals, crates, and player. Smaller boards are zero-padded; crate-on-goal cells are represented in both relevant planes.

A neural network is more flexible, but it is also harder to train reliably. More complexity does not guarantee better results on these small puzzles.

### Why the current DQN can perform worse

The current DQN is a deliberately simple **online baseline**. It updates the network using the most recent transition and does not yet use:

- **Experience replay:** a memory that stores past transitions and trains on varied samples.
- **A target network:** a slower-changing copy of the network that provides steadier learning targets.

Without these stabilizers, consecutive moves are strongly related and the target can shift rapidly. This can make training unstable or cause the network to forget useful behaviour. These are known limitations of the current baseline, not evidence that DQN is inherently worse.

### Understanding the settings

- **Exploration (ε):** how often the agent tries a random legal move.
- **Learning rate (α):** how strongly Q-learning and SARSA update their stored scores. DQN uses a fixed Adam learning rate.
- **Discount factor (γ):** how much future rewards matter compared with immediate rewards.

### Measuring progress

Evaluation runs **30 greedy episodes on the currently selected level**. Greedy means the agent uses its learned best legal action rather than taking random exploratory actions. Evaluation does not train or change the agent. Comparing agents runs Q-learning, SARSA, and DQN on that same level.

- **Success rate:** the percentage of attempts that solve the puzzle.
- **Deadlock rate:** the percentage that reach a detected stuck state.
- **Loops:** attempts stopped after a repeated state-action transition is detected.
- **Timeouts:** attempts that reach the 180-decision limit without solving.
- **Average moves solved:** average decisions among successful attempts only.
- **Average reward:** total episode reward averaged across evaluation attempts.

Training reward can fluctuate because exploration sometimes produces unsuccessful attempts. Success rate is the clearest measure of whether a policy can solve the selected puzzle.

## Related technical documentation

- [DQN design and current limitations](DQN_DESIGN.md)
- [Agent evaluation](AGENT_EVALUATION.md)
- [Troubleshooting](TROUBLESHOOTING.md)
