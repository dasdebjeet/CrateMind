import { describe, expect, it } from "vitest";
import { SokobanEnvironment } from "./environment";
import { LEVELS } from "./levels";

describe("SokobanEnvironment undo", () => {
  it("restores the player position and move count after a successful move", () => {
    const env = new SokobanEnvironment(LEVELS[0]);
    const initialState = env.getState();

    expect(env.step("right").moved).toBe(true);
    expect(env.canUndo).toBe(true);
    expect(env.steps).toBe(1);

    expect(env.undo()).toBe(true);
    expect(env.getState()).toBe(initialState);
    expect(env.steps).toBe(0);
    expect(env.canUndo).toBe(false);
  });

  it("does not create undo history for blocked moves", () => {
    const env = new SokobanEnvironment(LEVELS[0]);

    expect(env.step("up").moved).toBe(false);
    expect(env.canUndo).toBe(false);
    expect(env.undo()).toBe(false);
    expect(env.steps).toBe(0);
  });

  it("restores crate positions when undoing a push", () => {
    const env = new SokobanEnvironment(LEVELS[0]);
    env.player = { x: 2, y: 3 };
    const beforePush = env.getState();

    expect(env.step("right").pushed).toBe(true);
    expect(env.crates[0]).toEqual({ x: 4, y: 3 });

    expect(env.undo()).toBe(true);
    expect(env.getState()).toBe(beforePush);
    expect(env.crates[0]).toEqual({ x: 3, y: 3 });
  });

  it("clears undo history when the environment resets", () => {
    const env = new SokobanEnvironment(LEVELS[0]);
    env.step("right");
    expect(env.canUndo).toBe(true);

    env.reset();
    expect(env.canUndo).toBe(false);
    expect(env.undo()).toBe(false);
  });
});
