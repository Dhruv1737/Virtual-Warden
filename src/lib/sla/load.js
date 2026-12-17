import { holidayKeys } from "./businessTime.js";

// `executor` is `db` or a transaction client.
export async function loadPolicy(executor, severity, categoryId) {
  const override = await executor.slaPolicy.findFirst({ where: { severity, categoryId } });
  if (override) return override;

  const fallback = await executor.slaPolicy.findFirst({ where: { severity, categoryId: null } });
  if (!fallback) throw new Error(`No SLA policy exists for severity ${severity}. Run the seed.`);
  return fallback;
}

export async function loadCalendar(executor) {
  const calendar = await executor.workingCalendar.findUnique({ where: { id: 1 } });
  if (!calendar) throw new Error("The working calendar is missing. Run the seed.");

  const upcoming = await executor.holiday.findMany({
    where: { date: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    select: { date: true },
  });

  return { calendar, holidays: holidayKeys(upcoming.map((h) => h.date)) };
}