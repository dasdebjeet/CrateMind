export type Position = { x: number; y: number };
export type Action = "up" | "down" | "left" | "right";
export type Tile = "wall" | "floor" | "goal";
export type Level = {
  id: number;
  name: string;
  width: number;
  height: number;
  walls: Position[];
  goals: Position[];
  player: Position;
  crates: Position[];
};
export type StepResult = {
  moved: boolean;
  pushed: boolean;
  solved: boolean;
  deadlocked: boolean;
  state: string;
  reward: number;
};