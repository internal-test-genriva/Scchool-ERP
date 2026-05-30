import { type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Stat tile (matches the reference's `StatTile`):
 *   - White rounded panel with hairline ring
 *   - Small uppercase label, large tabular value, optional hint
 *   - Icon chip in a warm muted background; trend pill below
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  trend,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  trend?: { value: string; positive?: boolean };
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#6e655c]">
              {label}
            </p>
            <p className="font-display truncate text-[28px] font-semibold tracking-tight text-[#0a0a0a] tabular-nums">
              {value}
            </p>
            {hint ? (
              <p className="text-xs text-[#6e655c]">{hint}</p>
            ) : null}
          </div>
          {Icon ? (
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff4ec] text-brand-600 ring-1 ring-brand-100">
              <Icon className="size-4" />
            </div>
          ) : null}
        </div>
        {trend ? (
          <p
            className={cn(
              "mt-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
              trend.positive
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700",
            )}
          >
            {trend.value}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
