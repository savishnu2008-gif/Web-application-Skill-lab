import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { WardenPortal } from "@/components/portals/WardenPortal";

export default function WardenPage() {
  return (
    <RolePageGuard
      requiredRole="WARDEN"
      render={(user) => <WardenPortal user={user} />}
    />
  );
}
