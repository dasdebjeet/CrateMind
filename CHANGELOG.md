## Unreleased
- Retire the temporary development GitHub Pages preview; production Pages deployments now run from `main` only.\n- Resolve the displayed app version from Git tags at build time, with a commit-distance/SHA development suffix and a package-version fallback.\n- Detect repeated state-action transitions during Q-learning, SARSA, and DQN training; apply a loop penalty, end the episode, prevent invalid action selection when no legal moves remain, and report loop counts during greedy evaluation.
- Display the package's semantic version in the header and footer, with Vite injecting the value directly from `package.json` so the UI stays in sync with releases.
- Further soften the foundation mesh in dark mode with a muted teal-to-indigo-to-plum palette and 0.12 line opacity; keep the light-mode gradient unchanged.
- Reduce the neon foundation mesh opacity to 0.32 in dark mode and 0.26 in light mode so the gradient stays atmospheric and the game board remains the visual focus.
- Give the transparent foundation mesh a theme-aware cyan-to-blue-to-violet-to-magenta neon gradient using per-vertex colors, while keeping the floor tiles unchanged.
- Add a subtle fine mesh lattice to the outer base foundation beneath the raised floor tiles, with a nearly transparent foundation surface so the grid reads as a floating technical mesh; preserve the individual floor tiles and their original appearance.
- Make the complete interface responsive across phones and tablets: fluid board sizing, swipeable level selection, touch-sized controls, stacked dashboard panels, and compact help dialogs.
- Replace Cute's pale, over-emissive body tint with a saturated cyan-to-blue-to-violet-to-pink aurora field that moves across the shell; remove body emissive wash, reduce the face-area point light, and tone down clearcoat so the colour gradient remains distinct while the body keeps its 3D shading.
- Move Cute's two matching round black anime eyes onto the visible front surface of the orb, enlarge them, and add clearly visible mirrored white pupils and glints; fix the previous eye meshes being buried inside the body.
- Replace Cute's near-static body tint with a visibly travelling, multi-wave cyan/blue/violet/pink aurora gradient across the complete spherical shell; keep emissive lighting neutral so the moving colour field stays visible.
- Redesign Cute's eyes as a symmetrical pair of round, embedded glossy black anime eyes with clear white pupils and matching highlights; eliminate the protruding oval alien-eye appearance.
- Animate Cute's entire shell with a slowly drifting lavender, periwinkle, cyan, and pink emissive gradient; recess the glossy eyes into the face and bring their catchlights flush with the surface.
- Refine Cute toward polished ghost prototype #6 with a pearly lavender-to-periwinkle vertex gradient, stronger soft emissive glow, satin clearcoat, and large glossy black eyes with white catchlights.
- Give Cute six distinct scalloped feet with a coordinated travelling paddling motion, and smoothly tilt the entire ghost toward the cursor so its eyes and body turn together.
- Replace the rigid under-ghost ring with continuous levitation, a travelling lower-shell wave that softly deforms the scalloped hem, and a feathered underglow with independently drifting wisps; restore the prototype's rounder silhouette and luminous satin finish.
- Redesign Cute as a polished, fully closed 3D ghost with a sealed crown and underside, smooth spherical shading, soft cyan emissive glow, and a pulsing floating-foot halo with drifting light motes; retain existing movement, error, and success reactions.
- Fix the solved-level overlay intercepting clicks: explicitly re-enable pointer events on the Next level button so players can advance after completing a puzzle.
- Fix wall-to-floor intersections by aligning wall-block bases with the top surface of their underlying floor tiles, removing the overlapping geometry that caused visible bottom-edge flicker while orbiting.
- Close the remaining wall/floor seam by extending wall blocks 0.002 units into their floor tiles, avoiding a visible clearance gap.
- Make board shadows responsive to OrbitControls rotation by moving the directional key light with the camera azimuth, fitting its shadow frustum to each level, and continuously refreshing contact shadows as Cute and crates move.
- Give Cute state-aware 3D reactions: smooth movement bob/tilt, a brief wobble for blocked moves or deadlocks, and a celebratory bounce for solved levels.
- Add short synthesized movement, error, and level-complete sound cues with a header mute/unmute toggle; persist the mute preference across reloads and throttle rapid movement sounds.
- Allow live animation-speed changes during training without restarting the training effect, resetting the current episode, or discarding its in-progress board state.
- Fix DQN state encoding for the 12–14×7–8 rectangular campaign boards; the fixed input planes now cover all ten levels, with regression tests for Levels 7–10.
- Stabilize the action-value diagnostics panel during animated training by reserving its layout space and clamping changing decision text, preventing page-height and scrollbar jitter.
- Add four advanced, elongated Sokoban levels (Levels 7–10) with staggered barriers, narrow crossings, and multi-crate routing challenges.
- Add 1×, 3×, 5×, 10×, and 20× speed presets for animated agent training and learned-policy playback; speed changes affect playback cadence only, not the agent's learning or game rules.
- Refine the 3D ghost to match the detailed reference: pastel ice-blue satin dome, four rounded hem lobes, recessed blue-violet underside shading, and inward-angled oval periwinkle eyes with off-white centers under soft studio lighting.
- Match the supplied ghost reference with a continuous beveled 3D silhouette, pale glossy blue material, scalloped hem, and layered dark-blue/white eyes; preserve the existing float animation and game controls.
- Refine the agent into a true spherical Pac-Man-inspired ghost: equal-axis round body, softly scalloped lower hem, and dimensional eyes; keep movement and Sokoban rules unchanged.
- Improve the RL learning-cycle guide with clearly separated, numbered steps; lock page scrolling and background keyboard moves while help dialogs are open; rename the About entry point to Help & Learn.
- Move the gameplay and reinforcement-learning guides into the About CrateMind dialog, keeping the main header focused and the guides one click away.

