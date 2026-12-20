import { db } from "./db.js";

export const ACTIVE_STATUSES = [
  "OPEN",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "WAITING_ON_STUDENT",
  "REOPENED",
];


export async function complaintScope(user) {
  switch (user.role) {
    case "STUDENT":
      return {
        OR: [
          { reporterId: user.id },
          { category: { isConfidential: false }, followers: { some: { userId: user.id } } },
        ],
      };

    case "STAFF": {
      const links = await db.staffAssignment.findMany({
        where: { OR: [{ userId: user.id }, { backupUserId: user.id }] },
        select: { hostelId: true, categoryId: true },
      });
      return {
        category: { isConfidential: false },
        OR: [
          { assignedToId: user.id },
          ...links.map((link) => ({ hostelId: link.hostelId, categoryId: link.categoryId })),
        ],
      };
    }

    case "WARDEN":
      return { hostelId: { in: user.wardenHostelIds } };

    case "CHIEF_WARDEN":
      return {};

    default:
      
      return { id: { in: [] } };
  }
}