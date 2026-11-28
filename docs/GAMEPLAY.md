# How to play

CrateMind is a 3D version of Sokoban: move the player around the board and push every crate onto a goal tile.

## Controls

- Arrow keys or W / A / S / D move the player.
- The on-screen directional pad provides the same controls.
- Use **Undo move** or press **Ctrl+Z / Cmd+Z** to reverse the last successful move, including a crate push. Undo can be used repeatedly until the start of the current run.
- Use **Reset Board** to restore the current level and clear the undo history.
- Select any unlocked level above the board. Complete a puzzle to unlock the next one; progress is saved in this browser. Use **Next level** on the completion banner to continue. Six puzzles are currently available.
- Switch between Human and AI Agent in the Control Mode panel.

Crates can be pushed but not pulled. A crate cannot be pushed into a wall, outside the board, or into another crate. CrateMind uses conservative static deadlock checks for non-goal corners and completely blocked 2×2 crate/wall clusters. Broader wall-lane and tunnel heuristics are intentionally excluded because they can over-classify compact boards and incorrectly lock out human play. A detected deadlock stops movement and the board displays a recovery message. Use **Undo move** to reverse the last push, or reset the board. This is still a heuristic, not a complete Sokoban deadlock solver; complex freeze patterns and tunnel interactions may go undetected.

## Reading the board

- Green rings mark goal tiles.
- Wooden blocks are crates.
- The green character is the player.
- The move counter increments after a successful move; blocked moves do not advance the environment. Undo restores the previous move count and crate/player positions.
- Crates placed reports how many goals currently contain a crate.

## AI playback

Train the agent in the Training Lab first. Choose **Animated** training to watch every learning move on the 3D board, or **Fast** training to learn in batches of eight episodes without moving the visible board. Animated mode offers 0.5×, 1×, and 2.5× playback speeds. Fast mode runs one independent episode per scheduled task and yields between episodes, keeping the board paused while allowing the interface to render and respond to controls. The decision panel identifies exploration versus exploitation and shows the selected action value and alternatives. Once it has a Q-table, choose Play Agent to watch its current greedy policy make one move at a time. Playback stops when the puzzle is solved or its safety step limit is reached. The agent is not guaranteed to solve a level after a small number of training episodes.
