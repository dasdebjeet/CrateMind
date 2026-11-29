# DQN baseline — implementation design

## Goal

Provide a renderer-independent Deep Q-Network (DQN) agent as a third learning algorithm alongside tabular Q-learning and SARSA. The agent runs in the browser and remains independent of React and Three.js.

## Current implementation

- **Runtime:** TensorFlow.js in the browser, using the available backend.
- **State representation:** four channel-first binary planes, each 14×8: walls, goals, crates, and player. Smaller boards are zero-padded. A crate on a goal activates both the goal and crate planes.
- **Input size:** 14 × 8 × 4 = 448 values.
- **Actions:** four discrete actions in the existing order: up, down, left, right. Illegal actions are masked during selection and evaluation.
- **Network:** compact feed-forward Q-network with 448 inputs, hidden layers of 128 and 64 ReLU units, and four linear outputs.
- **Action selection:** epsilon-greedy over legal actions.
- **Learning:** online one-step temporal-difference updates with Huber loss and Adam.
- **Episode bounds:** the same 180-decision limit used by the environment.
- **Resource handling:** temporary tensors are scoped and disposed; the agent exposes model disposal when it is reset or replaced.

## Deliberate baseline limitations

This is an intentionally simple online DQN baseline. It trains from the latest transition and does not currently implement:

- Experience replay.
- A separately synchronized target network.
- Checkpoint persistence across page reloads.

These features are possible future improvements, not implemented features. Keeping the baseline small makes it easier to inspect and compare the effect of later stabilizers.

## Evaluation

The Training Lab evaluates the currently selected level using 30 greedy episodes per algorithm. The comparison runs Q-learning, SARSA, and DQN against the same level and episode count. Metrics include success rate, deadlocks, repeated loops, timeouts, average decisions, average moves among solved episodes, and average reward.

Evaluation does not train the agent. DQN evaluation yields between episodes so the browser can remain responsive.

## Implementation status

- [x] Four-plane 14×8 state encoder with board and position bounds checks.
- [x] Online TensorFlow.js Q-network and epsilon-greedy legal-action selection.
- [x] One-step TD updates with Huber loss.
- [x] Bounded episode execution and tensor disposal.
- [x] DQN integration in the Training Lab.
- [x] Greedy evaluation and comparison metrics shared with the tabular agents.

## Validation

The implementation is covered by state-encoder and DQN-agent tests. Run the full project checks before contributing:

```bash
npm test
npm run build
```
