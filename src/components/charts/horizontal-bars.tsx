/**
 * Horizontal labelled bars — best for ranking by category (e.g. class-wise strength).
 */
export function HorizontalBars({
  data,
  color = "var(--chart-1, #4f46e5)",
  valueFormat = (v) => String(v),
}: {
  data: Array<{ label: string; value: number; color?: string }>;
  color?: string;
  valueFormat?: (v: number) => string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <ul className="space-y-2">
      {data.map((d) => {
        const pct = (d.value / max) * 100;
        return (
          <li key={d.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate text-muted-foreground">{d.label}</span>
              <span className="tabular-nums">{valueFormat(d.value)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, background: d.color ?? color }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
