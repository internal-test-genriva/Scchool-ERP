"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Role, navByRole } from "@/lib/nav";
import { LinkPendingDot } from "@/components/nav/link-pending";
import { BrandLogo } from "@/components/brand-logo";
import { useState } from "react";

export function MobileNav({
  role,
  schoolName,
}: {
  role: Role;
  schoolName: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { title, groups } = navByRole[role];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Open navigation"
        >
          <MenuIcon className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <SheetHeader className="flex flex-row items-center gap-2 border-b border-border px-4 py-3">
          <BrandLogo size={32} className="shrink-0 rounded-md" />
          <div className="flex-1">
            <SheetTitle className="truncate text-sm">{schoolName}</SheetTitle>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {title} portal
            </p>
          </div>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group, gi) => (
            <div key={gi} className={cn(gi > 0 && "mt-6")}>
              {group.label ? (
                <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {group.label}
                </p>
              ) : null}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    (item.href !== `/${role.toLowerCase()}` &&
                      pathname.startsWith(item.href + "/"));
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm",
                          active
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                        <LinkPendingDot />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
