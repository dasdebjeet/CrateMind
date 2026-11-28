# How to play

CrateMind is a 3D version of Sokoban: move the player around the board and push every crate onto a goal tile.

## Controls

- Arrow keys or W / A / S / D move the player.
- The on-screen directional pad provides the same controls.
- Use **Undo move** or press **Ctrl+Z / Cmd+Z** to reverse the last successful move, including a crate push. Undo can be used repeatedly until the start of the current run.\n- Use **Reset Board** to restore the current level and clear the undo history.
- Select level 01, 02, or 03 above the board to change puzzles.
- Switch between Human and AI Agent in the Control Mode panel.

Crates can be pushed but not pulled. A crate cannot be pushed into a wall, outside the board, or into another crate. CrateMind currently detects simple static corner deadlocks: if a crate is pushed into a non-goal corner, movement stops and the board displays a recovery message. Use **Undo move** to reverse the mistake, or reset the board. More complex deadlocks are not detected yet.

## Reading the board

- Green rings mark goal tiles.
- Wooden blocks are crates.
- The green character is the player.
- The move counter increments after a successful move; blocked moves do not advance the environment. Undo restores the previous move count and crate/player positions.
- Crates placed reports how many goals currently contain a crate.

## AI playback

Train the agent in the Training Lab first. Once it has a Q-table, choose Play Agent to watch its current greedy policy make one move at a time. Playback stops when the puzzle is solved or its safety step limit is reached. The agent is not guaranteed to solve a level after a small number of training episodes.
