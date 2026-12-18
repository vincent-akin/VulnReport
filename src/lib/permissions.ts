export type Role = "owner" | "admin" | "analyst" | "reviewer";
const can = { manageMembers: ["owner", "admin"], writeAssessments: ["owner", "admin", "analyst"], read: ["owner", "admin", "analyst", "reviewer"] } as const;
export const allowed = (action: keyof typeof can, role?: Role | null) => !!role && (can[action] as readonly string[]).includes(role);
// UI checks are convenience only. Row Level Security in the database is the real enforcement.
