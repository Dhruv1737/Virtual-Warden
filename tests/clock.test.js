import { describe, expect, it } from "vitest";
import { createFakeClock, systemClock } from "@/lib/clock.js";

describe("fake clock", () => {
  it("starts at the given time", () => {
    const clock = createFakeClock("2026-03-01T10:00:00.000Z");
    expect(clock.now().toISOString()).toBe("2026-03-01T10:00:00.000Z");
  });

  it("advances by minutes and seconds", () => {
    const clock = createFakeClock("2026-03-01T10:00:00.000Z");
    clock.advanceMinutes(90);
    clock.advanceSeconds(30);
    expect(clock.now().toISOString()).toBe("2026-03-01T11:30:30.000Z");
  });

  it("can be set to an exact time", () => {
    const clock = createFakeClock();
    clock.set("2026-12-31T23:59:59.000Z");
    expect(clock.now().toISOString()).toBe("2026-12-31T23:59:59.000Z");
  });

  it("returns a fresh Date each call", () => {
    const clock = createFakeClock();
    expect(clock.now()).not.toBe(clock.now());
  });
});

describe("system clock", () => {
  it("returns a real Date close to now", () => {
    expect(Math.abs(systemClock.now().getTime() - Date.now())).toBeLessThan(1000);
  });
});