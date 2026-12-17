import { addBusinessMinutes } from "./businessTime.js";

// policy: { ackMinutes, resolveMinutes, clockMode, warnPercent }
export function addPolicyMinutes(start, minutes, policy, calendar, holidays) {
  if (policy.clockMode === "CALENDAR") {
    return new Date(start.getTime() + minutes * 60 * 1000);
  }
  return addBusinessMinutes(start, minutes, calendar, holidays);
}

export function computeDeadlines({ createdAt, policy, calendar, holidays }) {
  const ackDueAt = addPolicyMinutes(createdAt, policy.ackMinutes, policy, calendar, holidays);
  const resolveDueAt = addPolicyMinutes(createdAt, policy.resolveMinutes, policy, calendar, holidays);
  const warnMinutes = Math.floor((policy.ackMinutes * policy.warnPercent) / 100);
  const warnAt = addPolicyMinutes(createdAt, warnMinutes, policy, calendar, holidays);

  // Until someone acknowledges, the next escalation is the acknowledge deadline.
  return { ackDueAt, resolveDueAt, nextEscalationAt: ackDueAt, warnAt };
}