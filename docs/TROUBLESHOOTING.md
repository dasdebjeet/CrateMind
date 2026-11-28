# Troubleshooting

## The hosted page is blank or old

- Wait for the GitHub Pages deployment to finish after a change is merged into `development`.
- Refresh the page. If an older bundle remains cached, try a private/incognito tab.
- Check the [GitHub Actions runs](https://github.com/dasdebjeet/CrateMind/actions) for a failed build or deployment.

## Keyboard controls do not move the player

- Click the page once to focus it, then use Arrow keys or W / A / S / D.
- Keyboard input is ignored while AI Agent mode is active or after the puzzle is solved.
- Use the on-screen directional pad if keyboard input is unavailable.

## Play Agent is unavailable

The button is disabled until the Q-table contains learned state values. Start Training, let some episodes run, pause training, and then choose Play Agent. Training is stochastic, so a policy may need many episodes and may still fail to solve a puzzle.

## A crate is stuck

Crates cannot be pulled. Reset the board or change levels to start again. Deadlock detection and undo are not implemented yet.

## Local build fails

Confirm that Node.js 22+ is installed, then run:

```bash
npm install
npm test
npm run build
```

If the error persists, include the full terminal output and Node version when reporting it.
