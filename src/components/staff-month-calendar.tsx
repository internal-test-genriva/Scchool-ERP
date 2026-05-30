import { cn } from "@/lib/utils";

type Status = "PRESENT" | "ABSENT" | "HALF_DAY" | "ON_LEAVE" | "HOLIDAY";

const STATUS_STYLES: Record<Status, string> = {
  PRESENT:  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  ABSENT:   "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  HALF_DAY: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  ON_LEAVE: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  HOLIDAY:  "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
};

const SHORT: Record<Status, string> = {
  PRESENT: "P",
  ABSENT: "A",
  HALF_DAY: "½",
  ON_LEAVE: "L",
  HOLIDAY: "H",
};

function daysInMonth(year: number, monthZero: number) {
  return new Date(year, monthZero + 1, 0).getDate();
}

export function StaffMonthCalendar({
  year,
  monthZero,
  byDate,
}: {
  year: number;
  monthZero: number;
  byDate: Record<string, Status>;
}) {
  const first = new Date(year, monthZero, 1);
  const firstDow = first.getDay();
  const days = daysInMonth(year, monthZero);

  const cells: ({ day: number; iso: string; status: Status | null } | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    const iso = `${year}-${String(monthZero + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso, status: byDate[iso] ?? null });
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const weekHeaders = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="grid grid-cols-7 gap-1.5">
        {weekHeaders.map((h, i) => (
          <div
            key={`h-${i}`}
            className="text-center text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
          >
            {h}
          </div>
        ))}
        {cells.map((c, i) => {
          if (!c) return <div key={`empty-${i}`} className="h-14 rounded-md" />;
          const cls = c.status ? STATUS_STYLES[c.status] : "border-border text-muted-foreground";
          return (
            <div
              key={c.iso}
              className={cn(
                "flex h-14 flex-col items-center justify-center rounded-md border text-xs",
                cls,
              )}
              title={c.status ?? "Unmarked"}
            >
              <span className="text-xs font-semibold">{c.day}</span>
              {c.status ? (
                <span className="text-[10px] opacity-80">{SHORT[c.status]}</span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px]">
        {(["PRESENT", "ABSENT", "HALF_DAY", "ON_LEAVE", "HOLIDAY"] as Status[]).map((s) => (
          <div key={s} className="flex items-center gap-1.5">
            <span className={cn("inline-block size-2.5 rounded-full border", STATUS_STYLES[s])} />
            <span className="text-muted-foreground">{s.replace("_", " ").toLowerCase()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
