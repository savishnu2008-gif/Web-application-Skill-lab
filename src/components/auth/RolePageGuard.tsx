import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getRoleHomePath, getSessionUser } from "@/lib/auth";
import type { SessionUser, UserRole } from "@/lib/types";

async function AuthenticatedGate({
  requiredRole,
  render,
}: {
  requiredRole: UserRole;
  render: (user: SessionUser) => React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== requiredRole) {
    redirect(getRoleHomePath(user.role));
  }
  return <>{render(user)}</>;
}

export function RolePageGuard({
  requiredRole,
  render,
}: {
  requiredRole: UserRole;
  render: (user: SessionUser) => React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
            <p className="text-xs font-medium text-slate-500">Loading portal...</p>
          </div>
        </div>
      }
    >
      <AuthenticatedGate requiredRole={requiredRole} render={render} />
    </Suspense>
  );
}
