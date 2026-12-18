import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { SecurityPortal } from "@/components/portals/SecurityPortal";

export default function SecurityPage() {
  return (
    <RolePageGuard
      requiredRole="SECURITY"
      render={(user) => <SecurityPortal user={user} />}
    />
  );
}
