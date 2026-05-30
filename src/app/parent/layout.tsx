import { Shell } from "@/components/shell";
import { requireRole } from "@/server/auth/guard";

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["PARENT"]);
  return (
    <Shell
      role="PARENT"
      userName={session.user.name ?? "Parent"}
      userEmail={session.user.email}
    >
      {children}
    </Shell>
  );
}
