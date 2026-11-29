# CrateMind — Product & Engineering Roadmap

**Tagline:** Push. Learn. Adapt. Conquer.  
**Product goal:** a small, approachable 3D game that makes reinforcement-learning behaviour visible and understandable.

## Delivered

### v0.1 — Playable RL foundation
- [x] React + TypeScript + Vite application foundation.
- [x] 3D Sokoban environment with manual keyboard and on-screen controls.
- [x] Renderer-independent state, action, transition, reward, and termination model.
- [x] Tabular Q-learning with configurable exploration and learning parameters.
- [x] Visible agent playback, reward history, and Q-value diagnostics.
- [x] Solvable puzzle campaign and level progression.
- [x] Automated tests, CI, and production build.

### v0.2 — Learning experience and game depth
- [x] Undo, deadlock detection, and recovery guidance.
- [x] Animated and fast training modes with adjustable playback speed.
- [x] Action explanations and exploration/exploitation indicators.
- [x] SARSA agent and Q-learning/SARSA comparison.
- [x] Repeatable greedy evaluation with success, deadlock, timeout, reward, and move metrics.
- [x] Beginner help panels and responsive layouts.
- [x] Light, dark, and system appearance preferences.

### v0.3 — DQN baseline
- [x] Fixed-size, bounds-checked Sokoban state encoder.
- [x] Browser-side TensorFlow.js online DQN with bounded training episodes and Huber loss.
- [x] DQN dashboard integration and policy evaluation.
- [x] Shared evaluation metrics and algorithm comparison.
- [x] Legal-action masking, terminal-target handling, and tensor lifecycle coverage.

### v0.4 — Reliability and polish
- [x] Loop detection and penalties for Q-learning, SARSA, and DQN training.
- [x] Greedy evaluation loop detection and loop reporting.
- [x] Responsive mobile/tablet experience and refined light/dark themes.
- [x] Custom animated 3D ghost companion and game feedback.
- [x] Automatic application-version display sourced from Git metadata.

## Next milestones

### DQN stabilization
- [ ] Add experience replay and a target network.
- [ ] Add configurable replay capacity, warm-up, batch size, and target synchronization.
- [ ] Compare the stabilized DQN against the online baseline and tabular agents using the same evaluation matrix.

### v1.0 — Learning playground release
- [ ] Complete DQN stabilization and document its trade-offs.
- [ ] Verify all algorithms across the full campaign and supported screen sizes.
- [ ] Finish user-facing documentation and release notes.
- [ ] Reconcile `development` with `main`, pass all required checks, and verify the production deployment.

## Engineering and release rules

- Keep the RL engine independent of Three.js and React.
- Prefer pure, testable transition and update functions.
- Use feature branches → `development` → `main`; never merge directly into `main`.
- Require passing CI before merging a pull request.
- Verify the development build before production promotion.
- GitHub Pages deploys from `main` only.
- Derive the displayed application version from Git tags; do not maintain a second manually edited version string.
- Update `CHANGELOG.md` for user-visible changes.
