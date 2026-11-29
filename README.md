# CrateMind

**Push. Learn. Adapt. Conquer.**

CrateMind is a beginner-friendly, browser-based 3D Sokoban playground for learning reinforcement learning by watching agents learn to solve box-pushing puzzles.

## What is included

- A 3D Sokoban environment built with React Three Fiber and Three.js.
- Keyboard and on-screen controls, crate pushing, undo, and ten progressively challenging levels.
- Renderer-independent environment transitions, state encoding, legal-action masks, and reward signals.
- Tabular Q-learning and SARSA agents with configurable hyperparameters.
- A browser-side TensorFlow.js DQN baseline with a fixed-size state encoder.
- Animated and fast training, adjustable playback speeds, action explanations, and greedy policy playback.
- A Training Lab with reward history, Q-value diagnostics, and repeatable policy evaluation.
- Evaluation metrics for success, deadlocks, loops, timeouts, decisions, and reward.
- Training-loop protection for Q-learning, SARSA, and DQN training.
- Responsive layouts, light/dark/system themes, and a custom animated 3D ghost companion.
- Beginner-friendly in-app guides for gameplay and reinforcement-learning concepts.

The DQN is currently an online-learning baseline; it does not yet use experience replay or a target network.

## Quick start

Requirements: Node.js 22 or newer and npm.

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm test
npm run build
```

The CI workflow runs the test suite and production build on pull requests targeting `development` or `main`.

## Documentation

- [Beginner guide](docs/BEGINNER_GUIDE.md) — gameplay and reinforcement-learning concepts in one place.
- [Troubleshooting](docs/TROUBLESHOOTING.md) — common setup and gameplay issues.
- [DQN design notes](docs/DQN_DESIGN.md) — implementation details and current baseline limitations.
- [Agent evaluation](docs/AGENT_EVALUATION.md) — evaluation methodology and metrics.
- [Changelog](CHANGELOG.md) — notable project changes.

## Tech stack

React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand, Recharts, TensorFlow.js, and Vitest.

## Version display

The version shown in the application is resolved automatically during the Vite build from the nearest Git tag matching `vMAJOR.MINOR.PATCH`:

- A build at a release tag displays the clean semantic version (for example, `1.0.0`).
- Commits after the latest tag display a development version with the commit distance and short SHA.
- If Git metadata is unavailable, the build falls back to the `package.json` version.

Release versions therefore come from Git tags; the package version does not need to be manually edited for each release.

## Branching and release policy

Use feature branches → `development` → `main`. Open pull requests for milestones and require passing CI before merging. GitHub Pages is the production deployment and is built from `main` only. Promote to `main` only after the development branch is verified and release checks pass.