# Changelog

All notable project changes are documented here.

## [Unreleased]
- Replace Cute's rotating, banded aurora vertex colours with a consistent soft lavender-periwinkle body colour; preserve the 3D lighting, eyes, hover, cursor-following tilt, and six-foot animation.
### Added
- Add two beginner-friendly in-app guide panels: How to play and How reinforcement learning works, including a plain-language explanation of Q-learning, SARSA, DQN, rewards, exploration, evaluation, and the current DQN baseline limitations.
- Add `docs/BEGINNER_GUIDE.md` with the same gameplay and reinforcement-learning walkthrough.
### Added
- Add a fixed-size 8×8 four-plane DQN state encoder with board/position bounds checks and unit coverage.
- Add an isolated TensorFlow.js online DQN baseline with epsilon-greedy actions, one-step TD targets, Huber loss, bounded episodes, and explicit tensor cleanup.
### Added
- Add a dashboard selector for tabular Q-learning and SARSA, including on-policy animated training and side-by-side greedy evaluation across all six levels.
### Improved
- Make Training Lab evaluation level-specific: run 30 greedy episodes on the selected puzzle for each agent, compare all three on the same level, and clear stale metrics when switching levels.

### Fixed
- Mask illegal player moves and blocked crate pushes from exploration, greedy playback, TD bootstrap targets, and policy evaluation for Q-learning, SARSA, and DQN.
- Shape non-terminal crate-push rewards by distance-to-goal progress so reversible push loops are not rewarded as progress.
- Add a seven-move Level 2 regression path and action-mask/reward-shaping tests.
- Make human-play deadlock detection conservative: remove wall-lane heuristics that could falsely freeze a run; retain non-goal corner and fully blocked 2×2 checks.
- Prevent fast-training batches from monopolizing the browser main thread; yield between episodes and avoid restarting the training loop on every exploration-rate update.
### Added
- Add a repeatable greedy-policy evaluation across all six levels, reporting success rate, deadlock rate, timeouts, average decisions per episode, solved-run moves, and average reward.
- Add fast batched Q-learning and 0.5×, 1×, and 2.5× animated playback speeds.
### Added
- Expand the game from three starter puzzles to six progressively unlocked levels; completed-level progress is saved in local browser storage.
### Added
- Animate Q-learning training one transition at a time on the visible 3D board, with episode rewards recorded at episode completion.
- Explain the latest agent decision with exploration/exploitation mode, selected action value, best-known action, and strongest alternatives.
### Improved
- Expand static deadlock detection to blocked 2×2 crate/wall clusters and wall-pinned crates with no goal in their reachable lane.
### Added
- Undo the last successful move, including crate pushes, with Ctrl+Z / Cmd+Z keyboard support.
### Improved
- Refresh the interface with a vivid violet, cyan, coral, and mint palette while preserving readable light and dark themes.
- Give the 3D board stronger visual separation: lavender goal tiles, amber goal markers, coral crates, and a cyan player.
### Added
- Detect simple non-goal corner deadlocks, apply a strong negative reward, and stop the affected training episode.
- Show a clear crate-stuck message and reset action in the game view.
### Improved
- Replace several all-caps dashboard labels with clearer, more approachable interface copy and calmer typography.
### Added
- Light, dark, and system appearance modes with browser-persisted preference and OS preference tracking.
- User documentation covering setup, gameplay, Q-learning concepts, troubleshooting, and branch cleanup.
- Ordered feature-branch cleanup register for merged PR branches.
### Improved
- Refine light-theme surfaces, controls, focus visibility, and responsive theme selector.
- Match the 3D environment background and floor palette to the selected appearance.
### Fixed
- Include level identity in environment state keys so Q-learning values cannot leak between boards with identical coordinates.
### Improved
- Split React, Three.js, charting, and icon dependencies into separate browser bundles to reduce the initial JavaScript payload.
### Improved
- Add animated, step-by-step greedy playback for the learned Q-learning policy.
- Keep training episodes separate from visible gameplay playback.
- Open the second starter level's route and add breadth-first solvability coverage for all starter levels.
### Added
- GitHub Pages preview deployment from `development`; production deploys from `main`.
- Initial React, TypeScript, and Vite application scaffold.
- 3D Sokoban board with manual controls and three starter layouts.
- Renderer-independent environment transitions and reward signals.
- Tabular Q-learning baseline with tunable hyperparameters.
- Training dashboard with reward history and Q-value inspection.
- Initial environment unit tests.
- GitHub Pages deployment workflow, publishing the production build from `main`.
### Changed
- Configure Vite asset paths for the `/CrateMind/` GitHub Pages project URL.
