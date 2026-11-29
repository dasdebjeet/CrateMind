# Troubleshooting

## The hosted page is blank or outdated

- Production GitHub Pages deploys from **`main` only**. A change must be merged into `main` before it appears on the hosted site.
- Check the [GitHub Actions runs](https://github.com/dasdebjeet/CrateMind/actions) for the production Pages build and deployment.
- Wait for the deployment to finish, then refresh the page. If an older bundle remains cached, try a private/incognito tab.
- The production site is [CrateMind on GitHub Pages](https://dasdebjeet.github.io/CrateMind/).

## Keyboard controls do not move the player

- Click the page once to focus it, then use Arrow keys or W / A / S / D.
- Keyboard input is ignored while AI Agent mode is active or after the puzzle is solved.
- Use the on-screen directional pad if keyboard input is unavailable.

## Watch agent is unavailable

The button is disabled until the selected agent has learned something. Start training, let some episodes run, pause training, and then choose **Watch agent**. Training is stochastic, so a policy may need many episodes and may still fail to solve a puzzle.

## A crate is stuck

Crates cannot be pulled. Use **Undo move** (or Ctrl+Z / Cmd+Z) to reverse the last successful move, including a crate push, or reset the board. CrateMind detects some deadlocks, but the detector is intentionally conservative and does not recognize every impossible Sokoban position.

## Training or evaluation seems slow

- Choose **Fast** training to avoid animating every transition.
- DQN is a neural baseline and can be slower than the tabular agents.
- Evaluation runs 30 greedy episodes on the selected level. Pause training and agent playback before starting it.

## Learned progress disappeared

Agent learning is held in memory for the current page session. Refreshing or closing the page resets the learned Q-tables and DQN model. Completed-level unlock progress is stored separately in browser storage.

## Local build fails

Confirm that Node.js 22+ is installed, then run:

```bash
npm install
npm test
npm run build
```

If the error persists, include the full terminal output and Node version when reporting it.
