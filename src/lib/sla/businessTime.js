// All working-hours maths happens in India Standard Time (UTC+5:30, no daylight saving),
// so a fixed offset is exact and no time-zone library is needed.
export const IST_OFFSET_MINUTES = 330;

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MAX_DAYS_SCANNED = 3660; // ten years; stops an endless loop on a bad calendar

// Day number counted from 1970-01-01 (a Thursday), in IST.
// ISO weekday: 1 = Monday ... 7 = Sunday.
function isoWeekday(dayIndex) {
  return ((((dayIndex % 7) + 7) % 7) + 3) % 7 + 1;
}

// "YYYY-MM-DD" for an IST day number.
function dateKey(dayIndex) {
  return new Date(dayIndex * DAY_MS).toISOString().slice(0, 10);
}

export function holidayKeys(holidayDates) {
  return new Set(holidayDates.map((date) => date.toISOString().slice(0, 10)));
}

// calendar: { workingDays: [1..7], startMinute, endMinute } (minutes after midnight IST)
// holidays: Set of "YYYY-MM-DD" strings (IST dates)
// Returns the moment `minutes` working minutes after `start`.
// A deadline that lands exactly on closing time stays at closing time.
export function addBusinessMinutes(start, minutes, calendar, holidays = new Set()) {
  if (minutes <= 0) return new Date(start.getTime());

  const { workingDays, startMinute, endMinute } = calendar;
  if (workingDays.length === 0 || endMinute <= startMinute) {
    throw new Error("The working calendar has no working time.");
  }

  const offsetMs = IST_OFFSET_MINUTES * MINUTE_MS;
  let local = start.getTime() + offsetMs;
  let remaining = minutes * MINUTE_MS;
  let day = Math.floor(local / DAY_MS);

  for (let scanned = 0; scanned < MAX_DAYS_SCANNED; scanned++) {
    if (workingDays.includes(isoWeekday(day)) && !holidays.has(dateKey(day))) {
      const open = day * DAY_MS + startMinute * MINUTE_MS;
      const close = day * DAY_MS + endMinute * MINUTE_MS;
      const from = Math.max(local, open);

      if (from < close) {
        const available = close - from;
        if (remaining <= available) {
          return new Date(from + remaining - offsetMs);
        }
        remaining -= available;
      }
    }
    day += 1;
    local = day * DAY_MS;
  }

  throw new Error("Could not find enough working time within ten years.");
}