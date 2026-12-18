import { RolePageGuard } from "@/components/auth/RolePageGuard";
import { StudentPortal } from "@/components/portals/StudentPortal";

export default function StudentPage() {
  return (
    <RolePageGuard
      requiredRole="STUDENT"
      render={(user) => <StudentPortal user={user} />}
    />
  );
}
