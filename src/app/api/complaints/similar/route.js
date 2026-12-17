import { db } from "@/lib/db.js";
import { requireRole } from "@/lib/auth/guards.js";
import { isBlocked, recordHit } from "@/lib/rateLimit.js";

const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 60;

export async function GET(request) {
  const { user, error } = await requireRole("STUDENT");
  if (error) return error;

  if (!user.hostelId) return Response.json({ suggestions: [] });

  const params = new URL(request.url).searchParams;
  const categoryId = params.get("categoryId") ?? "";
  const title = (params.get("title") ?? "").trim().slice(0, 120);
  if (!categoryId || title.length < 4) return Response.json({ suggestions: [] });

  const key = `similar:user:${user.id}`;
  if (await isBlocked(key, MAX_PER_WINDOW, WINDOW_MS)) {
    return Response.json({ error: "Too many requests." }, { status: 429 });
  }
  await recordHit(key, WINDOW_MS);

  // Confidential categories never show suggestions.
  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: { active: true, isConfidential: true },
  });
  if (!category || !category.active || category.isConfidential) {
    return Response.json({ suggestions: [] });
  }

  // Only id, title, status and a follower count. Never any names.
  const suggestions = await db.$queryRaw`
    SELECT c."id", c."title", c."status"::text AS "status",
           (SELECT count(*) FROM "ComplaintFollower" f WHERE f."complaintId" = c."id")::int AS "followers"
    FROM "Complaint" c
    WHERE c."hostelId" = ${user.hostelId}
      AND c."categoryId" = ${categoryId}
      AND c."status" IN ('OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'WAITING_ON_STUDENT', 'REOPENED')
      AND c."reporterId" <> ${user.id}
      AND NOT EXISTS (
        SELECT 1 FROM "ComplaintFollower" f
        WHERE f."complaintId" = c."id" AND f."userId" = ${user.id}
      )
      AND similarity(c."title", ${title}::text) > 0.2
    ORDER BY similarity(c."title", ${title}::text) DESC
    LIMIT 5
  `;

  return Response.json({ suggestions });
}