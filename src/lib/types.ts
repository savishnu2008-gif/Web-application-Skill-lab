export type UserRole = "STUDENT" | "WARDEN" | "PARENT" | "SECURITY";

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export const ROLE_META: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    homePath: string;
    badgeClass: string;
    demoEmail: string;
  }
> = {
  STUDENT: {
    label: "Student Portal",
    shortLabel: "Student",
    homePath: "/student",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    demoEmail: "student@campus.edu",
  },
  WARDEN: {
    label: "Warden & Admin",
    shortLabel: "Warden",
    homePath: "/warden",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    demoEmail: "warden@campus.edu",
  },
  PARENT: {
    label: "Parent Portal",
    shortLabel: "Parent",
    homePath: "/parent",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    demoEmail: "parent@campus.edu",
  },
  SECURITY: {
    label: "Gate Security",
    shortLabel: "Security",
    homePath: "/security",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    demoEmail: "security@campus.edu",
  },
};

export function isValidRole(role: string): role is UserRole {
  return role === "STUDENT" || role === "WARDEN" || role === "PARENT" || role === "SECURITY";
}

export function getTodayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
