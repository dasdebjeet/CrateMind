# Changelog

Notable user-facing changes are recorded here. The project follows semantic versioning.

## [Unreleased]

- Keep GitHub Pages production deployment on `main`; the temporary `development` preview deployment has been retired.
- Keep the displayed application version derived from Git tags at build time, with a commit-distance/SHA suffix for commits after the latest tag.
- Maintain documentation alongside the current game, training, and evaluation behaviour.

## [1.0.0] - 2026-11-29

First stable release of CrateMind.

### Game and experience

- 3D Sokoban game with ten progressively challenging levels.
- Responsive interface with light, dark, and system themes.
- Keyboard and on-screen movement controls, undo, reset, and saved level unlock progress.
- 3D ghost companion with movement, error, and success reactions.
- Optional synthesized sound cues and a mute control.

### Reinforcement learning

- Tabular Q-learning and SARSA agents.
- Browser-based TensorFlow.js DQN baseline.
- Animated and fast training modes, configurable training controls, and greedy policy playback.
- Legal-action masking, deadlock handling, repeated state-action loop detection, and reward shaping.
- Evaluation of one agent or comparison of all three on the selected level, using 30 greedy episodes per agent.
- Training and evaluation metrics, including rewards, success, deadlocks, loops, timeouts, and solved moves.

### Learning resources and engineering

- In-app beginner explanations and technical documentation for DQN and agent evaluation.
- Unit tests for game rules, agent behaviour, evaluation, and DQN state encoding.
- Continuous integration for pull requests and production deployment to GitHub Pages from `main`.

### Known DQN limitations

The DQN is an online one-step TD baseline. It does not currently include experience replay, a target network, or persistence of learned weights across page reloads. See [DQN design](docs/DQN_DESIGN.md).

[Unreleased]: https://github.com/dasdebjeet/CrateMind/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/dasdebjeet/CrateMind/releases/tag/v1.0.0
