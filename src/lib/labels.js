export const LEVEL_LABELS = {
  1: "Staff",
  2: "Warden",
  3: "Chief warden",
};

export const CLOSE_REASON_LABELS = {
  CONFIRMED: "Fixed and confirmed",
  AUTO_CLOSED: "Closed automatically after the fix",
  REJECTED: "Rejected",
  DUPLICATE: "Duplicate of another complaint",
  WITHDRAWN: "Withdrawn",
};

export const ESCALATION_REASON_LABELS = {
  ACK_BREACH: "no one acknowledged it in time",
  RESOLVE_BREACH: "it was not fixed in time",
  L2_WINDOW_BREACH: "the warden did not act in time",
  MANUAL: "escalated by hand",
  REOPEN: "the student reopened it",
};