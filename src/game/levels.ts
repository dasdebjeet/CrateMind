import type { Level } from "./types";

export const LEVELS: Level[] = [
  {
    id: 1, name: "First Steps", width: 7, height: 7,
    walls: [
      ...Array.from({ length: 7 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 7 }, (_, x) => ({ x, y: 6 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 6, y: y + 1 })),
      { x: 2, y: 2 }, { x: 4, y: 2 }, { x: 2, y: 4 }
    ],
    goals: [{ x: 5, y: 4 }], player: { x: 1, y: 1 }, crates: [{ x: 3, y: 3 }]
  },
  {
    id: 2, name: "The Corner", width: 8, height: 7,
    walls: [
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 6 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 7, y: y + 1 })),
      // Open central lane keeps the crate route accessible for a first pushing puzzle.
    ],
    goals: [{ x: 5, y: 2 }], player: { x: 1, y: 4 }, crates: [{ x: 2, y: 3 }]
  },
  {
    id: 3, name: "Double Trouble", width: 8, height: 8,
    walls: [
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 7 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 7, y: y + 1 })),
      { x: 3, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 4 }
    ],
    goals: [{ x: 5, y: 2 }, { x: 5, y: 5 }],
    player: { x: 1, y: 1 }, crates: [{ x: 2, y: 3 }, { x: 2, y: 5 }]
  },
  {
    id: 4, name: "Side Passage", width: 7, height: 7,
    walls: [
      ...Array.from({ length: 7 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 7 }, (_, x) => ({ x, y: 6 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 6, y: y + 1 })),
      { x: 4, y: 2 }, { x: 4, y: 4 }
    ],
    goals: [{ x: 5, y: 3 }], player: { x: 1, y: 3 }, crates: [{ x: 2, y: 3 }]
  },
  {
    id: 5, name: "Twin Routes", width: 8, height: 8,
    walls: [
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 7 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 7, y: y + 1 })),
      { x: 4, y: 3 }, { x: 4, y: 4 }
    ],
    goals: [{ x: 5, y: 2 }, { x: 5, y: 5 }],
    player: { x: 1, y: 3 }, crates: [{ x: 2, y: 2 }, { x: 2, y: 5 }]
  },
  {
    id: 6, name: "Corner Turn", width: 8, height: 8,
    walls: [
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 8 }, (_, x) => ({ x, y: 7 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 7, y: y + 1 })),
      { x: 3, y: 2 }, { x: 4, y: 2 }, { x: 3, y: 3 }
    ],
    goals: [{ x: 5, y: 2 }], player: { x: 1, y: 4 }, crates: [{ x: 2, y: 4 }]
  },
  {
    id: 7, name: "Longhaul Switchback", width: 12, height: 7,
    walls: [
      ...Array.from({ length: 12 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 12 }, (_, x) => ({ x, y: 6 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 11, y: y + 1 })),
      // Offset barriers force each crate through a different switchback opening.
      { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 4 }, { x: 4, y: 5 },
      { x: 7, y: 1 }, { x: 7, y: 3 }, { x: 7, y: 4 }, { x: 7, y: 5 }
    ],
    goals: [{ x: 10, y: 2 }, { x: 10, y: 4 }],
    player: { x: 1, y: 3 }, crates: [{ x: 2, y: 2 }, { x: 2, y: 4 }]
  },
  {
    id: 8, name: "Triple Choke Point", width: 13, height: 7,
    walls: [
      ...Array.from({ length: 13 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 13 }, (_, x) => ({ x, y: 6 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 5 }, (_, y) => ({ x: 12, y: y + 1 })),
      // Two staggered bulkheads leave only three narrow horizontal crossings.
      ...[2, 4].map(y => ({ x: 4, y })),
      ...[2, 4].map(y => ({ x: 8, y }))
    ],
    goals: [{ x: 11, y: 1 }, { x: 11, y: 3 }, { x: 11, y: 5 }],
    player: { x: 1, y: 3 }, crates: [{ x: 2, y: 1 }, { x: 2, y: 3 }, { x: 2, y: 5 }]
  },
  {
    id: 9, name: "Crosswind Warehouse", width: 12, height: 8,
    walls: [
      ...Array.from({ length: 12 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 12 }, (_, x) => ({ x, y: 7 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 11, y: y + 1 })),
      // Alternating gaps create a two-stage route across the warehouse.
      ...[1, 3, 4, 6].map(y => ({ x: 4, y })),
      ...[1, 3, 4, 6].map(y => ({ x: 7, y }))
    ],
    goals: [{ x: 10, y: 2 }, { x: 10, y: 5 }],
    player: { x: 1, y: 3 }, crates: [{ x: 2, y: 2 }, { x: 2, y: 5 }]
  },
  {
    id: 10, name: "The Gauntlet", width: 14, height: 8,
    walls: [
      ...Array.from({ length: 14 }, (_, x) => ({ x, y: 0 })),
      ...Array.from({ length: 14 }, (_, x) => ({ x, y: 7 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 0, y: y + 1 })),
      ...Array.from({ length: 6 }, (_, y) => ({ x: 13, y: y + 1 })),
      // Three staggered bulkheads and a final pair of blockers form a long crate gauntlet.
      ...[2, 4, 5].map(y => ({ x: 4, y })),
      ...[2, 4, 5].map(y => ({ x: 8, y })),
      { x: 11, y: 2 }, { x: 11, y: 5 }
    ],
    goals: [{ x: 12, y: 1 }, { x: 12, y: 3 }, { x: 12, y: 6 }],
    player: { x: 1, y: 3 }, crates: [{ x: 2, y: 1 }, { x: 2, y: 3 }, { x: 2, y: 6 }]
  }
];