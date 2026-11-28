# CrateMind — Product & Engineering Roadmap

**Tagline:** Push. Learn. Adapt. Conquer.  
**MVP target:** a playable 3D Sokoban game that demonstrates tabular Q-learning end-to-end.

## Definition of done — v0.1
- [x] React + TypeScript + Vite foundation
- [x] 3D grid scene with walls, floor, goals, crates, and player
- [x] Manual keyboard and on-screen controls
- [x] Renderer-independent environment and reward model
- [x] Q-learning baseline and tunable ε / α / γ
- [x] Training panel, reward history, and Q-value view
- [x] AI playback is visible and deterministic enough to inspect
- [x] At least three verified, solvable levels
- [x] Static corner, blocked 2×2, and wall-lane deadlock detection with reset guidance
- [x] Automated CI, tests, and production build pass
- [x] Learning guide and project documentation
- [x] Light / dark / system appearance preferences
- [x] Reference-inspired violet / near-black / white palette across dashboard and 3D board, with light and dark variants

## Gameplay depth — v0.2
- [x] Undo the last successful move, including crate pushes.
- [x] Detect additional common Sokoban deadlock patterns (static 2×2 and wall-lane patterns).
- [x] Explain the agent's selected action and strongest alternatives.
- [x] Animate training transitions on the visible board and distinguish exploration from greedy playback.
- [x] Add fast batched training alongside adjustable animated playback.
- [x] Keep fast training responsive by yielding between individual episodes and preserving live hyperparameter updates during mode switches.
- [x] Add a six-level progression path with sequential unlocks persisted in the browser.
- [x] Evaluate the learned policy across repeated greedy episodes and report success, deadlock, timeout, reward, and move metrics.
- [x] Add a renderer-independent on-policy SARSA agent and unit coverage.
- [x] Add dashboard algorithm selection for Q-learning and SARSA, with on-policy animated training.
- [x] Compare both learned policies over the same six-level greedy evaluation suite.

## Milestones
1. **Foundation** — app shell, design system, types, build pipeline.
2. **Game loop** — correct movement, collision, pushing, goals, levels.
3. **RL environment** — state/action/reward/termination API and tests.
4. **Learning agent** — random baseline, Q-learning, exploration decay.
5. **Observability** — episode metrics, Q-values, action explanation.
6. **Polish & release** — responsive UI, keyboard accessibility, CI, docs, and theme preferences.
7. **Gameplay depth** — advanced static deadlock detection, undo, and six-level progression.
8. **Agent evaluation** — run repeatable greedy evaluations across all unlocked levels and track success rate, deadlock rate, timeouts, average moves, and reward.
9. **Algorithm comparison** — select tabular Q-learning or SARSA, train either policy, and compare both using identical greedy evaluation episodes.

## v0.3 — DQN baseline
- [x] Add a fixed-size 8×8, four-plane Sokoban state encoder with bounds validation and unit tests.
- [x] Add an isolated browser TensorFlow.js online Q-network and bounded one-step TD training agent with Huber loss.
- [x] Add read-only DQN policy evaluation with episode-level yielding and the shared campaign metrics.
- [ ] Test greedy/exploratory action selection, terminal targets, finite training metrics, and tensor disposal.
- [ ] Compare DQN against Q-learning and SARSA on the same six-level evaluation matrix.
- [x] Add DQN as an isolated dashboard option with animated/fast training and three-way policy comparison.

## Planned releases after v0.2
- **v0.3 — DQN baseline:** browser-based neural Q-function, fixed board-state encoder, tested renderer-independent agent, and comparative evaluation against tabular methods. See [DQN design](docs/DQN_DESIGN.md).
- **v0.4 — DQN stabilization:** experience replay buffer, target network, synchronization schedule, and controlled ablation against the v0.3 baseline.
- **v0.5 — Environment authoring:** custom Sokoban level editor, validation/solvability checks, and campaign integration.
- **v1.0 — RL learning playground:** cohesive algorithm comparison, repeatable experiments, model/session management, and complete learning documentation.

## Out of scope for v0.1
DQN, neural-network visualization, physics simulation, user-generated level editor, multiplayer. These remain deferred from the MVP and are tracked in the later release plan above.

## Engineering rules
- Keep the RL engine independent from Three.js / React.
- Prefer pure, testable transition and update functions.
- Never merge directly to main. Feature → development → main.
- Require passing checks and a reviewed preview before promotion.
- Update CHANGELOG.md for user-visible changes.
