import { Shell } from "@/components/shell";
import { requireRole } from "@/server/auth/guard";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["STUDENT"]);
  return (
    <Shell
      role="STUDENT"
      userName={session.user.name ?? "Student"}
      userEmail={session.user.email}
    >
      {children}
    </Shell>
  );
}
