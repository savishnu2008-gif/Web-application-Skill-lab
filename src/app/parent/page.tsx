import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { ParentPortal } from "@/components/portals/ParentPortal";

export default function ParentPage() {
  return (
    <RolePageGuard
      requiredRole="PARENT"
      render={(user) => <ParentPortal user={user} />}
    />
  );
}
