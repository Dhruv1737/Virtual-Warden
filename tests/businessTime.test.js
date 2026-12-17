import { describe, expect, it } from "vitest";
import { addBusinessMinutes } from "../src/lib/sla/businessTime.js";
import { computeDeadlines } from "../src/lib/sla/deadlines.js";


const calendar = { workingDays: [1, 2, 3, 4, 5, 6], startMinute: 540, endMinute: 1080 };
const none = new Set();
const ist = (text) => new Date(`${text}:00+05:30`);
const show = (date) =>
  new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 16).replace("T", " ");

describe("addBusinessMinutes", () => {
  it("stays inside the same working day", () => {
    expect(show(addBusinessMinutes(ist("2026-12-17T10:00"), 60, calendar, none))).toBe("2026-12-17 11:00");
  });

  it("carries over to the next morning after closing time", () => {
    expect(show(addBusinessMinutes(ist("2026-12-17T17:00"), 120, calendar, none))).toBe("2026-12-18 10:00");
  });

  it("starts counting at opening time when the start is before opening", () => {
    expect(show(addBusinessMinutes(ist("2026-12-17T07:00"), 30, calendar, none))).toBe("2026-12-17 09:30");
  });

  it("starts the next morning when the start is after closing", () => {
    expect(show(addBusinessMinutes(ist("2026-12-17T20:00"), 30, calendar, none))).toBe("2026-12-18 09:30");
  });

  it("lands exactly on closing time without moving to the next day", () => {
    expect(show(addBusinessMinutes(ist("2026-12-17T16:00"), 120, calendar, none))).toBe("2026-12-17 18:00");
  });

  it("skips Sunday", () => {
    expect(show(addBusinessMinutes(ist("2026-12-19T17:00"), 120, calendar, none))).toBe("2026-12-21 10:00");
  });

  it("starts on Monday when the start is on a Sunday", () => {
    expect(show(addBusinessMinutes(ist("2026-12-20T12:00"), 30, calendar, none))).toBe("2026-12-21 09:30");
  });

  it("skips a holiday", () => {
    const holidays = new Set(["2026-12-18"]);
    expect(show(addBusinessMinutes(ist("2026-12-17T17:00"), 120, calendar, holidays))).toBe("2026-12-19 10:00");
  });

  it("skips a holiday that falls on a Monday after a weekend", () => {
    const holidays = new Set(["2026-12-21"]);
    expect(show(addBusinessMinutes(ist("2026-12-19T17:00"), 120, calendar, holidays))).toBe("2026-12-22 10:00");
  });

  it("handles several full days", () => {
    expect(show(addBusinessMinutes(ist("2026-12-14T09:00"), 540 * 2, calendar, none))).toBe("2026-12-15 18:00");
    expect(show(addBusinessMinutes(ist("2026-12-14T09:00"), 540 * 2 + 1, calendar, none))).toBe("2026-12-16 09:01");
  });

  it("returns the start for zero minutes", () => {
    const start = ist("2026-12-17T10:00");
    expect(addBusinessMinutes(start, 0, calendar, none).getTime()).toBe(start.getTime());
  });

  it("reads the day in India time, not UTC", () => {
    // 20:00 UTC on 17 Dec is 01:30 IST on Friday 18 Dec, before opening.
    expect(show(addBusinessMinutes(new Date("2026-12-17T20:00:00Z"), 30, calendar, none))).toBe("2026-12-18 09:30");
  });

  it("does not change the start date object", () => {
    const start = ist("2026-12-17T10:00");
    const before = start.getTime();
    addBusinessMinutes(start, 600, calendar, none);
    expect(start.getTime()).toBe(before);
  });

  it("rejects a calendar with no working time", () => {
    expect(() =>
      addBusinessMinutes(ist("2026-12-17T10:00"), 30, { ...calendar, workingDays: [] }, none)
    ).toThrow();
  });
});

describe("computeDeadlines", () => {
  const critical = { ackMinutes: 15, resolveMinutes: 240, clockMode: "CALENDAR", warnPercent: 75 };
  const normal = { ackMinutes: 480, resolveMinutes: 1620, clockMode: "WORKING_HOURS", warnPercent: 75 };

  it("adds plain minutes in calendar mode, even at night", () => {
    const createdAt = ist("2026-12-17T23:50");
    const result = computeDeadlines({ createdAt, policy: critical, calendar, holidays: none });
    expect(show(result.ackDueAt)).toBe("2026-12-18 00:05");
    expect(show(result.resolveDueAt)).toBe("2026-12-18 03:50");
    expect(show(result.warnAt)).toBe("2026-12-18 00:01");
    expect(result.nextEscalationAt.getTime()).toBe(result.ackDueAt.getTime());
  });

  it("counts only working time in working-hours mode", () => {
    const createdAt = ist("2026-12-17T16:00");
    const result = computeDeadlines({ createdAt, policy: normal, calendar, holidays: none });
    
    expect(show(result.ackDueAt)).toBe("2026-12-18 15:00");
    expect(show(result.warnAt)).toBe("2026-12-18 13:00");
  });
});