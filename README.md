# CrateMind

**Push. Learn. Adapt. Conquer.**

CrateMind is a browser-based 3D Sokoban playground for learning Reinforcement Learning by watching an agent learn to solve box-pushing puzzles.

## What is implemented

- 3D grid environment rendered with React Three Fiber and Three.js.
- Manual keyboard / on-screen movement, crate pushing, and undo (Ctrl+Z / Cmd+Z).
- Six progressively unlocked puzzle layouts, including multi-crate and turn-based challenges.
- Renderer-independent Sokoban environment with state encoding and reward signals.
- Tabular Q-learning agent with configurable epsilon, alpha, and gamma.
- Animated training with adjustable playback speed, fast batched training, decision explanations, and greedy agent playback.
- Level progression with locally persisted unlocks.
- Training controls, episode reward chart, and current-state Q-value display.

## MVP roadmap

- [x] Repository foundation and feature-branch workflow.
- [x] React + TypeScript + Vite scaffold.
- [x] 3D environment and human controls.
- [x] Sokoban transition and reward model.
- [x] Tabular Q-learning baseline.
- [x] Visible greedy AI playback after training.
- [x] Breadth-first solvability validation for all three starter levels.
- [x] CI tests and production build verification.
- [x] Basic corner deadlock handling and recovery guidance.
- [x] Undo the last successful move, including crate pushes.
- [ ] More advanced deadlock detection and richer puzzle progression.
- [x] User documentation for setup, gameplay, and the Q-learning lab.
- [x] Light, dark, and system appearance preferences.

Deep Q-Networks, neural-network visualization, and advanced physics are intentionally deferred until after the MVP.

## Documentation

Start with [`docs/README.md`](docs/README.md) for the user guide, gameplay instructions, RL concepts, troubleshooting, and feature-branch cleanup register.

## Tech stack

React, TypeScript, Vite, Three.js / React Three Fiber, Drei, Zustand (planned for shared state), Recharts, and Vitest.

## Local development

```bash
npm install
npm run dev
```

Run checks:

```bash
npm test
npm run build
```

## Branching and release policy

Use feature branches → `development` → `main`. Open pull requests for each milestone. The GitHub Pages URL deploys `development` as the live preview and `main` as the production release. Do not promote to `main` until the development preview has been inspected and checks pass. Keep `CHANGELOG.md` current.
