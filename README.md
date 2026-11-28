# CrateMind

**Push. Learn. Adapt. Conquer.**

CrateMind is a browser-based 3D Sokoban playground for learning Reinforcement Learning by watching an agent learn to solve box-pushing puzzles.

## What is implemented

- 3D grid environment rendered with React Three Fiber and Three.js.
- Manual keyboard / on-screen movement and crate pushing.
- Three starter puzzle layouts.
- Renderer-independent Sokoban environment with state encoding and reward signals.
- Tabular Q-learning agent with configurable epsilon, alpha, and gamma.
- Training controls, episode reward chart, and current-state Q-value display.

## MVP roadmap

- [x] Repository foundation and feature-branch workflow.
- [x] React + TypeScript + Vite scaffold.
- [x] 3D environment and human controls.
- [x] Sokoban transition and reward model.
- [x] Tabular Q-learning baseline.
- [ ] Reliable AI playback and episode visualization.
- [ ] Level validation, deadlock handling, and more robust puzzles.
- [ ] CI, unit tests, accessibility, and production verification.
- [ ] Learning guide explaining states, actions, rewards, and Bellman updates.

Deep Q-Networks, neural-network visualization, and advanced physics are intentionally deferred until after the MVP.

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

Use feature branches → `development` → `main`. Open pull requests for each milestone. Do not merge to `main` until the development branch has passing checks and the preview has been inspected. Keep `CHANGELOG.md` current.
