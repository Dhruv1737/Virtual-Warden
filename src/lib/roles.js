export const ROLE_LABELS = {
  STUDENT: "Student",
  STAFF: "Staff",
  WARDEN: "Warden",
  CHIEF_WARDEN: "Chief warden",
  ADMIN: "Admin",
};

export function roleLabel(role) {
  return ROLE_LABELS[role] ?? role;
}