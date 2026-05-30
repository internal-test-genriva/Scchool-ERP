import { Shell } from "@/components/shell";
import { requireRole } from "@/server/auth/guard";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["TEACHER"]);
  return (
    <Shell
      role="TEACHER"
      userName={session.user.name ?? "Teacher"}
      userEmail={session.user.email}
    >
      {children}
    </Shell>
  );
}
