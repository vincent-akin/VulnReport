export const STATUSES = ["candidate", "validated", "remediating", "remediated", "false_positive", "accepted_risk"] as const;
export type Status = (typeof STATUSES)[number];
export const NEXT: Record<Status, Status[]> = {
  candidate: ["validated", "false_positive"],
  validated: ["remediating", "accepted_risk", "false_positive"],
  remediating: ["remediated", "validated"],
  remediated: ["validated"],
  false_positive: ["candidate"],
  accepted_risk: ["validated"],
};
export const NEEDS_NOTE: Status[] = ["false_positive", "accepted_risk"];
export const canMove = (from: Status, to: Status) => NEXT[from]?.includes(to) ?? false;
export const severity = (s: number | null) => (s == null ? "info" : s >= 9 ? "critical" : s >= 7 ? "high" : s >= 4 ? "medium" : s > 0 ? "low" : "info");
