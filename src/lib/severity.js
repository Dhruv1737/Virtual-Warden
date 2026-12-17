export const SEVERITY_ORDER = ["LOW", "NORMAL", "HIGH", "CRITICAL"];

export const SEVERITY_LABELS = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
  CRITICAL: "Critical",
};

// Ticking "Urgent" raises severity by one level. Critical stays critical.
export function raiseSeverity(severity) {
  const index = SEVERITY_ORDER.indexOf(severity);
  return SEVERITY_ORDER[Math.min(index + 1, SEVERITY_ORDER.length - 1)];
}