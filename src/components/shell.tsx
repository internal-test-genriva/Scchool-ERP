import { Sidebar } from "@/components/nav/sidebar";
import { Topbar } from "@/components/nav/topbar";
import { MobileNav } from "@/components/nav/mobile-nav";
import { getSchoolSettings } from "@/server/settings/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import type { Role } from "@/lib/nav";

const roleLabel: Record<Role, string> = {
  ADMIN: "Administrator",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent",
};

/**
 * Two-zone shell (matches the "erp ui" reference):
 *   - Pure-black canvas wrapping the entire viewport
 *   - Dark sidebar on the left
 *   - Warm off-white, rounded content panel on the right
 */
export async function Shell({
  role,
  userName,
  userEmail,
  children,
}: {
  role: Role;
  userName: string;
  userEmail?: string | null;
  children: React.ReactNode;
}) {
  const [settings, activeYear] = await Promise.all([
    getSchoolSettings(),
    getActiveAcademicYear(),
  ]);

  return (
    // Fixed-shell layout (Linear / Notion / Vercel pattern).
    //
    // Previously the outer was `min-h-screen` with body's `min-h-full`
    // stacked above plus `p-3` padding plus `py-8` on main — each min-
    // height + padding contributed to the document scrollable height
    // even when content was short, producing visible "phantom" scroll
    // past the end of the page.
    //
    // New rule: the OUTER fills the viewport EXACTLY (`h-screen
    // overflow-hidden`). The sidebar, topbar, and panel chrome are all
    // pinned. Only <main> scrolls (`flex-1 overflow-y-auto`). Document
    // scrollbar never appears — the scrollbar lives on main, scoped to
    // the actual content, with no extra space below it.
    <div className="flex h-screen overflow-hidden bg-black">
      <Sidebar role={role} schoolName={settings.shortName ?? settings.schoolName} />

      {/* Content area — warm rounded panel that hugs the dark canvas */}
      <div className="flex h-full min-w-0 flex-1 flex-col p-0 md:p-3">
        <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-none bg-[#f4f0ea] ring-1 ring-[#e6dfd3] md:rounded-3xl">
          <Topbar
            role={role}
            userName={userName}
            userEmail={userEmail}
            roleLabel={roleLabel[role]}
            activeYear={activeYear?.name}
          />
          <div className="md:hidden">
            <div className="flex items-center justify-between border-b border-[#e6dfd3] bg-white px-3 py-2">
              <MobileNav role={role} schoolName={settings.shortName ?? settings.schoolName} />
              {activeYear ? (
                <span className="text-xs text-[#6e655c]">{activeYear.name}</span>
              ) : null}
            </div>
          </div>
          {/* The ONE scroll container in the entire shell. */}
          <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
