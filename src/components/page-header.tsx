import { type ReactNode } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

export type Crumb = { href?: string; label: string };

/**
 * Page header — large display title + warm crumb pill + actions slot.
 */
export function PageHeader({
  title,
  description,
  crumbs,
  actions,
}: {
  title: string;
  description?: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2">
        {crumbs && crumbs.length > 0 ? (
          <nav className="inline-flex items-center gap-1.5 rounded-full border border-[#e6dfd3] bg-white px-3 py-1 text-[11px] text-[#6e655c]">
            {crumbs.map((c, i) => (
              <span key={`${c.label}-${i}`} className="flex items-center gap-1.5">
                {c.href ? (
                  <Link href={c.href} className="transition-colors hover:text-[#0a0a0a]">
                    {c.label}
                  </Link>
                ) : (
                  <span className="font-medium text-[#0a0a0a]">{c.label}</span>
                )}
                {i < crumbs.length - 1 ? (
                  <ChevronRightIcon className="size-3 opacity-50" />
                ) : null}
              </span>
            ))}
          </nav>
        ) : null}
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#0a0a0a] md:text-[34px]">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-[#6e655c]">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
