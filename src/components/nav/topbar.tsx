import { UserMenu } from "@/components/nav/user-menu";
import { CommandPalette } from "@/components/nav/command-palette";
import { CalendarDaysIcon } from "lucide-react";
import type { Role } from "@/lib/nav";

/**
 * Topbar — pinned inside the warm content panel. Search on the left,
 * date / academic year pill + user menu on the right.
 */
export function Topbar({
  role,
  userName,
  userEmail,
  roleLabel,
  activeYear,
}: {
  role: Role;
  userName: string;
  userEmail?: string | null;
  roleLabel: string;
  activeYear?: string;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#e6dfd3] bg-white/80 px-4 backdrop-blur md:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <CommandPalette role={role} />
      </div>
      <div className="flex items-center gap-2 md:gap-3">
        {activeYear ? (
          <div className="hidden items-center gap-2 rounded-full border border-[#e6dfd3] bg-[#f4f0ea] px-3 py-1.5 text-xs text-[#3a3530] md:flex">
            <CalendarDaysIcon className="size-3.5 text-[#6e655c]" />
            <span className="font-medium">{activeYear}</span>
          </div>
        ) : null}
        <UserMenu name={userName} email={userEmail} roleLabel={roleLabel} />
      </div>
    </header>
  );
}
