import { cache } from "react";
import { cookies } from "next/headers";
import { db } from "../db.js";
import { SESSION_COOKIE } from "../constants.js";
import { hashToken } from "./tokens.js";

async function loadCurrentUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          emailVerifiedAt: true,
          active: true,
          residence: { select: { hostelId: true, room: true } },
          wardenAssignments: { select: { hostelId: true } },
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date()) return null;
  const { user } = session;
  if (!user.active) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerifiedAt: user.emailVerifiedAt,
    hostelId: user.residence?.hostelId ?? null,
    room: user.residence?.room ?? null,
    wardenHostelIds: user.wardenAssignments.map((a) => a.hostelId),
  };
}

export const getCurrentUser = cache(loadCurrentUser);