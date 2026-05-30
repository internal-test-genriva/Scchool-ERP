"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type SubNavItem = {
  href: string;
  label: string;
  icon?: LucideIcon;
  /** If true, only the exact href matches as active. Otherwise nested routes also match. */
  exact?: boolean;
};

/**
 * Pill-style horizontal sub-nav. Active item is a filled dark pill;
 * inactive items get a subtle white hover.
 */
export function SubNav({ items }: { items: SubNavItem[] }) {
  const pathname = usePathname();

  function isActive(item: SubNavItem) {
    if (pathname === item.href) return true;
    if (!item.exact && pathname.startsWith(item.href + "/")) return true;
    return false;
  }

  return (
    <div className="-mx-4 md:-mx-8">
      <div className="flex gap-1 overflow-x-auto px-4 pb-2 md:px-8">
        {items.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
                active
                  ? "bg-[#0a0a0a] text-white shadow-card"
                  : "text-[#6e655c] hover:bg-white hover:text-[#0a0a0a]",
              )}
            >
              {Icon ? (
                <Icon className={cn("size-4", active ? "text-brand-400" : "text-[#6e655c]")} />
              ) : null}
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
