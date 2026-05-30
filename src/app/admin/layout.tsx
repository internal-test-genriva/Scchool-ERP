import { Shell } from "@/components/shell";
import { requireRole } from "@/server/auth/guard";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["ADMIN"]);
  return (
    <Shell
      role="ADMIN"
      userName={session.user.name ?? "Admin"}
      userEmail={session.user.email}
    >
      {children}
    </Shell>
  );
}
