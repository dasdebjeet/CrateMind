import { describe, expect, it } from "vitest";
import { EpisodeLoopGuard } from "./loopGuard";

describe("EpisodeLoopGuard", () => {
  it("detects a repeated transition after it cycles twice", () => {
    const guard = new EpisodeLoopGuard("A");
    expect(guard.observe("A", "right", "B").loopDetected).toBe(false);
    expect(guard.observe("B", "left", "A").loopDetected).toBe(false);
    expect(guard.observe("A", "right", "B")).toEqual({ loopDetected: true, penalty: -8 });
  });

  it("allows ordinary revisits before declaring a loop", () => {
    const guard = new EpisodeLoopGuard("A");
    expect(guard.observe("A", "right", "B").loopDetected).toBe(false);
    expect(guard.observe("B", "right", "A").loopDetected).toBe(false);
    expect(guard.observe("A", "up", "C").loopDetected).toBe(false);
  });
});
