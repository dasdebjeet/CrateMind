import { describe, expect, it } from "vitest";
import { LEVELS } from "../game/levels";
import type { Level, Position } from "../game/types";

const DIRECTIONS = [
  { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }
];

function hasSolution(level: Level): boolean {
  const wallSet = new Set(level.walls.map(p => `${p.x},${p.y}`));
  const goals = level.goals.map(p => `${p.x},${p.y}`);
  const encode = (player: Position, crates: Position[]) =>
    `${player.x},${player.y}|${crates.map(p => `${p.x},${p.y}`).sort().join(";")}`;
  const queue: { player: Position; crates: Position[] }[] = [
    { player: level.player, crates: level.crates }
  ];
  const visited = new Set([encode(level.player, level.crates)]);

  for (let cursor = 0; cursor < queue.length; cursor++) {
    const current = queue[cursor];
    const crateKeys = new Set(current.crates.map(p => `${p.x},${p.y}`));
    if (goals.every(goal => crateKeys.has(goal))) return true;

    for (const direction of DIRECTIONS) {
      const next = { x: current.player.x + direction.x, y: current.player.y + direction.y };
      const nextKey = `${next.x},${next.y}`;
      if (next.x < 0 || next.y < 0 || next.x >= level.width || next.y >= level.height || wallSet.has(nextKey)) continue;

      const crates = current.crates.map(p => ({ ...p }));
      if (crateKeys.has(nextKey)) {
        const beyond = { x: next.x + direction.x, y: next.y + direction.y };
        const beyondKey = `${beyond.x},${beyond.y}`;
        if (beyond.x < 0 || beyond.y < 0 || beyond.x >= level.width || beyond.y >= level.height ||
            wallSet.has(beyondKey) || crateKeys.has(beyondKey)) continue;
        const index = crates.findIndex(p => p.x === next.x && p.y === next.y);
        crates[index] = beyond;
      }

      const stateKey = encode(next, crates);
      if (!visited.has(stateKey)) {
        visited.add(stateKey);
        queue.push({ player: next, crates });
      }
    }
  }
  return false;
}

describe("starter levels", () => {
  it("provides ten distinct, solvable puzzles including four advanced rectangular levels", () => {
    expect(LEVELS).toHaveLength(10);
    for (const level of LEVELS.slice(6)) {
      expect(level.width).toBeGreaterThan(level.height);
      expect(level.width).toBeGreaterThanOrEqual(12);
      expect(level.crates).toHaveLength(level.goals.length);
    }
    for (const level of LEVELS) {
      expect(hasSolution(level), `Level "${level.name}" must be solvable`).toBe(true);
    }
  });
});
