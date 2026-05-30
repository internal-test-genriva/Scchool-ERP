import { cn } from "@/lib/utils";

type Status = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

const STATUS_STYLES: Record<Status, string> = {
  PRESENT: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  ABSENT:  "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  LATE:    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  EXCUSED: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30",
};

const STATUS_SHORT: Record<Status, string> = {
  PRESENT: "P",
  ABSENT: "A",
  LATE: "L",
  EXCUSED: "E",
};

function daysInMonth(year: number, monthZero: number) {
  return new Date(year, monthZero + 1, 0).getDate();
}

export function MonthCalendar({
  year,
  monthZero, // 0-11
  byDate, // { 'YYYY-MM-DD': Status }
}: {
  year: number;
  monthZero: number;
  byDate: Record<string, Status>;
}) {
  const first = new Date(year, monthZero, 1);
  const firstDow = first.getDay(); // 0 = Sun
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
                <span className="text-[10px] opacity-80">
                  {STATUS_SHORT[c.status]}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px]">
        {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as Status[]).map((s) => (
          <div key={s} className="flex items-center gap-1.5">
            <span className={cn("inline-block size-2.5 rounded-full border", STATUS_STYLES[s])} />
            <span className="text-muted-foreground">{s.toLowerCase()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
