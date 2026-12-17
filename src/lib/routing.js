// `executor` is `db` or a transaction client.
async function findOwner(executor, hostelId, categoryId) {
  const link = await executor.staffAssignment.findUnique({
    where: { hostelId_categoryId: { hostelId, categoryId } },
    select: {
      user: { select: { id: true, active: true } },
      backupUser: { select: { id: true, active: true } },
    },
  });
  if (link?.user?.active) return link.user.id;
  if (link?.backupUser?.active) return link.backupUser.id;
  return null;
}

async function findWarden(executor, hostelId) {
  const [first] = await executor.wardenAssignment.findMany({
    where: { hostelId, user: { active: true } },
    orderBy: { user: { name: "asc" } },
    select: { userId: true },
    take: 1,
  });
  return first?.userId ?? null;
}

async function findChiefWarden(executor) {
  const chief = await executor.user.findFirst({
    where: { role: "CHIEF_WARDEN", active: true },
    orderBy: { name: "asc" },
    select: { id: true },
  });
  return chief?.id ?? null;
}

// Returns { assignedToId, level }.
// Confidential and CRITICAL complaints start with the warden (level 2).
// Anything else starts with the staff owner (level 1).
// If nobody is assigned at a level, it moves up so the complaint is never lost.
export async function chooseAssignee(executor, { hostelId, category, severity }) {
  const startsAtWarden = category.isConfidential || severity === "CRITICAL";

  if (!startsAtWarden) {
    const owner = await findOwner(executor, hostelId, category.id);
    if (owner) return { assignedToId: owner, level: 1 };
  }

  const warden = await findWarden(executor, hostelId);
  if (warden) return { assignedToId: warden, level: 2 };

  const chief = await findChiefWarden(executor);
  if (chief) return { assignedToId: chief, level: 3 };

  return { assignedToId: null, level: startsAtWarden ? 2 : 1 };
}