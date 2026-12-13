import { db } from "./db.js";

// True if this key has already reached the limit inside its window.
export async function isBlocked(key, max, windowMs) {
  const row = await db.rateLimit.findUnique({ where: { key } });
  if (!row) return false;
  const windowEnd = row.windowStart.getTime() + windowMs;
  return windowEnd > Date.now() && row.count >= max;
}

// Count one hit in a single atomic statement.
// Starts a fresh window if the old one has expired.
export async function recordHit(key, windowMs) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);

  await db.$executeRaw`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now}::timestamptz)
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimit"."windowStart" < ${cutoff}::timestamptz THEN 1
        ELSE "RateLimit"."count" + 1
      END,
      "windowStart" = CASE
        WHEN "RateLimit"."windowStart" < ${cutoff}::timestamptz THEN ${now}::timestamptz
        ELSE "RateLimit"."windowStart"
      END
  `;
}

export async function clearHits(key) {
  await db.rateLimit.deleteMany({ where: { key } });
}