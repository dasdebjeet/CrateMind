# DQN v0.3 — implementation design

## Goal

Add a renderer-independent Deep Q-Network (DQN) agent as the next learning algorithm after the tabular Q-learning and SARSA baselines. Keep the existing game, training controls, and tabular agents working unchanged while the neural agent is developed and evaluated independently.

## Scope

- Use TensorFlow.js in the browser; prefer its WebGL backend when available and retain a CPU fallback.
- Represent each Sokoban state as a fixed-size, channel-first board tensor. The current campaign's largest board is 8 × 8, with four binary planes: walls, goals, crates, and player. A crate on a goal activates both planes.
- Use four discrete actions in the existing order: up, down, left, right.
- Start with a compact online Q-network: 256 inputs → 128 ReLU → 64 ReLU → 4 linear outputs.
- Select actions with epsilon-greedy exploration and expose the same episode result shape used by the tabular agents.
- Train with one-step TD targets and Huber loss using Adam. Keep the agent independent of React and Three.js.
- Bound every episode by the same decision limit used by the current environment.
- Keep model/tensor lifecycle explicit: use tidy scopes for temporary tensors and dispose models when an agent is reset or replaced.

## Deliberate version boundary

v0.3 is the neural-function-approximation baseline, not the full stabilized DQN stack. Experience replay and a separately updated target network are reserved for v0.4 so their effects can be measured as a distinct milestone. Do not silently add replay/target-network behavior to the v0.3 baseline.

## Validation plan

1. Unit-test state encoding for player, crate, goal, wall, crate-on-goal, and board bounds.
2. Test action selection in greedy and exploratory modes with deterministic randomness.
3. Test terminal and non-terminal TD targets and bounded episode termination.
4. Assert that training returns finite losses/rewards and does not leak tensors across repeated updates.
5. Compare DQN, Q-learning, and SARSA on the same six levels and evaluation episode matrix. Report success, deadlocks, timeouts, moves, reward, and training cost; do not assume DQN wins on these small boards.
6. Run the full CI suite and production build before connecting the agent to the dashboard.

## Implementation status

- [x] Fixed-size four-plane state encoder and bounds tests.
- [x] Online TensorFlow.js Q-network, epsilon-greedy selection, one-step TD update, Huber loss, bounded episode loop, and tensor disposal tests.
- [x] Read-only DQN campaign evaluation with episode-level yielding and shared metrics.
- [x] Add DQN as a third algorithm option, keeping Q-learning as the default and each agent's model/table isolated.

The Training Lab exposes Q-learning, SARSA, and DQN. DQN supports animated one-transition updates and fast independent episodes. Its Adam learning rate remains fixed at 0.001 for the baseline; the tabular learning-rate slider is hidden for DQN. Campaign evaluation compares all three policies using the same 30-episode matrix.
- Add model lifecycle controls and evaluation labels so the neural model is never confused with a tabular Q-table.
- Keep experience replay, target-network synchronization, checkpoint persistence, and custom board editing out of this milestone.
