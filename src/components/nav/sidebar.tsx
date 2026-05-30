"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { type Role, navByRole } from "@/lib/nav";
import { LinkPendingDot } from "@/components/nav/link-pending";
import { BrandLogo } from "@/components/brand-logo";

/**
 * Dark sidebar shell (matches the "erp ui" reference).
 * Pure-black background, brand-orange highlight for the active item,
 * thin white/8% rule lines between groups.
 */
export function Sidebar({
  role,
  schoolName,
}: {
  role: Role;
  schoolName: string;
}) {
  const pathname = usePathname();
  const { title, groups } = navByRole[role];

  return (
    <aside
      // Shell now pins the whole page at `h-screen overflow-hidden`, so
      // the sidebar is naturally pinned to the viewport as a flex child.
      // No more sticky/self-start gymnastics. `overflow-y-auto` keeps
      // long nav scrollable INSIDE the sidebar without spilling to body.
      className={cn(
        "sidebar-scope hidden h-full w-64 shrink-0 flex-col overflow-y-auto bg-black text-[#f9f9f9] md:flex",
      )}
    >
      {/* Brand block — logo-only, centered. Source: src/assets/logo.png */}
      <div className="flex h-20 items-center justify-center border-b border-white/8 px-4">
        <BrandLogo
          width={200}
          height={56}
          priority
          className="max-w-full"
        />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5">
        {groups.map((group, gi) => (
          <div key={gi} className={cn(gi > 0 && "mt-6")}>
            {group.label ? (
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                {group.label}
              </p>
            ) : null}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== `/${role.toLowerCase()}` &&
                    pathname.startsWith(item.href + "/"));
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group/nav relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] transition-colors",
                        active
                          ? "bg-white/[0.06] text-white"
                          : "text-white/65 hover:bg-white/[0.04] hover:text-white",
                      )}
                    >
                      {active ? (
                        <span
                          aria-hidden
                          className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-500"
                        />
                      ) : null}
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-brand-400" : "text-white/55 group-hover/nav:text-white",
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                      <LinkPendingDot />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/8 px-5 py-4">
        <p className="text-[10px] uppercase tracking-[0.18em] text-white/40">School ERP</p>
        <p className="mt-0.5 text-[11px] text-white/60">v0.1 · Live</p>
      </div>
    </aside>
  );
}
