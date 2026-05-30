/**
 * Server-rendered month calendar view for the Schedule module.
 * Accepts a list of items (each with date(s), title, color, kind) and renders a 7×6 grid.
 */
type Item = {
  id: string;
  title: string;
  startDate: Date;
  endDate?: Date | null;
  kind?: string;
  colorHex?: string | null;
};

export function ScheduleCalendar({
  year, month, items, accent = "#E85002",
}: {
  year: number;
  month: number; // 1-12
  items: Item[];
  accent?: string;
}) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstWeekday = first.getUTCDay(); // 0=Sun
  const cells: { day: number | null; date: Date | null }[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push({ day: null, date: null });
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, date: new Date(Date.UTC(year, month - 1, d)) });
  }
  while (cells.length % 7 !== 0) cells.push({ day: null, date: null });
  while (cells.length < 42) cells.push({ day: null, date: null });

  function itemsOn(d: Date) {
    const t = d.getTime();
    return items.filter((it) => {
      const s = new Date(Date.UTC(it.startDate.getUTCFullYear(), it.startDate.getUTCMonth(), it.startDate.getUTCDate())).getTime();
      const e = it.endDate
        ? new Date(Date.UTC(it.endDate.getUTCFullYear(), it.endDate.getUTCMonth(), it.endDate.getUTCDate())).getTime()
        : s;
      return t >= s && t <= e;
    });
  }

  const today = new Date();
  const isToday = (d: Date | null) =>
    d && d.getUTCFullYear() === today.getUTCFullYear()
      && d.getUTCMonth() === today.getUTCMonth()
      && d.getUTCDate() === today.getUTCDate();

  return (
    <div className="overflow-hidden rounded-2xl border border-black/5 bg-white">
      <div className="grid grid-cols-7 border-b border-black/5 bg-black/[.03] text-[11px] font-medium uppercase tracking-wide text-[#6e655c]">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="p-2 text-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((c, idx) => {
          const dayItems = c.date ? itemsOn(c.date) : [];
          const isWeekend = idx % 7 === 0 || idx % 7 === 6;
          return (
            <div
              key={idx}
              className={`min-h-[5.5rem] border-r border-t border-black/[.04] p-1.5 ${
                c.day === null ? "bg-black/[.015]" : ""
              } ${isWeekend && c.day !== null ? "bg-black/[.01]" : ""}`}
            >
              {c.day !== null ? (
                <>
                  <div className={`mb-1 flex items-center justify-end ${
                    isToday(c.date) ? "" : ""
                  }`}>
                    <span className={`grid size-6 place-items-center rounded-full text-[11px] font-semibold ${
                      isToday(c.date) ? "bg-[var(--brand-9,#E85002)] text-white" : "text-[#6e655c]"
                    }`}>
                      {c.day}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((it) => (
                      <div
                        key={it.id}
                        title={it.title}
                        className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          background: `${it.colorHex ?? accent}1a`,
                          color: it.colorHex ?? accent,
                        }}
                      >
                        {it.title}
                      </div>
                    ))}
                    {dayItems.length > 3 ? (
                      <p className="px-1 text-[10px] text-[#6e655c]">+{dayItems.length - 3} more</p>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
