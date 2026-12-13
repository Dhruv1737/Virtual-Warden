export const systemClock = {
  now: () => new Date(),
};

export function createFakeClock(start = "2026-01-01T00:00:00.000Z") {
  let current = new Date(start).getTime();

  return {
    now: () => new Date(current),
    set(date) {
      current = new Date(date).getTime();
    },
    advanceSeconds(seconds) {
      current += seconds * 1000;
    },
    advanceMinutes(minutes) {
      current += minutes * 60 * 1000;
    },
  };
}