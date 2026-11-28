import type { Action, Level, Position, StepResult } from "./types";

const DELTAS: Record<Action, Position> = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
};
const same = (a: Position, b: Position) => a.x === b.x && a.y === b.y;
const key = (p: Position) => `${p.x},${p.y}`;

export class SokobanEnvironment {
  readonly level: Level;
  player: Position;
  crates: Position[];
  steps = 0;
  private history: { player: Position; crates: Position[]; steps: number }[] = [];

  get canUndo() { return this.history.length > 0; }

  constructor(level: Level) {
    this.level = level;
    this.player = { ...level.player };
    this.crates = level.crates.map(p => ({ ...p }));
  }

  reset() {
    this.player = { ...this.level.player };
    this.crates = this.level.crates.map(p => ({ ...p }));
    this.steps = 0;
    this.history = [];
    return this.getState();
  }

  get solved() { return this.level.goals.every(g => this.crates.some(c => same(c, g))); }

  undo() {
    const previous = this.history.pop();
    if (!previous) return false;
    this.player = { ...previous.player };
    this.crates = previous.crates.map(crate => ({ ...crate }));
    this.steps = previous.steps;
    return true;
  }

  get deadlocked() {
    const goals = new Set(this.level.goals.map(key));
    const crates = new Set(this.crates.map(key));
    const wallOrEdge = (x: number, y: number) =>
      x < 0 || y < 0 || x >= this.level.width || y >= this.level.height ||
      this.level.walls.some(w => w.x === x && w.y === y);
    const wallOrCrate = (x: number, y: number) => wallOrEdge(x, y) || crates.has(`${x},${y}`);

    return this.crates.some(crate => {
      if (goals.has(key(crate))) return false;

      // A non-goal crate trapped against walls on two perpendicular axes is frozen.
      const verticalBlocked = wallOrEdge(crate.x, crate.y - 1) || wallOrEdge(crate.x, crate.y + 1);
      const horizontalBlocked = wallOrEdge(crate.x - 1, crate.y) || wallOrEdge(crate.x + 1, crate.y);
      if (verticalBlocked && horizontalBlocked) return true;

      // A completely occupied 2x2 square cannot be rearranged. If it contains
      // any crate not already on a goal, that crate can never leave the square.
      for (const offsetX of [-1, 0]) {
        for (const offsetY of [-1, 0]) {
          const cells = [
            [crate.x + offsetX, crate.y + offsetY],
            [crate.x + offsetX + 1, crate.y + offsetY],
            [crate.x + offsetX, crate.y + offsetY + 1],
            [crate.x + offsetX + 1, crate.y + offsetY + 1]
          ];
          if (cells.every(([x, y]) => wallOrCrate(x, y))) {
            const hasUnsolvedCrate = this.crates.some(box =>
              cells.some(([x, y]) => box.x === x && box.y === y) && !goals.has(key(box))
            );
            if (hasUnsolvedCrate) return true;
          }
        }
      }

      // Keep this detector conservative: wall-lane and tunnel heuristics can
      // over-classify compact boards and lock out otherwise valid human play.
      // Proven corner and fully blocked 2x2 patterns are checked above.

      return false;
    });
  }
  /** Actions that can change the board; agents should not waste exploration on wall bumps. */
  getLegalActions(): Action[] {
    const blocked = (p: Position) =>
      p.x < 0 || p.y < 0 || p.x >= this.level.width || p.y >= this.level.height ||
      this.level.walls.some(w => same(w, p));
    return (["up", "down", "left", "right"] as Action[]).filter(action => {
      const delta = DELTAS[action];
      const next = { x: this.player.x + delta.x, y: this.player.y + delta.y };
      if (blocked(next)) return false;
      const crateIndex = this.crates.findIndex(crate => same(crate, next));
      if (crateIndex < 0) return true;
      const beyond = { x: next.x + delta.x, y: next.y + delta.y };
      return !blocked(beyond) && !this.crates.some((crate, index) => index !== crateIndex && same(crate, beyond));
    });
  }

  getState() {
    return [`level:${this.level.id}`, key(this.player), ...this.crates.map(key).sort()].join("|");
  }

  step(action: Action): StepResult {
    const delta = DELTAS[action];
    const next = { x: this.player.x + delta.x, y: this.player.y + delta.y };
    const blocked = (p: Position) =>
      p.x < 0 || p.y < 0 || p.x >= this.level.width || p.y >= this.level.height ||
      this.level.walls.some(w => same(w, p));
    if (blocked(next)) return { moved: false, pushed: false, solved: this.solved, deadlocked: this.deadlocked, state: this.getState(), reward: -2 };

    const previous = { player: { ...this.player }, crates: this.crates.map(crate => ({ ...crate })), steps: this.steps };
    const crateIndex = this.crates.findIndex(c => same(c, next));
    const crateDistanceBefore = crateIndex >= 0
      ? Math.min(...this.level.goals.map(goal => Math.abs(this.crates[crateIndex].x - goal.x) + Math.abs(this.crates[crateIndex].y - goal.y)))
      : 0;
    let pushed = false;
    if (crateIndex >= 0) {
      const beyond = { x: next.x + delta.x, y: next.y + delta.y };
      if (blocked(beyond) || this.crates.some((c, i) => i !== crateIndex && same(c, beyond))) {
        return { moved: false, pushed: false, solved: this.solved, deadlocked: this.deadlocked, state: this.getState(), reward: -2 };
      }
      this.crates[crateIndex] = beyond;
      pushed = true;
    }
    this.history.push(previous);
    this.player = next;
    this.steps += 1;
    const solved = this.solved;
    const deadlocked = !solved && this.deadlocked;
    const movedCrate = pushed ? this.crates[crateIndex] : null;
    const crateDistanceAfter = movedCrate
      ? Math.min(...this.level.goals.map(goal => Math.abs(movedCrate.x - goal.x) + Math.abs(movedCrate.y - goal.y)))
      : crateDistanceBefore;
    // Reward progress, not pushing for its own sake. This makes reversible
    // crate-pushing loops unattractive and gives sparse-goal puzzles feedback.
    const progressReward = pushed ? crateDistanceBefore - crateDistanceAfter - 0.1 : -0.1;
    const reward = solved ? 100 : deadlocked ? -50 : progressReward;
    return { moved: true, pushed, solved, deadlocked, state: this.getState(), reward };
  }
}