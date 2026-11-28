# CrateMind beginner guide

This guide explains how to play CrateMind and what the learning agents are doing, without assuming prior game or machine-learning knowledge.

## How to play

### Goal

CrateMind is a Sokoban puzzle. Move the player around the board and push every crate onto a goal tile (the glowing ring). The puzzle is solved when every goal is covered by a crate.

### Controls

- **Move:** Arrow keys or W / A / S / D. The on-screen directional pad does the same thing.
- **Undo:** Use the Undo move button or Ctrl+Z (Cmd+Z on Mac) to reverse the last successful move, including a crate push.
- **Reset board:** Return the current level to its starting layout.
- **Choose a level:** Select an unlocked numbered level above the board. Completing a level unlocks the next one; unlocked progress is saved in this browser.
- **Choose who plays:** Human mode lets you play. AI Agent mode lets the selected learned policy play.

### Sokoban rules

- You can push crates, but you cannot pull them.
- A push moves one crate by one tile.
- You cannot move through walls, push a crate outside the board, or push a crate into another crate.
- Think before pushing a crate into a corner or narrow passage. Some positions cannot be recovered.
- If the game detects a deadlock, use Undo move to reverse the push or reset the board. The detector is intentionally conservative and does not recognize every possible Sokoban deadlock.

### Training and watching an agent

1. Select Q-learning, SARSA, or DQN in the Training Lab.
2. Choose **Animated** to see every learning move on the board, or **Fast** to run episodes without animating every transition.
3. Press **Start learning**. Press it again to pause.
4. When the agent has some experience, press **Watch agent** to see its current policy play greedily (without random exploration).
5. Use **Evaluate** to test the selected agent on the current level, or **Compare agents on this level** to compare all three algorithms on the same puzzle.

An untrained agent is not expected to solve a puzzle. Training state is held in memory for the current page session; refreshing the page resets the learned agents.

## How reinforcement learning works

### Learning by experience

Reinforcement learning (RL) teaches an agent through interaction rather than by giving it a fixed solution. The agent sees a board, chooses a move, observes what changed, receives a reward, and updates what it has learned. It repeats this cycle many times.

Imagine learning a board game: you try a move, see whether it helped, remember the outcome, and use that experience when making future decisions.

### The five parts of a learning step

1. **State — what the agent sees.** The current level, player position, and crate positions describe the situation.
2. **Action — what it can do.** The agent chooses up, down, left, or right. CrateMind filters out illegal moves before action selection.
3. **Reward — feedback.** The environment gives a numerical signal about the outcome.
4. **Update — what it remembers.** The agent adjusts its estimate of how useful the chosen action was in that state.
5. **Episode — one attempt.** An episode continues until the puzzle is solved, a detected deadlock occurs, or the step limit is reached.

### How rewards guide learning

- Solving the puzzle gives a large positive reward.
- Pushing a crate closer to its nearest goal gives a positive shaping reward.
- Pushing a crate farther from its nearest goal gives a negative shaping reward.
- Ordinary movement has a small cost, discouraging aimless wandering.
- A detected deadlock gives a strong penalty and ends the episode.

The distance-based crate reward is a simple learning hint, not a perfect Sokoban planner. Some puzzles require temporarily moving a crate farther from a goal, so this shaping signal can sometimes be misleading.

### Exploration and exploitation

An agent needs a balance between two behaviours:

- **Exploration:** try a random legal move to discover what happens.
- **Exploitation:** choose the move that currently looks best based on past experience.

The Exploration (ε) setting controls how often the agent explores. Training gradually lowers ε, so the agent generally explores more at the beginning and relies more on what it has learned later.

The action values shown in the dashboard are estimated future rewards. They are not probabilities or confidence percentages. A higher value means the agent currently expects that action to be more useful.

### The three algorithms

#### Q-learning — a score table

Q-learning stores scores for state/action pairs it encounters. After a move, it updates the score toward the best estimated value among the legal next moves. It can learn toward the best next move even if its exploration policy would choose a different move.

#### SARSA — a score table that follows its behaviour

SARSA also stores state/action scores. Its update uses the value of the next action the agent actually selected. Its learning target therefore follows the policy it is currently using, including its exploration.

#### DQN — a neural network

Deep Q-Network (DQN) replaces the large lookup table with a neural network that estimates values for the four possible moves. CrateMind describes the board using four 8×8 layers: walls, goals, crates, and player. The network learns a score for each action from that board representation.

A neural network is more flexible, but it is also harder to train reliably. More complexity does not guarantee better results on a small puzzle.

### Why the current DQN can perform worse

The current DQN is a deliberately simple **v0.3 baseline**. It updates the network immediately after each move using that one recent experience. It does not yet use:

- **Experience replay:** a memory that stores past transitions and trains on a varied sample of them, rather than only the latest move.
- **A target network:** a slower-changing copy of the network that provides steadier learning targets.

Without these stabilizers, consecutive moves are strongly related and the target can shift rapidly while the network is learning. This can make training unstable or cause the network to forget useful behaviour. Experience replay and a target network are planned for v0.4. The current comparison is useful evidence about this baseline, not proof that DQN is inherently worse.

### Understanding the settings

- **Exploration (ε):** how often the agent tries a random legal move.
- **Learning rate (α):** how strongly Q-learning and SARSA update their stored scores after new feedback. The current DQN baseline uses a fixed Adam learning rate.
- **Discount factor (γ):** how much future rewards matter compared with immediate rewards. A higher value puts more weight on long-term outcomes.

### Measuring progress

Evaluation runs 30 greedy episodes on the currently selected level. Greedy means the agent uses its learned best action rather than taking random exploratory actions. Evaluation does not train or change the agent.

- **Success rate:** the percentage of attempts that solve the puzzle.
- **Deadlock rate:** the percentage that reach a detected stuck state.
- **Timeouts:** attempts that reach the step limit without solving.
- **Average moves when solved:** the average move count among successful attempts.

The comparison runs Q-learning, SARSA, and DQN on the same selected level. This makes the results easier to compare fairly. Training reward can fluctuate because exploration sometimes produces unsuccessful attempts; success rate is the clearest measure of whether the policy can solve the puzzle.

## Related technical documentation

- [Gameplay details](GAMEPLAY.md)
- [Reinforcement-learning implementation](REINFORCEMENT_LEARNING.md)
- [DQN design and version boundary](DQN_DESIGN.md)
